import { useState, useEffect } from 'react';
import { Truck, Eye, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate } from '../utils/formatters';
import { calculateDeliveryProgress } from '../utils/delivery-note-utils';
import { generateDeliveryNotePDF } from '../utils/delivery-note-pdf';
import type { DeliveryNote, DeliveryNoteItem, Invoice, UserProfile } from '../types/database';

interface DeliveryNotesListProps {
  invoiceId: string;
  invoice: Invoice;
  profile: UserProfile;
  onNavigate: (route: { page: string; id: string }) => void;
}

export default function DeliveryNotesList({ invoiceId, invoice, profile, onNavigate }: DeliveryNotesListProps) {
  const [deliveryNotes, setDeliveryNotes] = useState<Array<DeliveryNote & { items: DeliveryNoteItem[] }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeliveryNotes();
  }, [invoiceId]);

  const loadDeliveryNotes = async () => {
    try {
      const { data: notesData, error: notesError } = await supabase
        .from('delivery_notes')
        .select('*')
        .eq('invoice_id', invoiceId)
        .order('delivery_date', { ascending: false });

      if (notesError) throw notesError;

      if (notesData && notesData.length > 0) {
        const notesWithItems = await Promise.all(
          notesData.map(async (note) => {
            const { data: itemsData, error: itemsError } = await supabase
              .from('delivery_note_items')
              .select('*')
              .eq('delivery_note_id', note.id)
              .order('sort_order');

            if (itemsError) throw itemsError;

            return {
              ...note,
              items: itemsData || [],
            };
          })
        );

        setDeliveryNotes(notesWithItems);
      }
    } catch (error) {
      console.error('Error loading delivery notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (deliveryNote: DeliveryNote & { items: DeliveryNoteItem[] }) => {
    generateDeliveryNotePDF({
      deliveryNote,
      items: deliveryNote.items,
      invoice,
      profile,
    });
  };

  if (loading) {
    return <div className="text-gray-500">Načítám dodací listy...</div>;
  }

  if (deliveryNotes.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-gray-200 pt-6 mt-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Truck className="w-5 h-5 text-blue-600" />
        Dodací listy
      </h2>

      <div className="space-y-3">
        {deliveryNotes.map((note) => {
          const progress = calculateDeliveryProgress(note.items);
          const isComplete = progress.percentage === 100;

          return (
            <div
              key={note.id}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-semibold text-gray-900">
                      {note.delivery_number}
                    </span>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        isComplete
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {isComplete ? 'Dodáno kompletně' : `Dodáno částečně (${progress.percentage}%)`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Datum dodání:</span>{' '}
                      <span className="text-gray-900">{formatDate(note.delivery_date)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Místo dodání:</span>{' '}
                      <span className="text-gray-900">{note.delivery_name}</span>
                    </div>
                  </div>

                  {note.note && (
                    <div className="mt-2 text-sm text-gray-600">
                      <span className="font-medium">Poznámka:</span> {note.note}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => onNavigate({ page: 'delivery-detail', id: note.id })}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                    title="Detail"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDownloadPDF(note)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                    title="Stáhnout PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
