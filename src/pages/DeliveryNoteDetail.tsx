import { useState, useEffect } from 'react';
import { Truck, Download, ArrowLeft, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate } from '../utils/formatters';
import { calculateDeliveryProgress, getRemainingItems } from '../utils/delivery-note-utils';
import { generateDeliveryNotePDF } from '../utils/delivery-note-pdf';
import type { DeliveryNote, DeliveryNoteItem, Invoice, UserProfile } from '../types/database';

interface DeliveryNoteDetailProps {
  deliveryNoteId: string;
  onNavigate: (route: { page: string; id: string }) => void;
}

export default function DeliveryNoteDetail({ deliveryNoteId, onNavigate }: DeliveryNoteDetailProps) {
  const [deliveryNote, setDeliveryNote] = useState<DeliveryNote | null>(null);
  const [items, setItems] = useState<DeliveryNoteItem[]>([]);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [deliveryNoteId]);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [deliveryNoteResult, profileResult] = await Promise.all([
        supabase
          .from('delivery_notes')
          .select('*')
          .eq('id', deliveryNoteId)
          .maybeSingle(),
        supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle(),
      ]);

      if (deliveryNoteResult.error) throw deliveryNoteResult.error;
      if (profileResult.error) throw profileResult.error;

      setDeliveryNote(deliveryNoteResult.data);
      setProfile(profileResult.data);

      if (deliveryNoteResult.data) {
        const { data: itemsData, error: itemsError } = await supabase
          .from('delivery_note_items')
          .select('*')
          .eq('delivery_note_id', deliveryNoteId)
          .order('sort_order');

        if (itemsError) throw itemsError;
        setItems(itemsData || []);

        const { data: invoiceData, error: invoiceError } = await supabase
          .from('invoices')
          .select('*')
          .eq('id', deliveryNoteResult.data.invoice_id)
          .maybeSingle();

        if (invoiceError) throw invoiceError;
        setInvoice(invoiceData);
      }
    } catch (error) {
      console.error('Error loading delivery note:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!deliveryNote || !invoice || !profile) return;

    generateDeliveryNotePDF({
      deliveryNote,
      items,
      invoice,
      profile,
    });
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

  if (!deliveryNote || !invoice || !profile) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="text-center text-red-600">Dodací list nebyl nalezen.</div>
      </div>
    );
  }

  const progress = calculateDeliveryProgress(items);
  const isComplete = progress.percentage === 100;
  const remainingItems = getRemainingItems(items);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-8">
        <button
          onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Zpět na fakturu
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Truck className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dodací list</h1>
              <p className="text-gray-600">{deliveryNote.delivery_number}</p>
            </div>
          </div>

          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Stáhnout PDF
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="w-5 h-5 text-blue-600" />
          <span className="font-medium text-blue-900">Propojeno s fakturou</span>
        </div>
        <p className="text-sm text-blue-800">
          Tento dodací list je propojen s fakturou č. {invoice.invoice_number}
        </p>
        <button
          onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
          className="mt-2 text-sm text-blue-600 hover:text-blue-700 underline"
        >
          Zobrazit fakturu
        </button>
      </div>

      {!isComplete && remainingItems.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <h3 className="font-medium text-yellow-900 mb-2">Zbývá dodat:</h3>
          <ul className="text-sm text-yellow-800 space-y-1">
            {remainingItems.map((item, index) => (
              <li key={index}>
                {item.name} - {item.remaining} {item.unit}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="border-b border-gray-200 pb-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Základní údaje</h2>
            <span
              className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                isComplete
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {isComplete ? 'Dodáno kompletně' : `Dodáno částečně (${progress.percentage}%)`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="text-sm text-gray-600 mb-1">Číslo dodacího listu</div>
              <div className="text-lg font-medium text-gray-900">{deliveryNote.delivery_number}</div>
            </div>

            <div>
              <div className="text-sm text-gray-600 mb-1">Datum dodání</div>
              <div className="text-lg font-medium text-gray-900">{formatDate(deliveryNote.delivery_date)}</div>
            </div>
          </div>
        </div>

        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Místo dodání</h2>

          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-1">Název / Firma</div>
            <div className="text-lg font-medium text-gray-900">{deliveryNote.delivery_name}</div>
          </div>

          {deliveryNote.delivery_address && (
            <div className="mb-4">
              <div className="text-sm text-gray-600 mb-1">Adresa</div>
              <div className="text-gray-900 whitespace-pre-line">{deliveryNote.delivery_address}</div>
            </div>
          )}

          {deliveryNote.delivery_contact && (
            <div>
              <div className="text-sm text-gray-600 mb-1">Kontaktní osoba</div>
              <div className="text-gray-900">{deliveryNote.delivery_contact}</div>
            </div>
          )}
        </div>

        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Položky</h2>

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
                    Dodáno
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-900 uppercase">
                    Jednotka
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => {
                  const isPartial = item.delivered_quantity < item.quantity;
                  return (
                    <tr key={item.id} className={isPartial ? 'bg-yellow-50' : ''}>
                      <td className="px-4 py-3 text-sm text-gray-900">{item.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">{item.quantity}</td>
                      <td className={`px-4 py-3 text-sm font-medium text-right ${isPartial ? 'text-yellow-800' : 'text-gray-900'}`}>
                        {item.delivered_quantity}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 text-center">{item.unit}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {deliveryNote.note && (
          <div className="pb-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Poznámka</h2>
            <div className="text-gray-900 whitespace-pre-line">{deliveryNote.note}</div>
          </div>
        )}

        <div className="text-xs text-gray-500 text-center pt-4 border-t border-gray-200">
          Vytvořeno {formatDate(deliveryNote.created_at)}
        </div>
      </div>
    </div>
  );
}
