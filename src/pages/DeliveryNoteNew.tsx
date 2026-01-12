import { useState, useEffect } from 'react';
import { Truck, Save, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateForInput } from '../utils/formatters';
import { generateDeliveryNumber } from '../utils/delivery-note-utils';
import type { Invoice, InvoiceItem } from '../types/database';

interface DeliveryNoteNewProps {
  invoiceId: string;
  onNavigate: (route: { page: string; id: string }) => void;
  onSuccess: (message: string) => void;
}

interface DeliveryItem {
  invoiceItemId: string;
  name: string;
  quantity: number;
  unit: string;
  deliveredQuantity: number;
}

export default function DeliveryNoteNew({ invoiceId, onNavigate, onSuccess }: DeliveryNoteNewProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deliveryNumber, setDeliveryNumber] = useState(generateDeliveryNumber());
  const [deliveryDate, setDeliveryDate] = useState(formatDateForInput(new Date()));
  const [deliveryName, setDeliveryName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryContact, setDeliveryContact] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<DeliveryItem[]>([]);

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
        return;
      }

      setInvoice(invoiceData);
      setDeliveryName(invoiceData.client_name);
      setDeliveryAddress(invoiceData.client_address || '');

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId);

      if (itemsError) throw itemsError;

      const deliveryItems = (itemsData || []).map((item: InvoiceItem) => ({
        invoiceItemId: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        deliveredQuantity: item.quantity,
      }));

      setItems(deliveryItems);
    } catch (error) {
      console.error('Error loading invoice:', error);
      alert('Chyba při načítání faktury');
    } finally {
      setLoading(false);
    }
  };

  const handleItemDeliveredQuantityChange = (index: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    const newItems = [...items];
    newItems[index].deliveredQuantity = Math.max(0, Math.min(numValue, newItems[index].quantity));
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!invoice) return;

    if (items.some(item => item.deliveredQuantity < 0)) {
      alert('Dodané množství nemůže být záporné');
      return;
    }

    setSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: deliveryNoteData, error: deliveryNoteError } = await supabase
        .from('delivery_notes')
        .insert({
          user_id: user.id,
          invoice_id: invoiceId,
          delivery_number: deliveryNumber,
          delivery_date: deliveryDate,
          delivery_name: deliveryName,
          delivery_address: deliveryAddress || null,
          delivery_contact: deliveryContact || null,
          note: note || null,
        })
        .select()
        .single();

      if (deliveryNoteError) throw deliveryNoteError;

      const deliveryNoteItems = items.map((item, index) => ({
        delivery_note_id: deliveryNoteData.id,
        invoice_item_id: item.invoiceItemId,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        delivered_quantity: item.deliveredQuantity,
        sort_order: index,
      }));

      const { error: itemsError } = await supabase
        .from('delivery_note_items')
        .insert(deliveryNoteItems);

      if (itemsError) throw itemsError;

      onSuccess('Dodací list byl vytvořen.');
      onNavigate({ page: 'delivery-detail', id: deliveryNoteData.id });
    } catch (error) {
      console.error('Error creating delivery note:', error);
      alert('Chyba při vytváření dodacího listu.');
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

  if (!invoice) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="text-center text-red-600">Faktura nebyla nalezena.</div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-8">
        <button
          onClick={() => onNavigate({ page: 'detail', id: invoiceId })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Zpět na fakturu
        </button>

        <div className="flex items-center gap-3">
          <Truck className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Nový dodací list</h1>
            <p className="text-gray-600">K faktuře č. {invoice.invoice_number}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Číslo dodacího listu *
            </label>
            <input
              type="text"
              value={deliveryNumber}
              onChange={(e) => setDeliveryNumber(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Datum dodání *
            </label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Místo dodání</h3>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Název / Firma *
            </label>
            <input
              type="text"
              value={deliveryName}
              onChange={(e) => setDeliveryName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dodací adresa
            </label>
            <textarea
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kontaktní osoba
            </label>
            <input
              type="text"
              value={deliveryContact}
              onChange={(e) => setDeliveryContact(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Položky</h3>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase">
                    Položka
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900 uppercase">
                    Objednáno
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900 uppercase">
                    Dodáno *
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-900 uppercase">
                    Jednotka
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item, index) => (
                  <tr key={item.invoiceItemId}>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-900 text-right">{item.quantity}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        value={item.deliveredQuantity}
                        onChange={(e) => handleItemDeliveredQuantityChange(index, e.target.value)}
                        className="w-24 px-2 py-1 text-sm text-right border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 text-center">{item.unit}</td>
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="např. Zbývající zboží bude dodáno příští týden"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'detail', id: invoiceId })}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Zrušit
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Ukládám...' : 'Vytvořit dodací list'}
          </button>
        </div>
      </form>
    </div>
  );
}
