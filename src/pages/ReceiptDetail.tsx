import { useState, useEffect } from 'react';
import { Receipt as ReceiptIcon, Download, ArrowLeft, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/formatters';
import { generateReceiptPDF, generateReceiptPDFDataUrl } from '../utils/receipt-pdf';
import type { Receipt, UserProfile, Invoice } from '../types/database';

interface ReceiptDetailProps {
  receiptId: string;
  onNavigate: (route: { page: string; id?: string }) => void;
}

export default function ReceiptDetail({ receiptId, onNavigate }: ReceiptDetailProps) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [receiptId]);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [receiptResult, profileResult] = await Promise.all([
        supabase
          .from('receipts')
          .select('*')
          .eq('id', receiptId)
          .maybeSingle(),
        supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle(),
      ]);

      if (receiptResult.error) throw receiptResult.error;
      if (profileResult.error) throw profileResult.error;

      setReceipt(receiptResult.data);
      setProfile(profileResult.data);

      if (receiptResult.data && profileResult.data) {
        const pdfUrl = await generateReceiptPDFDataUrl(
          {
            receiptNumber: receiptResult.data.receipt_number,
            issueDate: receiptResult.data.issue_date,
            payerName: receiptResult.data.payer_name,
            payerAddress: receiptResult.data.payer_address,
            amount: receiptResult.data.amount,
            amountWords: receiptResult.data.amount_words,
            purpose: receiptResult.data.purpose,
            issuedBy: receiptResult.data.issued_by,
          },
          profileResult.data
        );
        setPdfPreviewUrl(pdfUrl);
      }

      if (receiptResult.data?.invoice_id) {
        const { data: invoiceData, error: invoiceError } = await supabase
          .from('invoices')
          .select('*')
          .eq('id', receiptResult.data.invoice_id)
          .maybeSingle();

        if (invoiceError) throw invoiceError;
        setInvoice(invoiceData);
      }
    } catch (error) {
      console.error('Error loading receipt:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!receipt || !profile) return;

    generateReceiptPDF(
      {
        receiptNumber: receipt.receipt_number,
        issueDate: receipt.issue_date,
        payerName: receipt.payer_name,
        payerAddress: receipt.payer_address,
        amount: receipt.amount,
        amountWords: receipt.amount_words,
        purpose: receipt.purpose,
        issuedBy: receipt.issued_by,
      },
      profile
    );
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

  if (!receipt || !profile) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center text-red-600">Příjmový pokladní doklad nenalezen.</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <button
          onClick={() => onNavigate({ page: 'receipt-list' })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Zpět na seznam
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
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <ReceiptIcon className="w-8 h-8 text-blue-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Příjmový pokladní doklad</h1>
                  <p className="text-gray-600">{receipt.receipt_number}</p>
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

            {invoice && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <span className="font-medium text-blue-900">Propojeno s fakturou</span>
                </div>
                <p className="text-sm text-blue-800">
                  Tento příjmový pokladní doklad je propojen s fakturou č. {invoice.invoice_number}
                </p>
                <button
                  onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-700 underline"
                >
                  Zobrazit fakturu
                </button>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Základní údaje</h2>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="text-sm text-gray-600 mb-1">Číslo dokladu</div>
              <div className="text-lg font-medium text-gray-900">{receipt.receipt_number}</div>
            </div>

            <div>
              <div className="text-sm text-gray-600 mb-1">Datum přijetí</div>
              <div className="text-lg font-medium text-gray-900">{formatDate(receipt.issue_date)}</div>
            </div>
          </div>
        </div>

        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Přijato od</h2>

          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-1">Jméno / Firma</div>
            <div className="text-lg font-medium text-gray-900">{receipt.payer_name}</div>
          </div>

          {receipt.payer_address && (
            <div>
              <div className="text-sm text-gray-600 mb-1">Adresa</div>
              <div className="text-gray-900 whitespace-pre-line">{receipt.payer_address}</div>
            </div>
          )}
        </div>

        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Částka</h2>

          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-1">Částka číslicí</div>
            <div className="text-3xl font-bold text-gray-900">{formatCurrency(receipt.amount)}</div>
          </div>

          <div>
            <div className="text-sm text-gray-600 mb-1">Částka slovy</div>
            <div className="text-gray-900">{receipt.amount_words}</div>
          </div>
        </div>

        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Účel platby</h2>
          <div className="text-gray-900 whitespace-pre-line">{receipt.purpose}</div>
        </div>

        <div className="pb-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Příjemce</h2>

          <div className="space-y-2">
            {profile.company_name && (
              <div className="text-gray-900">{profile.company_name}</div>
            )}
            {profile.ico && (
              <div className="text-gray-600">IČO: {profile.ico}</div>
            )}
            {profile.dic && (
              <div className="text-gray-600">DIČ: {profile.dic}</div>
            )}
            {profile.address && (
              <div className="text-gray-600">{profile.address}</div>
            )}
          </div>

          {receipt.issued_by && (
            <div className="mt-4">
              <div className="text-sm text-gray-600 mb-1">Přijal</div>
              <div className="text-gray-900">{receipt.issued_by}</div>
            </div>
          )}
        </div>

            <div className="text-xs text-gray-500 text-center pt-4 border-t border-gray-200">
              Vytvořeno {formatDate(receipt.created_at)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
