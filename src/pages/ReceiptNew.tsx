import { useState, useEffect } from 'react';
import { Receipt as ReceiptIcon, Save, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateForInput } from '../utils/formatters';
import { amountToWords, generateReceiptNumber } from '../utils/amount-to-words';
import type { UserProfile, Invoice } from '../types/database';
import IcoInputWithAres from '../components/IcoInputWithAres';
import type { AresData } from '../components/IcoInputWithAres';

interface ReceiptNewProps {
  onNavigate: (route: { page: string; id?: string }) => void;
  onSuccess: (message: string) => void;
  invoiceId?: string;
}

export default function ReceiptNew({ onNavigate, onSuccess, invoiceId }: ReceiptNewProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [receiptNumber, setReceiptNumber] = useState(generateReceiptNumber());
  const [issueDate, setIssueDate] = useState(formatDateForInput(new Date()));
  const [payerName, setPayerName] = useState('');
  const [payerIco, setPayerIco] = useState('');
  const [payerAddress, setPayerAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [issuedBy, setIssuedBy] = useState('');

  useEffect(() => {
    loadData();
  }, [invoiceId]);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      setProfile(profileData);

      if (profileData?.company_name) {
        setIssuedBy(profileData.company_name);
      }

      if (invoiceId) {
        const { data: invoiceData, error: invoiceError } = await supabase
          .from('invoices')
          .select('*')
          .eq('id', invoiceId)
          .maybeSingle();

        if (invoiceError) throw invoiceError;

        if (invoiceData) {
          setInvoice(invoiceData);
          setPayerName(invoiceData.client_name);
          setPayerAddress(invoiceData.client_address || '');
          setAmount((invoiceData.total / 100).toFixed(2));
          setPurpose(`Úhrada faktury č. ${invoiceData.invoice_number}`);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile) {
      alert('Profil nebyl načten. Zkuste to znovu.');
      return;
    }

    const amountInCents = Math.round(parseFloat(amount) * 100);

    if (isNaN(amountInCents) || amountInCents <= 0) {
      alert('Zadejte platnou částku.');
      return;
    }

    setSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: receiptData, error: receiptError } = await supabase
        .from('receipts')
        .insert({
          user_id: user.id,
          invoice_id: invoiceId || null,
          receipt_number: receiptNumber,
          issue_date: issueDate,
          payer_name: payerName,
          payer_address: payerAddress || null,
          amount: amountInCents,
          amount_words: amountToWords(amountInCents),
          purpose: purpose,
          issued_by: issuedBy || null,
        })
        .select()
        .single();

      if (receiptError) throw receiptError;

      if (invoiceId && invoice) {
        const { error: updateError } = await supabase
          .from('invoices')
          .update({ status: 'paid' })
          .eq('id', invoiceId);

        if (updateError) throw updateError;
      }

      onSuccess('Příjmový pokladní doklad byl vytvořen.');
      onNavigate({ page: 'receipt-detail', id: receiptData.id });
    } catch (error) {
      console.error('Error creating receipt:', error);
      alert('Chyba při vytváření příjmového pokladního dokladu: ' + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handlePayerAresData = (data: AresData) => {
    setPayerName(data.name);
    setPayerIco(data.ico);
    const addressParts = [data.street, [data.zip, data.city].filter(Boolean).join(' ')].filter(Boolean).join('\n');
    setPayerAddress(addressParts);
    onSuccess('Údaje plátce načteny z ARES');
  };

  const calculateAmountWords = () => {
    const amountInCents = Math.round(parseFloat(amount || '0') * 100);
    if (!isNaN(amountInCents) && amountInCents > 0) {
      return amountToWords(amountInCents);
    }
    return '';
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <button
          onClick={() => onNavigate({ page: invoiceId ? 'detail' : 'receipt-list', id: invoiceId })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Zpět
        </button>

        <div className="flex items-center gap-3">
          <ReceiptIcon className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Nový příjmový pokladní doklad</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Číslo dokladu *
            </label>
            <input
              type="text"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Datum přijetí *
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Přijato od (jméno/firma) *
            </label>
            <input
              type="text"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <IcoInputWithAres
            value={payerIco}
            onChange={setPayerIco}
            onAresData={handlePayerAresData}
            label="IČO plátce"
            placeholder="12345678"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Adresa plátce
          </label>
          <textarea
            value={payerAddress}
            onChange={(e) => setPayerAddress(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Částka (Kč) *
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              const value = e.target.value.replace(',', '.');
              if (value === '' || /^\d*\.?\d*$/.test(value)) {
                setAmount(value);
              }
            }}
            placeholder="např. 1500 nebo 1500.50"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
          {amount && (
            <div className="mt-2 text-sm text-gray-600">
              Slovy: <span className="font-medium">{calculateAmountWords()}</span>
            </div>
          )}
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Účel platby *
          </label>
          <textarea
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Přijal
          </label>
          <input
            type="text"
            value={issuedBy}
            onChange={(e) => setIssuedBy(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: invoiceId ? 'detail' : 'receipt-list', id: invoiceId })}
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
            {saving ? 'Ukládám...' : 'Vytvořit doklad'}
          </button>
        </div>
      </form>
    </div>
  );
}
