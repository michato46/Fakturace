import { useState, useEffect } from 'react';
import { ArrowLeft, FileText, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDateForInput } from '../utils/formatters';
import { generateAutomaticInvoiceNumber } from '../utils/invoice-numbering';
import type { Invoice, InvoiceItem, CreditNoteReason } from '../types/database';

interface CreditNoteNewProps {
  originalInvoiceId: string;
  onNavigate: (route: { page: string; id?: string }) => void;
  onSuccess: (message: string) => void;
}

interface CreditNoteItemData {
  originalItem: InvoiceItem;
  quantity: number;
  maxQuantity: number;
}

export default function CreditNoteNew({ originalInvoiceId, onNavigate, onSuccess }: CreditNoteNewProps) {
  const [originalInvoice, setOriginalInvoice] = useState<Invoice | null>(null);
  const [originalItems, setOriginalItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [creditNoteNumber, setCreditNoteNumber] = useState('');
  const [issueDate, setIssueDate] = useState(formatDateForInput(new Date()));
  const [reason, setReason] = useState<CreditNoteReason>('Vrácení zboží');
  const [customReason, setCustomReason] = useState('');
  const [note, setNote] = useState('');
  const [isFullCredit, setIsFullCredit] = useState(true);
  const [items, setItems] = useState<CreditNoteItemData[]>([]);
  const [existingCreditNotesTotal, setExistingCreditNotesTotal] = useState(0);

  useEffect(() => {
    loadOriginalInvoice();
  }, [originalInvoiceId]);

  const loadOriginalInvoice = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', originalInvoiceId)
        .maybeSingle();

      if (invoiceError) throw invoiceError;
      if (!invoiceData) {
        alert('Původní faktura nebyla nalezena');
        onNavigate({ page: 'dashboard' });
        return;
      }

      setOriginalInvoice(invoiceData);

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', originalInvoiceId);

      if (itemsError) throw itemsError;
      setOriginalItems(itemsData || []);

      const itemsDataList = (itemsData || []).map(item => ({
        originalItem: item,
        quantity: item.quantity,
        maxQuantity: item.quantity,
      }));
      setItems(itemsDataList);

      const { data: existingCreditNotes, error: creditNotesError } = await supabase
        .from('invoices')
        .select('total')
        .eq('original_invoice_id', originalInvoiceId)
        .eq('is_credit_note', true);

      if (creditNotesError) throw creditNotesError;

      const totalCredited = (existingCreditNotes || []).reduce((sum, cn) => sum + Math.abs(cn.total), 0);
      setExistingCreditNotesTotal(totalCredited);

      const newCreditNoteNumber = await generateCreditNoteNumber(user.id);
      setCreditNoteNumber(newCreditNoteNumber);
    } catch (error) {
      console.error('Error loading original invoice:', error);
      alert('Chyba při načítání faktury');
    } finally {
      setLoading(false);
    }
  };

  const generateCreditNoteNumber = async (userId: string): Promise<string> => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    const { data: existingCreditNotes } = await supabase
      .from('invoices')
      .select('invoice_number')
      .eq('user_id', userId)
      .eq('is_credit_note', true)
      .like('invoice_number', `D-${year}${month}${day}-%`);

    const maxNumber = (existingCreditNotes || [])
      .map(inv => {
        const match = inv.invoice_number.match(/D-\d{8}-(\d{3})/);
        return match ? parseInt(match[1]) : 0;
      })
      .reduce((max, num) => Math.max(max, num), 0);

    const nextNumber = String(maxNumber + 1).padStart(3, '0');
    return `D-${year}${month}${day}-${nextNumber}`;
  };

  const updateItemQuantity = (index: number, newQuantity: number) => {
    const updatedItems = [...items];
    const maxQty = updatedItems[index].maxQuantity;
    updatedItems[index].quantity = Math.max(0, Math.min(newQuantity, maxQty));
    setItems(updatedItems);
  };

  const calculateTotals = () => {
    let subtotal = 0;
    let vat12 = 0;
    let vat21 = 0;

    items.forEach(item => {
      if (item.quantity <= 0) return;

      const itemSubtotal = item.quantity * item.originalItem.unit_price;
      subtotal += itemSubtotal;

      if (item.originalItem.vat_rate === 12) {
        vat12 += itemSubtotal * 0.12;
      } else if (item.originalItem.vat_rate === 21) {
        vat21 += itemSubtotal * 0.21;
      }
    });

    const total = subtotal + vat12 + vat21;

    return {
      subtotal: Math.round(subtotal),
      vat12: Math.round(vat12),
      vat21: Math.round(vat21),
      total: Math.round(total),
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!originalInvoice) return;

    const totals = calculateTotals();

    if (totals.total === 0) {
      alert('Dobropis musí obsahovat alespoň jednu položku s nenulovou částkou.');
      return;
    }

    const remainingAmount = Math.abs(originalInvoice.total) - existingCreditNotesTotal;
    if (totals.total > remainingAmount) {
      alert(`Součet dobropisů nemůže překročit původní částku faktury. Zbývá: ${formatCurrency(remainingAmount)}`);
      return;
    }

    setSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const finalReason = reason === 'Jiný důvod' ? customReason : reason;

      const { data: creditNoteData, error: creditNoteError } = await supabase
        .from('invoices')
        .insert({
          user_id: user.id,
          invoice_number: creditNoteNumber,
          document_type: 'Dobropis',
          is_credit_note: true,
          original_invoice_id: originalInvoiceId,
          credit_note_reason: finalReason,

          supplier_name: originalInvoice.supplier_name,
          supplier_street: originalInvoice.supplier_street,
          supplier_city: originalInvoice.supplier_city,
          supplier_zip: originalInvoice.supplier_zip,
          supplier_ico: originalInvoice.supplier_ico,
          supplier_dic: originalInvoice.supplier_dic,
          supplier_phone: originalInvoice.supplier_phone,
          supplier_email: originalInvoice.supplier_email,
          supplier_bank_account: originalInvoice.supplier_bank_account,

          client_name: originalInvoice.client_name,
          client_ico: originalInvoice.client_ico,
          client_dic: originalInvoice.client_dic,
          client_address: originalInvoice.client_address,
          client_street: originalInvoice.client_street,
          client_city: originalInvoice.client_city,
          client_zip: originalInvoice.client_zip,
          client_phone: originalInvoice.client_phone,
          client_email: originalInvoice.client_email,

          issue_date: issueDate,
          due_date: issueDate,
          taxable_date: issueDate,
          payment_method: originalInvoice.payment_method,
          variable_symbol: originalInvoice.variable_symbol,
          constant_symbol: originalInvoice.constant_symbol,
          note: note || null,

          subtotal: -totals.subtotal,
          vat_12: -totals.vat12,
          vat_21: -totals.vat21,
          total: -totals.total,
          status: 'sent',
        })
        .select()
        .single();

      if (creditNoteError) throw creditNoteError;

      const creditNoteItems = items
        .filter(item => item.quantity > 0)
        .map(item => ({
          invoice_id: creditNoteData.id,
          name: item.originalItem.name,
          quantity: -item.quantity,
          unit: item.originalItem.unit,
          unit_price: item.originalItem.unit_price,
          vat_rate: item.originalItem.vat_rate,
          total: -Math.round(item.quantity * item.originalItem.unit_price * (1 + item.originalItem.vat_rate / 100)),
        }));

      if (creditNoteItems.length > 0) {
        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(creditNoteItems);

        if (itemsError) throw itemsError;
      }

      onSuccess('Dobropis byl vytvořen.');
      onNavigate({ page: 'detail', id: creditNoteData.id });
    } catch (error) {
      console.error('Error creating credit note:', error);
      alert('Chyba při vytváření dobropisu: ' + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám...</div>
        </div>
      </div>
    );
  }

  if (!originalInvoice) return null;

  const totals = calculateTotals();
  const remainingAmount = Math.abs(originalInvoice.total) - existingCreditNotesTotal;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-8">
        <button
          onClick={() => onNavigate({ page: 'detail', id: originalInvoiceId })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Zpět na fakturu
        </button>

        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-orange-600" />
          <h1 className="text-3xl font-bold text-gray-900">Vystavit dobropis</h1>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-blue-900 mb-2">K faktuře č. {originalInvoice.invoice_number}</h3>
        <div className="text-sm text-blue-800">
          <p>Původní částka: {formatCurrency(originalInvoice.total)}</p>
          {existingCreditNotesTotal > 0 && (
            <p>Již vystaveno dobropisů: {formatCurrency(existingCreditNotesTotal)}</p>
          )}
          <p className="font-semibold">Zbývá k dobropisu: {formatCurrency(remainingAmount)}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Číslo dobropisu *
            </label>
            <input
              type="text"
              value={creditNoteNumber}
              onChange={(e) => setCreditNoteNumber(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Datum vystavení *
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Typ dobropisu *
          </label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                checked={isFullCredit}
                onChange={() => {
                  setIsFullCredit(true);
                  const updatedItems = items.map(item => ({
                    ...item,
                    quantity: item.maxQuantity,
                  }));
                  setItems(updatedItems);
                }}
                className="mr-2"
              />
              <span className="text-sm">Úplný dobropis (storno celé faktury)</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                checked={!isFullCredit}
                onChange={() => setIsFullCredit(false)}
                className="mr-2"
              />
              <span className="text-sm">Částečný dobropis</span>
            </label>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Důvod dobropisu *
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as CreditNoteReason)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            required
          >
            <option value="Vrácení zboží">Vrácení zboží</option>
            <option value="Sleva">Sleva</option>
            <option value="Chybná fakturace">Chybná fakturace</option>
            <option value="Storno faktury">Storno faktury</option>
            <option value="Jiný důvod">Jiný důvod</option>
          </select>
          {reason === 'Jiný důvod' && (
            <input
              type="text"
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Zadejte důvod"
              className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              required
            />
          )}
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Položky dobropisu</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">Položka</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Původní množ.</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Množství v dobropisu</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Jedn. cena</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">DPH</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Celkem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item, index) => (
                  <tr key={item.originalItem.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.originalItem.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 text-right">
                      {item.maxQuantity} {item.originalItem.unit}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        max={item.maxQuantity}
                        value={item.quantity}
                        onChange={(e) => updateItemQuantity(index, parseInt(e.target.value) || 0)}
                        disabled={isFullCredit}
                        className="w-24 px-2 py-1 border border-gray-300 rounded text-right disabled:bg-gray-100"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 text-right">
                      {formatCurrency(item.originalItem.unit_price)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 text-right">
                      {item.originalItem.vat_rate}%
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                      -{formatCurrency(Math.round(item.quantity * item.originalItem.unit_price * (1 + item.originalItem.vat_rate / 100)))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Poznámka
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            placeholder="Volitelná poznámka k dobropisu"
          />
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex justify-between mb-2">
            <span className="text-sm text-gray-600">Základ:</span>
            <span className="text-sm font-medium text-gray-900">-{formatCurrency(totals.subtotal)}</span>
          </div>
          {totals.vat12 > 0 && (
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-600">DPH 12%:</span>
              <span className="text-sm font-medium text-gray-900">-{formatCurrency(totals.vat12)}</span>
            </div>
          )}
          {totals.vat21 > 0 && (
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-600">DPH 21%:</span>
              <span className="text-sm font-medium text-gray-900">-{formatCurrency(totals.vat21)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
            <span className="text-base font-semibold text-gray-900">Celkem (dobropis):</span>
            <span className="text-base font-bold text-orange-600">-{formatCurrency(totals.total)}</span>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'detail', id: originalInvoiceId })}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Zrušit
          </button>
          <button
            type="submit"
            disabled={saving || totals.total === 0}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Ukládám...' : 'Vystavit dobropis'}
          </button>
        </div>
      </form>
    </div>
  );
}
