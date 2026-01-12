import { useState, useEffect } from 'react';
import { X, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/formatters';
import type { Invoice } from '../types/database';

interface ManualMatchModalProps {
  transaction: {
    id: string;
    transaction_date: string;
    amount: number;
    counter_name: string;
    variable_symbol: string;
  };
  onClose: () => void;
  onSuccess: () => void;
}

export default function ManualMatchModal({ transaction, onClose, onSuccess }: ManualMatchModalProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [matching, setMatching] = useState(false);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['sent', 'overdue'])
        .order('issue_date', { ascending: false });

      if (error) throw error;

      setInvoices(data || []);
    } catch (error) {
      console.error('Error loading invoices:', error);
      alert('Chyba při načítání faktur');
    } finally {
      setLoading(false);
    }
  };

  const handleMatch = async (invoiceId: string) => {
    setMatching(true);

    try {
      const { error: updateError } = await supabase
        .from('bank_transactions')
        .update({
          matched_invoice_id: invoiceId,
          match_status: 'manually_matched',
        })
        .eq('id', transaction.id);

      if (updateError) throw updateError;

      const { error: paymentError } = await supabase
        .from('invoice_payments')
        .insert({
          invoice_id: invoiceId,
          transaction_id: transaction.id,
          amount: transaction.amount,
          payment_date: transaction.transaction_date,
          payment_method: 'bank_transfer',
        });

      if (paymentError) throw paymentError;

      const { error: invoiceUpdateError } = await supabase
        .from('invoices')
        .update({
          status: 'paid',
          payment_date: transaction.transaction_date,
        })
        .eq('id', invoiceId);

      if (invoiceUpdateError) throw invoiceUpdateError;

      onSuccess();
    } catch (error) {
      console.error('Error matching transaction:', error);
      alert('Chyba při párování transakce');
    } finally {
      setMatching(false);
    }
  };

  const filteredInvoices = invoices.filter(invoice => {
    if (!searchQuery) return true;

    const query = searchQuery.toLowerCase();
    return (
      invoice.invoice_number.toLowerCase().includes(query) ||
      invoice.client_name.toLowerCase().includes(query)
    );
  });

  const getSimilarityScore = (invoice: Invoice): number => {
    let score = 0;

    if (invoice.invoice_number === transaction.variable_symbol) {
      score += 50;
    }

    const amountDiff = Math.abs(invoice.total - transaction.amount);
    if (amountDiff === 0) {
      score += 30;
    } else if (amountDiff < 100) {
      score += 20;
    } else if (amountDiff < 1000) {
      score += 10;
    }

    if (invoice.client_name.toLowerCase().includes(transaction.counter_name.toLowerCase())) {
      score += 20;
    }

    return score;
  };

  const sortedInvoices = [...filteredInvoices].sort((a, b) => {
    const scoreA = getSimilarityScore(a);
    const scoreB = getSimilarityScore(b);
    return scoreB - scoreA;
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Spárovat transakci s fakturou</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Detail transakce</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Datum:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {formatDate(transaction.transaction_date)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Částka:</span>
                <span className="ml-2 font-medium text-green-600">
                  {formatCurrency(transaction.amount)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Protiúčet:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {transaction.counter_name || '-'}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Variabilní symbol:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {transaction.variable_symbol || '-'}
                </span>
              </div>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hledat fakturu podle čísla nebo klienta..."
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-8 text-gray-500">Načítám faktury...</div>
          ) : sortedInvoices.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">
                {invoices.length === 0
                  ? 'Žádné nezaplacené faktury k dispozici'
                  : 'Žádné faktury neodpovídají hledání'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedInvoices.map((invoice) => {
                const similarityScore = getSimilarityScore(invoice);
                const isHighMatch = similarityScore >= 50;
                const isMediumMatch = similarityScore >= 20 && similarityScore < 50;

                return (
                  <div
                    key={invoice.id}
                    className={`border rounded-lg p-4 hover:shadow-md transition-shadow ${
                      isHighMatch
                        ? 'border-green-300 bg-green-50'
                        : isMediumMatch
                        ? 'border-yellow-300 bg-yellow-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {invoice.invoice_number}
                          </h3>
                          {isHighMatch && (
                            <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-1 rounded">
                              Vysoká shoda
                            </span>
                          )}
                          {isMediumMatch && (
                            <span className="text-xs font-semibold text-yellow-700 bg-yellow-100 px-2 py-1 rounded">
                              Možná shoda
                            </span>
                          )}
                        </div>
                        <div className="space-y-1 text-sm">
                          <div>
                            <span className="text-gray-600">Klient:</span>
                            <span className="ml-2 text-gray-900">{invoice.client_name}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Částka:</span>
                            <span className="ml-2 font-medium text-gray-900">
                              {formatCurrency(invoice.total)}
                            </span>
                            {Math.abs(invoice.total - transaction.amount) > 0 && (
                              <span className="ml-2 text-xs text-gray-500">
                                (rozdíl: {formatCurrency(Math.abs(invoice.total - transaction.amount))})
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-gray-600">Vystaveno:</span>
                            <span className="ml-2 text-gray-900">
                              {formatDate(invoice.issue_date)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Splatnost:</span>
                            <span className="ml-2 text-gray-900">
                              {formatDate(invoice.due_date)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleMatch(invoice.id)}
                        disabled={matching}
                        className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {matching ? 'Párování...' : 'Spárovat'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Zrušit
          </button>
        </div>
      </div>
    </div>
  );
}
