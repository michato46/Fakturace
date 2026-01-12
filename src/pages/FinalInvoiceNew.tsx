import { useState, useEffect } from 'react';
import { ArrowLeft, FileText, Save, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDateForInput } from '../utils/formatters';
import { generateAutomaticInvoiceNumber } from '../utils/invoice-numbering';
import type { Invoice, InvoiceItem, Unit, VATRate } from '../types/database';

interface FinalInvoiceNewProps {
  proformaInvoiceId: string;
  onNavigate: (route: { page: string; id?: string }) => void;
  onSuccess: (message: string) => void;
}

interface InvoiceItemForm {
  id: string;
  name: string;
  quantity: string;
  unit: Unit;
  unit_price: string;
  vat_rate: VATRate;
}

export default function FinalInvoiceNew({ proformaInvoiceId, onNavigate, onSuccess }: FinalInvoiceNewProps) {
  const [proformaInvoice, setProformaInvoice] = useState<Invoice | null>(null);
  const [proformaItems, setProformaItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState(formatDateForInput(new Date()));
  const [dueDate, setDueDate] = useState('');
  const [taxableDate, setTaxableDate] = useState(formatDateForInput(new Date()));
  const [note, setNote] = useState('');
  const [items, setItems] = useState<InvoiceItemForm[]>([]);

  useEffect(() => {
    loadProformaInvoice();
  }, [proformaInvoiceId]);

  const loadProformaInvoice = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', proformaInvoiceId)
        .maybeSingle();

      if (invoiceError) throw invoiceError;
      if (!invoiceData) {
        alert('Zálohová faktura nebyla nalezena');
        onNavigate({ page: 'dashboard' });
        return;
      }

      if (invoiceData.document_type !== 'Zálohová faktura') {
        alert('Tento doklad není zálohová faktura');
        onNavigate({ page: 'detail', id: proformaInvoiceId });
        return;
      }

      const { data: existingFinal } = await supabase
        .from('invoices')
        .select('id')
        .eq('proforma_id', proformaInvoiceId)
        .maybeSingle();

      if (existingFinal) {
        alert('K této záloze již byla vytvořena finální faktura');
        onNavigate({ page: 'detail', id: existingFinal.id });
        return;
      }

      setProformaInvoice(invoiceData);

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', proformaInvoiceId);

      if (itemsError) throw itemsError;
      setProformaItems(itemsData || []);

      const formItems: InvoiceItemForm[] = (itemsData || []).map(item => ({
        id: crypto.randomUUID(),
        name: item.name,
        quantity: String(item.quantity),
        unit: item.unit,
        unit_price: String(item.unit_price / 100),
        vat_rate: item.vat_rate,
      }));

      formItems.push({
        id: crypto.randomUUID(),
        name: `Odpočet zálohy č. ${invoiceData.invoice_number}`,
        quantity: '1',
        unit: 'ks',
        unit_price: String(-(invoiceData.total / 100)),
        vat_rate: 0,
      });

      setItems(formItems);

      const newInvoiceNumber = await generateAutomaticInvoiceNumber(user.id);
      setInvoiceNumber(newInvoiceNumber);

      const newDueDate = new Date();
      newDueDate.setDate(newDueDate.getDate() + 14);
      setDueDate(formatDateForInput(newDueDate));
    } catch (error) {
      console.error('Error loading proforma invoice:', error);
      alert('Chyba při načítání zálohové faktury');
    } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    setItems([
      ...items,
      { id: crypto.randomUUID(), name: '', quantity: '1', unit: 'ks', unit_price: '', vat_rate: 21 }
    ]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof InvoiceItemForm, value: string | number) => {
    setItems(items.map(item =>
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const calculateItemTotal = (item: InvoiceItemForm): number => {
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const vatRate = item.vat_rate / 100;
    return Math.round(quantity * unitPrice * 100 * (1 + vatRate));
  };

  const calculateTotals = () => {
    let subtotal = 0;
    let vat12 = 0;
    let vat21 = 0;

    items.forEach(item => {
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      const itemSubtotal = Math.round(quantity * unitPrice * 100);

      subtotal += itemSubtotal;

      if (item.vat_rate === 12) {
        vat12 += Math.round(itemSubtotal * 0.12);
      } else if (item.vat_rate === 21) {
        vat21 += Math.round(itemSubtotal * 0.21);
      }
    });

    const total = subtotal + vat12 + vat21;

    return { subtotal, vat12, vat21, total };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!proformaInvoice) return;

    const totals = calculateTotals();

    if (totals.total < 0) {
      alert('Celková částka finální faktury nesmí být záporná. Odpočet zálohy je větší než nové položky.');
      return;
    }

    if (items.length === 0 || !items.some(item => item.name && item.quantity && item.unit_price)) {
      alert('Přidejte alespoň jednu položku.');
      return;
    }

    setSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: finalInvoiceData, error: finalInvoiceError } = await supabase
        .from('invoices')
        .insert({
          user_id: user.id,
          invoice_number: invoiceNumber,
          document_type: 'Faktura',
          proforma_id: proformaInvoiceId,

          supplier_name: proformaInvoice.supplier_name,
          supplier_street: proformaInvoice.supplier_street,
          supplier_city: proformaInvoice.supplier_city,
          supplier_zip: proformaInvoice.supplier_zip,
          supplier_ico: proformaInvoice.supplier_ico,
          supplier_dic: proformaInvoice.supplier_dic,
          supplier_phone: proformaInvoice.supplier_phone,
          supplier_email: proformaInvoice.supplier_email,
          supplier_bank_account: proformaInvoice.supplier_bank_account,

          client_name: proformaInvoice.client_name,
          client_ico: proformaInvoice.client_ico,
          client_dic: proformaInvoice.client_dic,
          client_address: proformaInvoice.client_address,
          client_street: proformaInvoice.client_street,
          client_city: proformaInvoice.client_city,
          client_zip: proformaInvoice.client_zip,
          client_phone: proformaInvoice.client_phone,
          client_email: proformaInvoice.client_email,

          issue_date: issueDate,
          due_date: dueDate,
          taxable_date: taxableDate,
          payment_method: proformaInvoice.payment_method,
          variable_symbol: proformaInvoice.variable_symbol,
          constant_symbol: proformaInvoice.constant_symbol,
          note: note || null,

          subtotal: totals.subtotal,
          vat_12: totals.vat12,
          vat_21: totals.vat21,
          total: totals.total,
          status: 'draft',
        })
        .select()
        .single();

      if (finalInvoiceError) throw finalInvoiceError;

      const finalInvoiceItems = items
        .filter(item => item.name && item.quantity && item.unit_price)
        .map(item => ({
          invoice_id: finalInvoiceData.id,
          name: item.name,
          quantity: parseFloat(item.quantity),
          unit: item.unit,
          unit_price: Math.round(parseFloat(item.unit_price) * 100),
          vat_rate: item.vat_rate,
          total: calculateItemTotal(item),
        }));

      if (finalInvoiceItems.length > 0) {
        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(finalInvoiceItems);

        if (itemsError) throw itemsError;
      }

      onSuccess('Finální faktura byla vytvořena.');
      onNavigate({ page: 'detail', id: finalInvoiceData.id });
    } catch (error) {
      console.error('Error creating final invoice:', error);
      alert('Chyba při vytváření finální faktury: ' + (error as Error).message);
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

  if (!proformaInvoice) return null;

  const totals = calculateTotals();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-8">
        <button
          onClick={() => onNavigate({ page: 'detail', id: proformaInvoiceId })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Zpět na zálohovou fakturu
        </button>

        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Vytvořit finální fakturu</h1>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-blue-900 mb-2">Ke zálohové faktuře č. {proformaInvoice.invoice_number}</h3>
        <div className="text-sm text-blue-800">
          <p>Výše zálohy: {formatCurrency(proformaInvoice.total)}</p>
          <p className="mt-2">Záloha bude automaticky odečtena od celkové částky finální faktury.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Číslo faktury *
            </label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Datum splatnosti *
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Datum zdanitelného plnění
          </label>
          <input
            type="date"
            value={taxableDate}
            onChange={(e) => setTaxableDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Položky faktury</h3>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Přidat položku
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={item.id} className="flex gap-4 items-start p-4 border border-gray-200 rounded-md">
                <div className="flex-1 grid grid-cols-1 md:grid-cols-6 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Název</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Množství</label>
                    <input
                      type="number"
                      step="0.01"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, 'quantity', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Jednotka</label>
                    <select
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="ks">ks</option>
                      <option value="hod">hod</option>
                      <option value="m²">m²</option>
                      <option value="kg">kg</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Jedn. cena (Kč)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) => updateItem(item.id, 'unit_price', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">DPH (%)</label>
                    <select
                      value={item.vat_rate}
                      onChange={(e) => updateItem(item.id, 'vat_rate', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    >
                      <option value={0}>0</option>
                      <option value={12}>12</option>
                      <option value={21}>21</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-md mt-6"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Volitelná poznámka k faktuře"
          />
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex justify-between mb-2">
            <span className="text-sm text-gray-600">Základ:</span>
            <span className="text-sm font-medium text-gray-900">{formatCurrency(totals.subtotal)}</span>
          </div>
          {totals.vat12 > 0 && (
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-600">DPH 12%:</span>
              <span className="text-sm font-medium text-gray-900">{formatCurrency(totals.vat12)}</span>
            </div>
          )}
          {totals.vat21 > 0 && (
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-600">DPH 21%:</span>
              <span className="text-sm font-medium text-gray-900">{formatCurrency(totals.vat21)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
            <span className="text-base font-semibold text-gray-900">Celkem k úhradě:</span>
            <span className={`text-base font-bold ${totals.total < 0 ? 'text-red-600' : 'text-blue-600'}`}>
              {formatCurrency(totals.total)}
            </span>
          </div>
        </div>

        {totals.total < 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-red-800">
              Celková částka nesmí být záporná. Odpočet zálohy je větší než nové položky.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'detail', id: proformaInvoiceId })}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Zrušit
          </button>
          <button
            type="submit"
            disabled={saving || totals.total < 0}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Ukládám...' : 'Vytvořit finální fakturu'}
          </button>
        </div>
      </form>
    </div>
  );
}
