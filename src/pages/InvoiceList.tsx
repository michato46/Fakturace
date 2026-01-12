import { useState, useEffect } from 'react';
import { Plus, FileText, Download, ChevronDown, Copy, Edit, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Invoice } from '../types/database';
import { formatCurrency, formatDate, formatDateForInput } from '../utils/formatters';
import { exportToCSV, exportToExcel } from '../utils/invoice-export';
import { generateAutomaticInvoiceNumber } from '../utils/invoice-numbering';

interface InvoiceListProps {
  onNavigate: (route: { page: 'new' } | { page: 'detail'; id: string } | { page: 'edit'; id: string }) => void;
  onSuccess: (message: string) => void;
}

const statusColors = {
  draft: 'bg-gray-100 text-gray-800',
  sent: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-800',
};

const statusLabels = {
  draft: 'Koncept',
  sent: 'Odesláno',
  paid: 'Zaplaceno',
  overdue: 'Po splatnosti',
};

export default function InvoiceList({ onNavigate, onSuccess }: InvoiceListProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportDateFrom, setExportDateFrom] = useState('');
  const [exportDateTo, setExportDateTo] = useState('');
  const [exportStatus, setExportStatus] = useState<'all' | 'paid' | 'unpaid' | 'overdue'>('all');
  const [duplicating, setDuplicating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadInvoices();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showExportMenu && !target.closest('.relative')) {
        setShowExportMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExportMenu]);

  const loadInvoices = async () => {
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setInvoices(data || []);
    } catch (error) {
      console.error('Error loading invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredInvoices = (): Invoice[] => {
    let filtered = [...invoices];

    if (exportDateFrom) {
      const fromDate = new Date(exportDateFrom);
      filtered = filtered.filter((inv) => new Date(inv.issue_date) >= fromDate);
    }

    if (exportDateTo) {
      const toDate = new Date(exportDateTo);
      filtered = filtered.filter((inv) => new Date(inv.issue_date) <= toDate);
    }

    if (exportStatus !== 'all') {
      if (exportStatus === 'unpaid') {
        filtered = filtered.filter((inv) => inv.status === 'draft' || inv.status === 'sent');
      } else {
        filtered = filtered.filter((inv) => inv.status === exportStatus);
      }
    }

    return filtered;
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const filtered = getFilteredInvoices();
      exportToCSV(filtered);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Chyba při exportu CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const filtered = getFilteredInvoices();
      exportToExcel(filtered);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Error exporting Excel:', error);
      alert('Chyba při exportu Excel');
    } finally {
      setExporting(false);
    }
  };

  const handleDuplicateInvoice = async (e: React.MouseEvent, invoiceId: string) => {
    e.stopPropagation();
    setDuplicating(invoiceId);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Musíte být přihlášeni');
        return;
      }

      const { data: originalInvoice, error: invoiceError } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', invoiceId)
        .maybeSingle();

      if (invoiceError) throw invoiceError;
      if (!originalInvoice) {
        alert('Faktura nebyla nalezena');
        return;
      }

      const { data: originalItems, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId);

      if (itemsError) throw itemsError;

      const newInvoiceNumber = await generateAutomaticInvoiceNumber(user.id);
      const today = new Date();
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + 14);

      const { data: newInvoice, error: createError } = await supabase
        .from('invoices')
        .insert({
          user_id: user.id,
          invoice_number: newInvoiceNumber,
          client_name: originalInvoice.client_name,
          client_ico: originalInvoice.client_ico,
          client_dic: originalInvoice.client_dic,
          client_address: originalInvoice.client_address,
          client_email: originalInvoice.client_email,
          issue_date: formatDateForInput(today),
          due_date: formatDateForInput(dueDate),
          taxable_date: formatDateForInput(today),
          payment_method: originalInvoice.payment_method,
          variable_symbol: originalInvoice.variable_symbol,
          constant_symbol: originalInvoice.constant_symbol,
          payment_note: originalInvoice.payment_note,
          note: originalInvoice.note,
          subtotal: originalInvoice.subtotal,
          vat_12: originalInvoice.vat_12,
          vat_21: originalInvoice.vat_21,
          total: originalInvoice.total,
          status: 'draft',
          invoice_template: originalInvoice.invoice_template,
          document_type: originalInvoice.document_type,
        })
        .select()
        .single();

      if (createError) throw createError;

      if (originalItems && originalItems.length > 0) {
        const newItems = originalItems.map(item => ({
          invoice_id: newInvoice.id,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unit_price,
          vat_rate: item.vat_rate,
          total: item.total,
        }));

        const { error: itemsInsertError } = await supabase
          .from('invoice_items')
          .insert(newItems);

        if (itemsInsertError) throw itemsInsertError;
      }

      onSuccess('Faktura zkopírována');
      onNavigate({ page: 'edit', id: newInvoice.id });
    } catch (error) {
      console.error('Error duplicating invoice:', error);
      alert('Chyba při kopírování faktury');
    } finally {
      setDuplicating(null);
    }
  };

  const handleDeleteInvoice = async (e: React.MouseEvent, invoiceId: string) => {
    e.stopPropagation();

    if (!confirm('Opravdu chcete smazat tuto fakturu? Tato akce je nevratná.')) {
      return;
    }

    setDeleting(invoiceId);

    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId);

      if (error) throw error;

      onSuccess('Faktura smazána');
      await loadInvoices();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      alert('Chyba při mazání faktury');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám faktury...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Faktury</h1>
          <p className="text-gray-600 mt-1">Přehled všech faktur</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              <Download className="w-5 h-5" />
              Exportovat
              <ChevronDown className="w-4 h-4" />
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Export faktur</h3>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Datum od
                      </label>
                      <input
                        type="date"
                        value={exportDateFrom}
                        onChange={(e) => setExportDateFrom(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Datum do
                      </label>
                      <input
                        type="date"
                        value={exportDateTo}
                        onChange={(e) => setExportDateTo(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Stav
                      </label>
                      <select
                        value={exportStatus}
                        onChange={(e) => setExportStatus(e.target.value as any)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="all">Všechny faktury</option>
                        <option value="paid">Zaplacené</option>
                        <option value="unpaid">Nezaplacené</option>
                        <option value="overdue">Po splatnosti</option>
                      </select>
                    </div>

                    <div className="text-xs text-gray-500 mt-2">
                      Počet faktur k exportu: {getFilteredInvoices().length}
                    </div>
                  </div>
                </div>

                <div className="p-3 space-y-2">
                  <button
                    onClick={handleExportCSV}
                    disabled={exporting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    {exporting ? 'Exportuji...' : 'Export CSV'}
                  </button>

                  <button
                    onClick={handleExportExcel}
                    disabled={exporting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    {exporting ? 'Exportuji...' : 'Export Excel (XLSX)'}
                  </button>

                  <button
                    onClick={() => setShowExportMenu(false)}
                    className="w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
                  >
                    Zrušit
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigate({ page: 'new' })}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nová faktura
          </button>
        </div>
      </div>

      {invoices.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Zatím nemáte žádné faktury</h3>
          <p className="text-gray-600 mb-6">Začněte vytvořením své první faktury</p>
          <button
            onClick={() => onNavigate({ page: 'new' })}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Vytvořit fakturu
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Číslo faktury
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Klient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Datum vystavení
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Splatnost
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Částka
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stav
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Akce
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td
                      className="px-6 py-4 whitespace-nowrap cursor-pointer"
                      onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                    >
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-medium text-gray-900">{invoice.invoice_number}</div>
                        {invoice.document_type === 'Zálohová faktura' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                            Záloha
                          </span>
                        )}
                        {invoice.is_credit_note && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">
                            Dobropis
                          </span>
                        )}
                        {invoice.proforma_id && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            Finální
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className="px-6 py-4 cursor-pointer"
                      onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                    >
                      <div className="text-sm text-gray-900">{invoice.client_name}</div>
                      {invoice.client_ico && (
                        <div className="text-sm text-gray-500">IČO: {invoice.client_ico}</div>
                      )}
                    </td>
                    <td
                      className="px-6 py-4 whitespace-nowrap cursor-pointer"
                      onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                    >
                      <div className="text-sm text-gray-900">{formatDate(invoice.issue_date)}</div>
                    </td>
                    <td
                      className="px-6 py-4 whitespace-nowrap cursor-pointer"
                      onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                    >
                      <div className="text-sm text-gray-900">{formatDate(invoice.due_date)}</div>
                    </td>
                    <td
                      className="px-6 py-4 whitespace-nowrap text-right cursor-pointer"
                      onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                    >
                      <div className="text-sm font-semibold text-gray-900">
                        {formatCurrency(invoice.total)}
                      </div>
                    </td>
                    <td
                      className="px-6 py-4 whitespace-nowrap text-center cursor-pointer"
                      onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                    >
                      <span
                        className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                          statusColors[invoice.status]
                        }`}
                      >
                        {statusLabels[invoice.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => handleDuplicateInvoice(e, invoice.id)}
                          disabled={duplicating === invoice.id}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Kopírovat"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate({ page: 'edit', id: invoice.id });
                          }}
                          className="p-1 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                          title="Upravit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteInvoice(e, invoice.id)}
                          disabled={deleting === invoice.id}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Smazat"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
