import { useState, useEffect } from 'react';
import { ArrowLeft, Edit, Download, Send, CheckCircle, Receipt, Truck, Copy, FileText, Trash2, CreditCard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Invoice, InvoiceItem, InvoiceStatus, UserProfile } from '../types/database';
import { formatCurrency, formatDate, formatDateForInput } from '../utils/formatters';
import { exportInvoiceToPDF, generateInvoicePDFDataUrl } from '../utils/pdf-export';
import { generateAutomaticInvoiceNumber } from '../utils/invoice-numbering';
import QRPayment from '../components/QRPayment';
import DeliveryNotesList from '../components/DeliveryNotesList';

interface InvoiceDetailProps {
  invoiceId: string;
  onNavigate: (route: { page: 'dashboard' } | { page: 'edit'; id: string } | { page: 'receipt-new'; id: string } | { page: 'delivery-new'; id: string } | { page: 'delivery-detail'; id: string } | { page: 'credit-note-new'; id: string } | { page: 'final-invoice-new'; id: string } | { page: 'detail'; id: string }) => void;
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

const paymentMethodLabels: Record<string, string> = {
  bank_transfer: 'Bankovní převod',
  cash: 'Hotovost',
  card: 'Karta',
};

export default function InvoiceDetail({ invoiceId, onNavigate, onSuccess }: InvoiceDetailProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [creditNotes, setCreditNotes] = useState<Invoice[]>([]);
  const [finalInvoice, setFinalInvoice] = useState<Invoice | null>(null);
  const [proformaInvoice, setProformaInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [duplicating, setDuplicating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    loadInvoiceData();
  }, [invoiceId]);

  const loadInvoiceData = async () => {
    try {
      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', invoiceId)
        .maybeSingle();

      if (invoiceError) throw invoiceError;

      if (!invoiceData) {
        alert('Faktura nebyla nalezena');
        onNavigate({ page: 'dashboard' });
        return;
      }

      setInvoice(invoiceData);

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId);

      if (itemsError) throw itemsError;

      setItems(itemsData || []);

      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: profileData, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (!profileError && profileData) {
          setUserProfile(profileData);

          const pdfUrl = await generateInvoicePDFDataUrl(invoiceData, itemsData || [], profileData);
          setPdfPreviewUrl(pdfUrl);
        }
      }

      const { data: creditNotesData, error: creditNotesError } = await supabase
        .from('invoices')
        .select('*')
        .eq('original_invoice_id', invoiceId)
        .eq('is_credit_note', true)
        .order('created_at', { ascending: false });

      if (!creditNotesError && creditNotesData) {
        setCreditNotes(creditNotesData);
      }

      if (invoiceData.document_type === 'Zálohová faktura') {
        const { data: finalInvoiceData, error: finalError } = await supabase
          .from('invoices')
          .select('*')
          .eq('proforma_id', invoiceId)
          .maybeSingle();

        if (!finalError && finalInvoiceData) {
          setFinalInvoice(finalInvoiceData);
        }
      }

      if (invoiceData.proforma_id) {
        const { data: proformaData, error: proformaError } = await supabase
          .from('invoices')
          .select('*')
          .eq('id', invoiceData.proforma_id)
          .maybeSingle();

        if (!proformaError && proformaData) {
          setProformaInvoice(proformaData);
        }
      }
    } catch (error) {
      console.error('Error loading invoice:', error);
      alert('Chyba při načítání faktury');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (newStatus: InvoiceStatus) => {
    if (!invoice) return;

    try {
      const { error } = await supabase
        .from('invoices')
        .update({ status: newStatus })
        .eq('id', invoice.id);

      if (error) throw error;

      setInvoice({ ...invoice, status: newStatus });
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Chyba při aktualizaci stavu');
    }
  };

  const handleDuplicateInvoice = async () => {
    if (!invoice) return;
    setDuplicating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Musíte být přihlášeni');
        return;
      }

      const newInvoiceNumber = await generateAutomaticInvoiceNumber(user.id);
      const today = new Date();
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + 14);

      const { data: newInvoice, error: createError } = await supabase
        .from('invoices')
        .insert({
          user_id: user.id,
          invoice_number: newInvoiceNumber,
          client_name: invoice.client_name,
          client_ico: invoice.client_ico,
          client_dic: invoice.client_dic,
          client_address: invoice.client_address,
          client_email: invoice.client_email,
          issue_date: formatDateForInput(today),
          due_date: formatDateForInput(dueDate),
          taxable_date: formatDateForInput(today),
          payment_method: invoice.payment_method,
          variable_symbol: invoice.variable_symbol,
          constant_symbol: invoice.constant_symbol,
          payment_note: invoice.payment_note,
          note: invoice.note,
          subtotal: invoice.subtotal,
          vat_12: invoice.vat_12,
          vat_21: invoice.vat_21,
          total: invoice.total,
          status: 'draft',
          invoice_template: invoice.invoice_template,
          document_type: invoice.document_type,
        })
        .select()
        .single();

      if (createError) throw createError;

      if (items && items.length > 0) {
        const newItems = items.map(item => ({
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
      setDuplicating(false);
    }
  };

  const handleDeleteInvoice = async () => {
    if (!invoice) return;

    if (!confirm('Opravdu chcete smazat tuto fakturu? Tato akce je nevratná.')) {
      return;
    }

    setDeleting(true);

    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoice.id);

      if (error) throw error;

      onSuccess('Faktura smazána');
      onNavigate({ page: 'dashboard' });
    } catch (error) {
      console.error('Error deleting invoice:', error);
      alert('Chyba při mazání faktury');
    } finally {
      setDeleting(false);
    }
  };

  const handlePayWithCard = async () => {
    if (!invoice) return;

    setPaymentProcessing(true);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ invoice_id: invoice.id }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create checkout session');
      }

      const { url } = await response.json();

      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error('Error creating payment:', error);
      alert('Chyba při vytváření platby');
      setPaymentProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám fakturu...</div>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <button
          onClick={() => onNavigate({ page: 'dashboard' })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Zpět
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="order-2 lg:order-1">
          {pdfPreviewUrl && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Náhled PDF</h2>
              <iframe
                src={pdfPreviewUrl}
                className="w-full h-[800px] border border-gray-300 rounded"
                title="PDF náhled"
              />
            </div>
          )}
        </div>

        <div className="order-1 lg:order-2">

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-8 border-b border-gray-200">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className={`text-3xl font-bold mb-2 ${invoice.is_credit_note ? 'text-orange-600' : 'text-gray-900'}`}>
                {invoice.is_credit_note ? 'Dobropis' : 'Faktura'} {invoice.invoice_number}
              </h1>
              {invoice.is_credit_note && invoice.credit_note_reason && (
                <div className="text-sm text-gray-600 mb-2">Důvod: {invoice.credit_note_reason}</div>
              )}
              <span
                className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                  statusColors[invoice.status]
                }`}
              >
                {statusLabels[invoice.status]}
              </span>
            </div>
            <div className="flex gap-2">
              {invoice.status === 'draft' && (
                <button
                  onClick={() => updateStatus('sent')}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Odeslat
                </button>
              )}
              {invoice.status === 'sent' && invoice.payment_method === 'cash' && (
                <button
                  onClick={() => onNavigate({ page: 'receipt-new', id: invoiceId })}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  <Receipt className="w-4 h-4" />
                  Přijmout hotovost
                </button>
              )}
              {invoice.status === 'sent' && (
                <button
                  onClick={handlePayWithCard}
                  disabled={paymentProcessing}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CreditCard className="w-4 h-4" />
                  {paymentProcessing ? 'Zpracovávám...' : 'Zaplatit kartou'}
                </button>
              )}
              {invoice.status === 'sent' && invoice.payment_method !== 'cash' && (
                <button
                  onClick={() => updateStatus('paid')}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                  Označit jako zaplaceno
                </button>
              )}
              {(invoice.status === 'sent' || invoice.status === 'paid') && (
                <button
                  onClick={() => onNavigate({ page: 'delivery-new', id: invoiceId })}
                  className="flex items-center gap-2 px-4 py-2 border border-blue-300 text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                >
                  <Truck className="w-4 h-4" />
                  Vytvořit dodací list
                </button>
              )}
              {invoice.document_type === 'Zálohová faktura' && invoice.status === 'paid' && !finalInvoice && (
                <button
                  onClick={() => onNavigate({ page: 'final-invoice-new', id: invoiceId })}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Vytvořit finální fakturu
                </button>
              )}
              {!invoice.is_credit_note && invoice.status !== 'draft' && invoice.document_type !== 'Zálohová faktura' && (
                <button
                  onClick={() => onNavigate({ page: 'credit-note-new', id: invoiceId })}
                  className="flex items-center gap-2 px-4 py-2 border border-orange-300 text-orange-700 bg-orange-50 rounded-md hover:bg-orange-100 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Vystavit dobropis
                </button>
              )}
              <button
                onClick={handleDuplicateInvoice}
                disabled={duplicating}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Copy className="w-4 h-4" />
                Kopírovat fakturu
              </button>
              <button
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                onClick={() => onNavigate({ page: 'edit', id: invoiceId })}
              >
                <Edit className="w-4 h-4" />
                Upravit
              </button>
              <button
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                onClick={() => exportInvoiceToPDF(invoice, items, userProfile)}
              >
                <Download className="w-4 h-4" />
                Export PDF
              </button>
              <button
                onClick={handleDeleteInvoice}
                disabled={deleting}
                className="flex items-center gap-2 px-4 py-2 border border-red-300 text-red-700 bg-red-50 rounded-md hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4" />
                Smazat
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Odběratel</h3>
              <div className="space-y-1">
                <div className="font-semibold text-gray-900">{invoice.client_name}</div>
                {invoice.client_ico && (
                  <div className="text-sm text-gray-600">IČO: {invoice.client_ico}</div>
                )}
                {invoice.client_dic && (
                  <div className="text-sm text-gray-600">DIČ: {invoice.client_dic}</div>
                )}
                {invoice.client_address && (
                  <div className="text-sm text-gray-600 whitespace-pre-line">
                    {invoice.client_address}
                  </div>
                )}
                {invoice.client_email && (
                  <div className="text-sm text-gray-600">{invoice.client_email}</div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Fakturační údaje</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Datum vystavení:</span>
                  <span className="font-medium text-gray-900">{formatDate(invoice.issue_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Datum splatnosti:</span>
                  <span className="font-medium text-gray-900">{formatDate(invoice.due_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Forma úhrady:</span>
                  <span className="font-medium text-gray-900">
                    {paymentMethodLabels[invoice.payment_method] || invoice.payment_method}
                  </span>
                </div>
                {invoice.variable_symbol && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Variabilní symbol:</span>
                    <span className="font-medium text-gray-900">{invoice.variable_symbol}</span>
                  </div>
                )}
              </div>
            </div>

            {invoice.status !== 'draft' && invoice.status !== 'paid' && userProfile?.iban && invoice.variable_symbol && (
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">QR Platba</h3>
                <QRPayment
                  iban={userProfile.iban}
                  amount={invoice.total}
                  variableSymbol={invoice.variable_symbol}
                  invoiceNumber={invoice.invoice_number}
                />
              </div>
            )}
          </div>
        </div>

        <div className="p-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Položky faktury</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-200">
                <tr>
                  <th className="pb-3 text-left text-sm font-medium text-gray-500">Název</th>
                  <th className="pb-3 text-right text-sm font-medium text-gray-500">Množství</th>
                  <th className="pb-3 text-center text-sm font-medium text-gray-500">Jednotka</th>
                  <th className="pb-3 text-right text-sm font-medium text-gray-500">Cena/jedn.</th>
                  <th className="pb-3 text-center text-sm font-medium text-gray-500">DPH</th>
                  <th className="pb-3 text-right text-sm font-medium text-gray-500">Celkem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 text-gray-900">{item.name}</td>
                    <td className="py-3 text-right text-gray-900">{item.quantity}</td>
                    <td className="py-3 text-center text-gray-600">{item.unit}</td>
                    <td className="py-3 text-right text-gray-900">
                      {formatCurrency(item.unit_price)}
                    </td>
                    <td className="py-3 text-center text-gray-600">{item.vat_rate}%</td>
                    <td className="py-3 text-right font-medium text-gray-900">
                      {formatCurrency(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 max-w-md ml-auto space-y-2 border-t pt-6">
            <div className="flex justify-between text-gray-700">
              <span>Základ:</span>
              <span className="font-medium">{formatCurrency(invoice.subtotal)}</span>
            </div>
            {invoice.vat_12 > 0 && (
              <div className="flex justify-between text-gray-700">
                <span>DPH 12%:</span>
                <span className="font-medium">{formatCurrency(invoice.vat_12)}</span>
              </div>
            )}
            {invoice.vat_21 > 0 && (
              <div className="flex justify-between text-gray-700">
                <span>DPH 21%:</span>
                <span className="font-medium">{formatCurrency(invoice.vat_21)}</span>
              </div>
            )}
            <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t">
              <span>Celkem k úhradě:</span>
              <span>{formatCurrency(invoice.total)}</span>
            </div>
          </div>

          {creditNotes.length > 0 && (
            <div className="mt-8 p-6 bg-orange-50 border border-orange-200 rounded-lg">
              <h3 className="text-lg font-semibold text-orange-900 mb-4">Dobropisy k této faktuře</h3>
              <div className="space-y-3">
                {creditNotes.map((creditNote) => (
                  <div
                    key={creditNote.id}
                    className="flex items-center justify-between p-4 bg-white rounded-md border border-orange-200 hover:border-orange-300 transition-colors cursor-pointer"
                    onClick={() => onNavigate({ page: 'detail', id: creditNote.id })}
                  >
                    <div className="flex items-center gap-4">
                      <FileText className="w-5 h-5 text-orange-600" />
                      <div>
                        <div className="font-medium text-gray-900">{creditNote.invoice_number}</div>
                        <div className="text-sm text-gray-600">
                          {formatDate(creditNote.issue_date)} • {creditNote.credit_note_reason}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-orange-600">{formatCurrency(creditNote.total)}</div>
                      <div className="text-xs text-gray-500">Dobropis</div>
                    </div>
                  </div>
                ))}
                <div className="mt-4 pt-4 border-t border-orange-200 flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Celkem dobropisů:</span>
                  <span className="text-lg font-bold text-orange-600">
                    {formatCurrency(creditNotes.reduce((sum, cn) => sum + cn.total, 0))}
                  </span>
                </div>
                {invoice.total + creditNotes.reduce((sum, cn) => sum + cn.total, 0) !== 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-gray-700">Zbývá k úhradě:</span>
                    <span className="text-base font-bold text-gray-900">
                      {formatCurrency(invoice.total + creditNotes.reduce((sum, cn) => sum + cn.total, 0))}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {finalInvoice && (
            <div className="mt-8 p-6 bg-purple-50 border border-purple-200 rounded-lg">
              <h3 className="text-lg font-semibold text-purple-900 mb-4">Finální faktura</h3>
              <div
                className="flex items-center justify-between p-4 bg-white rounded-md border border-purple-200 hover:border-purple-300 transition-colors cursor-pointer"
                onClick={() => onNavigate({ page: 'detail', id: finalInvoice.id })}
              >
                <div className="flex items-center gap-4">
                  <FileText className="w-5 h-5 text-purple-600" />
                  <div>
                    <div className="font-medium text-gray-900">{finalInvoice.invoice_number}</div>
                    <div className="text-sm text-gray-600">
                      {formatDate(finalInvoice.issue_date)} • {statusLabels[finalInvoice.status]}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-purple-600">{formatCurrency(finalInvoice.total)}</div>
                  <div className="text-xs text-gray-500">Finální faktura</div>
                </div>
              </div>
            </div>
          )}

          {proformaInvoice && (
            <div className="mt-8 p-6 bg-purple-50 border border-purple-200 rounded-lg">
              <h3 className="text-lg font-semibold text-purple-900 mb-4">Zálohová faktura</h3>
              <div
                className="flex items-center justify-between p-4 bg-white rounded-md border border-purple-200 hover:border-purple-300 transition-colors cursor-pointer"
                onClick={() => onNavigate({ page: 'detail', id: proformaInvoice.id })}
              >
                <div className="flex items-center gap-4">
                  <FileText className="w-5 h-5 text-purple-600" />
                  <div>
                    <div className="font-medium text-gray-900">{proformaInvoice.invoice_number}</div>
                    <div className="text-sm text-gray-600">
                      {formatDate(proformaInvoice.issue_date)} • {statusLabels[proformaInvoice.status]}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-purple-600">{formatCurrency(proformaInvoice.total)}</div>
                  <div className="text-xs text-gray-500">Záloha odečtena</div>
                </div>
              </div>
            </div>
          )}

          {userProfile && (
            <DeliveryNotesList
              invoiceId={invoiceId}
              invoice={invoice}
              profile={userProfile}
              onNavigate={onNavigate}
            />
          )}
        </div>
      </div>
        </div>
      </div>
    </div>
  );
}
