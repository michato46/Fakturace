import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Unit, VATRate, Invoice, InvoiceItem } from '../types/database';
import { formatCurrency, validateICO, validateDIC, formatDateForInput } from '../utils/formatters';
import IcoInputWithAres from '../components/IcoInputWithAres';
import type { AresData } from '../components/IcoInputWithAres';

interface InvoiceEditProps {
  invoiceId: string;
  onNavigate: (route: { page: 'dashboard' } | { page: 'detail'; id: string }) => void;
  onSuccess: (message: string) => void;
}

interface InvoiceItemForm {
  id: string;
  dbId?: string;
  name: string;
  quantity: string;
  unit: Unit;
  unit_price: string;
  vat_rate: VATRate;
}

export default function InvoiceEdit({ invoiceId, onNavigate, onSuccess }: InvoiceEditProps) {
  const [loading, setLoading] = useState(true);
  const [clientName, setClientName] = useState('');
  const [clientICO, setClientICO] = useState('');
  const [clientDIC, setClientDIC] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [taxableDate, setTaxableDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [variableSymbol, setVariableSymbol] = useState('');
  const [items, setItems] = useState<InvoiceItemForm[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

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

      setClientName(invoiceData.client_name);
      setClientICO(invoiceData.client_ico || '');
      setClientDIC(invoiceData.client_dic || '');
      setClientAddress(invoiceData.client_address || '');
      setClientEmail(invoiceData.client_email || '');
      setInvoiceNumber(invoiceData.invoice_number);
      setIssueDate(invoiceData.issue_date);
      setDueDate(invoiceData.due_date);
      setTaxableDate(invoiceData.taxable_date || invoiceData.issue_date);
      setPaymentMethod(invoiceData.payment_method);
      setVariableSymbol(invoiceData.variable_symbol || '');

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId);

      if (itemsError) throw itemsError;

      const formItems: InvoiceItemForm[] = (itemsData || []).map(item => ({
        id: crypto.randomUUID(),
        dbId: item.id,
        name: item.name,
        quantity: String(item.quantity),
        unit: item.unit,
        unit_price: String(item.unit_price / 100),
        vat_rate: item.vat_rate,
      }));

      setItems(formItems.length > 0 ? formItems : [
        { id: crypto.randomUUID(), name: '', quantity: '1', unit: 'ks', unit_price: '', vat_rate: 21 }
      ]);
    } catch (error) {
      console.error('Error loading invoice:', error);
      alert('Chyba při načítání faktury');
    } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    setItems([...items, { id: crypto.randomUUID(), name: '', quantity: '1', unit: 'ks', unit_price: '', vat_rate: 21 }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItemForm, value: string | number) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleClientAresData = (data: AresData) => {
    setClientName(data.name);
    setClientICO(data.ico);
    if (data.dic) setClientDIC(data.dic);
    const addressParts = [data.street, [data.zip, data.city].filter(Boolean).join(' ')].filter(Boolean).join('\n');
    setClientAddress(addressParts);
    onSuccess('Údaje odběratele načteny z ARES');
  };

  const calculateItemTotal = (item: InvoiceItemForm): number => {
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const subtotal = quantity * unitPrice * 100;
    const vatAmount = subtotal * (item.vat_rate / 100);
    return Math.round(subtotal + vatAmount);
  };

  const calculateTotals = () => {
    let subtotal = 0;
    let vat12 = 0;
    let vat21 = 0;

    items.forEach(item => {
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      const itemSubtotal = quantity * unitPrice * 100;

      subtotal += itemSubtotal;

      if (item.vat_rate === 12) {
        vat12 += Math.round(itemSubtotal * 0.12);
      } else if (item.vat_rate === 21) {
        vat21 += Math.round(itemSubtotal * 0.21);
      }
    });

    const total = Math.round(subtotal + vat12 + vat21);

    return { subtotal: Math.round(subtotal), vat12, vat21, total };
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!clientName.trim()) {
      newErrors.clientName = 'Název je povinný';
    }

    if (clientICO && !validateICO(clientICO)) {
      newErrors.clientICO = 'IČO musí obsahovat 8 číslic';
    }

    if (clientDIC && !validateDIC(clientDIC)) {
      newErrors.clientDIC = 'DIČ musí být ve formátu CZ + 8-10 číslic';
    }

    if (!issueDate) {
      newErrors.issueDate = 'Datum vystavení je povinné';
    }

    if (!dueDate) {
      newErrors.dueDate = 'Datum splatnosti je povinné';
    }

    items.forEach((item, index) => {
      if (!item.name.trim()) {
        newErrors[`item_${index}_name`] = 'Název je povinný';
      }
      if (!item.quantity || parseFloat(item.quantity) <= 0) {
        newErrors[`item_${index}_quantity`] = 'Neplatné množství';
      }
      if (!item.unit_price || parseFloat(item.unit_price) <= 0) {
        newErrors[`item_${index}_unit_price`] = 'Neplatná cena';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      return;
    }

    setSaving(true);

    try {
      const totals = calculateTotals();

      const { error: invoiceError } = await supabase
        .from('invoices')
        .update({
          client_name: clientName,
          client_ico: clientICO || null,
          client_dic: clientDIC || null,
          client_address: clientAddress || null,
          client_email: clientEmail || null,
          issue_date: issueDate,
          due_date: dueDate,
          taxable_date: taxableDate || issueDate,
          payment_method: paymentMethod,
          variable_symbol: variableSymbol || null,
          subtotal: totals.subtotal,
          vat_12: totals.vat12,
          vat_21: totals.vat21,
          total: totals.total,
        })
        .eq('id', invoiceId);

      if (invoiceError) throw invoiceError;

      const { error: deleteError } = await supabase
        .from('invoice_items')
        .delete()
        .eq('invoice_id', invoiceId);

      if (deleteError) throw deleteError;

      const invoiceItems = items.map(item => ({
        invoice_id: invoiceId,
        name: item.name,
        quantity: parseFloat(item.quantity),
        unit: item.unit,
        unit_price: Math.round(parseFloat(item.unit_price) * 100),
        vat_rate: item.vat_rate,
        total: calculateItemTotal(item),
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);

      if (itemsError) throw itemsError;

      onSuccess('Faktura byla aktualizována');
      onNavigate({ page: 'detail', id: invoiceId });
    } catch (error) {
      console.error('Error updating invoice:', error);
      alert('Chyba při aktualizaci faktury');
    } finally {
      setSaving(false);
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

  const totals = calculateTotals();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <button
          onClick={() => onNavigate({ page: 'detail', id: invoiceId })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Zpět
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Upravit fakturu</h1>

        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Údaje odběratele</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Název *
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.clientName ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.clientName && (
                  <p className="mt-1 text-sm text-red-600">{errors.clientName}</p>
                )}
              </div>

              <div>
                <IcoInputWithAres
                  value={clientICO}
                  onChange={setClientICO}
                  onAresData={handleClientAresData}
                  label="IČO"
                  error={errors.clientICO}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DIČ
                </label>
                <input
                  type="text"
                  value={clientDIC}
                  onChange={(e) => setClientDIC(e.target.value)}
                  placeholder="CZ12345678"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.clientDIC ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.clientDIC && (
                  <p className="mt-1 text-sm text-red-600">{errors.clientDIC}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Adresa
                </label>
                <textarea
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Fakturační údaje</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Číslo faktury
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Variabilní symbol
                </label>
                <input
                  type="text"
                  value={variableSymbol}
                  onChange={(e) => setVariableSymbol(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Datum vystavení *
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.issueDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.issueDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.issueDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Datum splatnosti *
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.dueDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.dueDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.dueDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DUZP
                </label>
                <input
                  type="date"
                  value={taxableDate}
                  onChange={(e) => setTaxableDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Datum uskutečnění zdanitelného plnění
                </p>
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Forma úhrady
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="bank_transfer">Bankovní převod</option>
                  <option value="cash">Hotovost</option>
                  <option value="card">Karta</option>
                </select>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Položky faktury</h2>
              <button
                onClick={addItem}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Přidat položku
              </button>
            </div>

            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={item.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Název *
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors[`item_${index}_name`] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors[`item_${index}_name`] && (
                        <p className="mt-1 text-sm text-red-600">{errors[`item_${index}_name`]}</p>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Množství *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors[`item_${index}_quantity`] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors[`item_${index}_quantity`] && (
                        <p className="mt-1 text-sm text-red-600">{errors[`item_${index}_quantity`]}</p>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Jednotka
                      </label>
                      <select
                        value={item.unit}
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="ks">ks</option>
                        <option value="hod">hod</option>
                        <option value="m²">m²</option>
                        <option value="kg">kg</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Cena/jedn. *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) => updateItem(item.id, 'unit_price', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors[`item_${index}_unit_price`] ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                      {errors[`item_${index}_unit_price`] && (
                        <p className="mt-1 text-sm text-red-600">{errors[`item_${index}_unit_price`]}</p>
                      )}
                    </div>

                    <div className="md:col-span-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        DPH
                      </label>
                      <select
                        value={item.vat_rate}
                        onChange={(e) => updateItem(item.id, 'vat_rate', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="0">0%</option>
                        <option value="12">12%</option>
                        <option value="21">21%</option>
                      </select>
                    </div>

                    <div className="md:col-span-1 flex items-end">
                      <button
                        onClick={() => removeItem(item.id)}
                        disabled={items.length === 1}
                        className="w-full px-3 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-5 h-5 mx-auto" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 text-right text-sm text-gray-600">
                    Celkem s DPH: <span className="font-semibold">{formatCurrency(calculateItemTotal(item))}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t pt-6">
            <div className="max-w-md ml-auto space-y-2">
              <div className="flex justify-between text-gray-700">
                <span>Základ:</span>
                <span className="font-medium">{formatCurrency(totals.subtotal)}</span>
              </div>
              {totals.vat12 > 0 && (
                <div className="flex justify-between text-gray-700">
                  <span>DPH 12%:</span>
                  <span className="font-medium">{formatCurrency(totals.vat12)}</span>
                </div>
              )}
              {totals.vat21 > 0 && (
                <div className="flex justify-between text-gray-700">
                  <span>DPH 21%:</span>
                  <span className="font-medium">{formatCurrency(totals.vat21)}</span>
                </div>
              )}
              <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t">
                <span>Celkem:</span>
                <span>{formatCurrency(totals.total)}</span>
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-3 pt-6 border-t">
            <button
              onClick={() => onNavigate({ page: 'detail', id: invoiceId })}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Zrušit
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Ukládám...' : 'Uložit změny'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
