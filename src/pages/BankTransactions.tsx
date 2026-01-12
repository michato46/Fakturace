import { useState, useEffect, useRef } from 'react';
import { Upload, Download, Search, Filter, X, FileText, CheckCircle, AlertCircle, Minus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { parseCSV, getSupportedFormats, type BankFormat, type ParsedTransaction } from '../utils/bank-csv-parser';
import { formatCurrency, formatDate } from '../utils/formatters';
import ManualMatchModal from '../components/ManualMatchModal';
import type { Invoice } from '../types/database';

interface BankTransactionsProps {
  onNavigate: (route: { page: 'detail'; id: string }) => void;
}

interface BankTransaction {
  id: string;
  transaction_date: string;
  amount: number;
  currency: string;
  counter_account: string;
  counter_name: string;
  variable_symbol: string;
  constant_symbol: string;
  specific_symbol: string;
  message: string;
  matched_invoice_id: string | null;
  match_status: 'unmatched' | 'auto_matched' | 'manually_matched' | 'ignored';
  imported_at: string;
  invoice_number?: string;
}

const statusColors = {
  unmatched: 'bg-yellow-100 text-yellow-800',
  auto_matched: 'bg-green-100 text-green-800',
  manually_matched: 'bg-blue-100 text-blue-800',
  ignored: 'bg-gray-100 text-gray-800',
};

const statusLabels = {
  unmatched: 'Nespárováno',
  auto_matched: 'Auto spárováno',
  manually_matched: 'Ručně spárováno',
  ignored: 'Ignorováno',
};

const statusIcons = {
  unmatched: AlertCircle,
  auto_matched: CheckCircle,
  manually_matched: CheckCircle,
  ignored: Minus,
};

export default function BankTransactions({ onNavigate }: BankTransactionsProps) {
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<BankFormat>('auto');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<BankTransaction | null>(null);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: transactionsData, error: transactionsError } = await supabase
        .from('bank_transactions')
        .select(`
          *,
          invoices!bank_transactions_matched_invoice_id_fkey(invoice_number)
        `)
        .eq('user_id', user.id)
        .order('transaction_date', { ascending: false });

      if (transactionsError) throw transactionsError;

      const formatted = (transactionsData || []).map((t: any) => ({
        ...t,
        invoice_number: t.invoices?.invoice_number,
      }));

      setTransactions(formatted);
    } catch (error) {
      console.error('Error loading transactions:', error);
      alert('Chyba při načítání transakcí');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async (file: File) => {
    setUploading(true);

    try {
      const text = await file.text();
      const parsed = parseCSV(text, selectedFormat);

      if (parsed.length === 0) {
        alert('Nepodařilo se načíst žádné transakce z CSV souboru');
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Musíte být přihlášeni');
        return;
      }

      const { data: invoices, error: invoicesError } = await supabase
        .from('invoices')
        .select('id, invoice_number, total, status')
        .eq('user_id', user.id)
        .in('status', ['sent', 'overdue']);

      if (invoicesError) throw invoicesError;

      const transactionsToInsert = parsed.map((transaction: ParsedTransaction) => {
        let matchedInvoice: Invoice | null = null;
        let matchStatus: 'unmatched' | 'auto_matched' = 'unmatched';

        if (transaction.variable_symbol && transaction.amount > 0) {
          const vsMatch = invoices?.find(
            (inv: Invoice) =>
              inv.invoice_number === transaction.variable_symbol &&
              Math.abs(inv.total - transaction.amount) < 100
          );

          if (vsMatch) {
            matchedInvoice = vsMatch;
            matchStatus = 'auto_matched';
          }
        }

        return {
          user_id: user.id,
          transaction_date: transaction.transaction_date,
          amount: transaction.amount,
          currency: transaction.currency,
          counter_account: transaction.counter_account,
          counter_name: transaction.counter_name,
          variable_symbol: transaction.variable_symbol,
          constant_symbol: transaction.constant_symbol,
          specific_symbol: transaction.specific_symbol,
          message: transaction.message,
          matched_invoice_id: matchedInvoice?.id || null,
          match_status: matchStatus,
          raw_data: transaction.raw_data,
        };
      });

      const { data: insertedTransactions, error: insertError } = await supabase
        .from('bank_transactions')
        .insert(transactionsToInsert)
        .select();

      if (insertError) throw insertError;

      for (const transaction of insertedTransactions || []) {
        if (transaction.match_status === 'auto_matched' && transaction.matched_invoice_id) {
          await supabase.from('invoice_payments').insert({
            invoice_id: transaction.matched_invoice_id,
            transaction_id: transaction.id,
            amount: transaction.amount,
            payment_date: transaction.transaction_date,
            payment_method: 'bank_transfer',
          });

          await supabase
            .from('invoices')
            .update({ status: 'paid', payment_date: transaction.transaction_date })
            .eq('id', transaction.matched_invoice_id);
        }
      }

      alert(`Importováno ${parsed.length} transakcí`);
      loadTransactions();
    } catch (error) {
      console.error('Error uploading CSV:', error);
      alert('Chyba při nahrávání CSV souboru');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const files = Array.from(e.dataTransfer.files);
    const csvFile = files.find(file => file.name.endsWith('.csv'));

    if (csvFile) {
      handleFileSelect(csvFile);
    } else {
      alert('Prosím, nahrajte CSV soubor');
    }
  };

  const handleIgnoreTransaction = async (transactionId: string) => {
    try {
      const { error } = await supabase
        .from('bank_transactions')
        .update({ match_status: 'ignored' })
        .eq('id', transactionId);

      if (error) throw error;

      setTransactions(
        transactions.map(t =>
          t.id === transactionId ? { ...t, match_status: 'ignored' } : t
        )
      );
    } catch (error) {
      console.error('Error ignoring transaction:', error);
      alert('Chyba při ignorování transakce');
    }
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!confirm('Opravdu chcete smazat tuto transakci?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('bank_transactions')
        .delete()
        .eq('id', transactionId);

      if (error) throw error;

      setTransactions(transactions.filter(t => t.id !== transactionId));
    } catch (error) {
      console.error('Error deleting transaction:', error);
      alert('Chyba při mazání transakce');
    }
  };

  const handleMatchSuccess = () => {
    setShowMatchModal(false);
    setSelectedTransaction(null);
    loadTransactions();
  };

  const filteredTransactions = transactions.filter(transaction => {
    if (filterStatus !== 'all' && transaction.match_status !== filterStatus) {
      return false;
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        transaction.counter_name.toLowerCase().includes(query) ||
        transaction.variable_symbol.toLowerCase().includes(query) ||
        transaction.message.toLowerCase().includes(query)
      );
    }

    return true;
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám transakce...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Bankovní transakce</h1>
        <p className="text-gray-600 mt-1">Import a párování bankovních transakcí s fakturami</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Import CSV</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Formát banky
          </label>
          <select
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value as BankFormat)}
            className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {getSupportedFormats().map(format => (
              <option key={format.value} value={format.value}>
                {format.label}
              </option>
            ))}
          </select>
        </div>

        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">
            Přetáhněte CSV soubor sem nebo klikněte pro výběr
          </p>
          <p className="text-sm text-gray-500">
            Podporované formáty: Fio, KB, ČSOB, Raiffeisenbank
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
            }}
            className="hidden"
          />
        </div>

        {uploading && (
          <div className="mt-4 text-center text-blue-600">
            Nahrávám a zpracovávám transakce...
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Transakce ({filteredTransactions.length})
            </h2>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filtry
            </button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hledat
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Název, VS, zpráva..."
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stav párování
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">Vše</option>
                  <option value="unmatched">Nespárováno</option>
                  <option value="auto_matched">Auto spárováno</option>
                  <option value="manually_matched">Ručně spárováno</option>
                  <option value="ignored">Ignorováno</option>
                </select>
              </div>

              {(searchQuery || filterStatus !== 'all') && (
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setFilterStatus('all');
                    }}
                    className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
                  >
                    Zrušit filtry
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Žádné transakce
            </h3>
            <p className="text-gray-600">
              {transactions.length === 0
                ? 'Importujte CSV soubor s bankovními transakcemi'
                : 'Žádné transakce neodpovídají zvoleným filtrům'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Datum
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Částka
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Protiúčet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    VS
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Faktura
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    Stav
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    Akce
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTransactions.map((transaction) => {
                  const StatusIcon = statusIcons[transaction.match_status];
                  return (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatDate(transaction.transaction_date)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div
                          className={`text-sm font-semibold ${
                            transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {transaction.amount > 0 ? '+' : ''}
                          {formatCurrency(transaction.amount)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {transaction.counter_name || '-'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {transaction.counter_account}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {transaction.variable_symbol || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {transaction.matched_invoice_id ? (
                          <button
                            onClick={() =>
                              onNavigate({ page: 'detail', id: transaction.matched_invoice_id! })
                            }
                            className="text-sm text-blue-600 hover:text-blue-800 underline"
                          >
                            {transaction.invoice_number}
                          </button>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-full ${
                            statusColors[transaction.match_status]
                          }`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusLabels[transaction.match_status]}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-2">
                          {transaction.match_status === 'unmatched' && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedTransaction(transaction);
                                  setShowMatchModal(true);
                                }}
                                className="text-sm text-blue-600 hover:text-blue-800"
                              >
                                Spárovat
                              </button>
                              <button
                                onClick={() => handleIgnoreTransaction(transaction.id)}
                                className="text-sm text-gray-600 hover:text-gray-800"
                              >
                                Ignorovat
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleDeleteTransaction(transaction.id)}
                            className="text-sm text-red-600 hover:text-red-800"
                          >
                            Smazat
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showMatchModal && selectedTransaction && (
        <ManualMatchModal
          transaction={selectedTransaction}
          onClose={() => {
            setShowMatchModal(false);
            setSelectedTransaction(null);
          }}
          onSuccess={handleMatchSuccess}
        />
      )}
    </div>
  );
}
