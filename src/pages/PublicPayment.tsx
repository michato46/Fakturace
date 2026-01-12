import { useState, useEffect } from 'react';
import { CheckCircle, CreditCard, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Invoice, InvoiceItem, UserProfile } from '../types/database';
import { formatCurrency, formatDate } from '../utils/formatters';

interface PublicPaymentProps {
  invoiceId: string;
}

export default function PublicPayment({ invoiceId }: PublicPaymentProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCanceled, setShowCanceled] = useState(false);

  useEffect(() => {
    loadInvoiceData();
    checkPaymentStatus();
  }, [invoiceId]);

  const checkPaymentStatus = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('success') === 'true') {
      setShowSuccess(true);
      launchConfetti();
    } else if (params.get('canceled') === 'true') {
      setShowCanceled(true);
    }
  };

  const launchConfetti = () => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    const frame = () => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return;
      }

      const particleCount = 3;
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'confetti-particle';
        particle.style.cssText = `
          position: fixed;
          width: 10px;
          height: 10px;
          background: ${colors[Math.floor(Math.random() * colors.length)]};
          left: ${Math.random() * 100}vw;
          top: -10px;
          border-radius: ${Math.random() > 0.5 ? '50%' : '0'};
          animation: confetti-fall ${2 + Math.random() * 3}s linear forwards;
          z-index: 9999;
        `;
        document.body.appendChild(particle);

        setTimeout(() => {
          particle.remove();
        }, 5000);
      }

      requestAnimationFrame(frame);
    };

    const style = document.createElement('style');
    style.textContent = `
      @keyframes confetti-fall {
        to {
          transform: translateY(100vh) rotate(${Math.random() * 360}deg);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);

    frame();
  };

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

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId);

      if (itemsError) throw itemsError;
      setItems(itemsData || []);

      if (invoiceData.user_id) {
        const { data: profileData, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', invoiceData.user_id)
          .maybeSingle();

        if (!profileError && profileData) {
          setUserProfile(profileData);
        }
      }
    } catch (error) {
      console.error('Error loading invoice:', error);
      alert('Chyba při načítání faktury');
    } finally {
      setLoading(false);
    }
  };

  const handlePayWithCard = async () => {
    if (!invoice) return;

    setPaymentProcessing(true);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Načítám fakturu...</div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Faktura nenalezena</h1>
          <p className="text-gray-600">Tato faktura neexistuje nebo byla smazána.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {showSuccess && (
          <div className="mb-6 p-6 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-green-600" />
              <div>
                <h2 className="text-xl font-bold text-green-900">Platba byla úspěšná!</h2>
                <p className="text-green-700">Děkujeme za vaši platbu. Potvrzení bylo odesláno na váš email.</p>
              </div>
            </div>
          </div>
        )}

        {showCanceled && (
          <div className="mb-6 p-6 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center gap-3">
              <XCircle className="w-8 h-8 text-orange-600" />
              <div>
                <h2 className="text-xl font-bold text-orange-900">Platba byla zrušena</h2>
                <p className="text-orange-700">Platbu můžete dokončit kdykoli pomocí tlačítka níže.</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8">
            <h1 className="text-3xl font-bold mb-2">
              Faktura {invoice.invoice_number}
            </h1>
            {invoice.status === 'paid' ? (
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 rounded-full">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">Zaplaceno</span>
              </div>
            ) : (
              <div className="text-blue-100">K úhradě: <span className="text-2xl font-bold text-white">{formatCurrency(invoice.total)}</span></div>
            )}
          </div>

          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Dodavatel</h3>
                {userProfile && (
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-900">{userProfile.company_name || 'N/A'}</div>
                    {userProfile.ico && <div className="text-sm text-gray-600">IČO: {userProfile.ico}</div>}
                    {userProfile.dic && <div className="text-sm text-gray-600">DIČ: {userProfile.dic}</div>}
                    {userProfile.address && <div className="text-sm text-gray-600">{userProfile.address}</div>}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Odběratel</h3>
                <div className="space-y-1">
                  <div className="font-semibold text-gray-900">{invoice.client_name}</div>
                  {invoice.client_ico && <div className="text-sm text-gray-600">IČO: {invoice.client_ico}</div>}
                  {invoice.client_dic && <div className="text-sm text-gray-600">DIČ: {invoice.client_dic}</div>}
                  {invoice.client_address && <div className="text-sm text-gray-600">{invoice.client_address}</div>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 p-6 bg-gray-50 rounded-lg">
              <div>
                <div className="text-sm text-gray-500 mb-1">Datum vystavení</div>
                <div className="font-semibold text-gray-900">{formatDate(invoice.issue_date)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500 mb-1">Datum splatnosti</div>
                <div className="font-semibold text-gray-900">{formatDate(invoice.due_date)}</div>
              </div>
              {invoice.variable_symbol && (
                <div>
                  <div className="text-sm text-gray-500 mb-1">Variabilní symbol</div>
                  <div className="font-semibold text-gray-900">{invoice.variable_symbol}</div>
                </div>
              )}
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Položky faktury</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b-2 border-gray-200">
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
                        <td className="py-3 text-right text-gray-900">{formatCurrency(item.unit_price)}</td>
                        <td className="py-3 text-center text-gray-600">{item.vat_rate}%</td>
                        <td className="py-3 text-right font-medium text-gray-900">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t-2 border-gray-200 pt-6">
              <div className="max-w-md ml-auto space-y-2">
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
                <div className="flex justify-between text-2xl font-bold text-gray-900 pt-4 border-t">
                  <span>Celkem k úhradě:</span>
                  <span>{formatCurrency(invoice.total)}</span>
                </div>
              </div>
            </div>

            {invoice.status !== 'paid' && (
              <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Online platba kartou</h3>
                  <p className="text-gray-600 mb-6">Zaplaťte tuto fakturu bezpečně pomocí platební karty</p>
                  <button
                    onClick={handlePayWithCard}
                    disabled={paymentProcessing}
                    className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                  >
                    <CreditCard className="w-6 h-6" />
                    {paymentProcessing ? 'Zpracovávám...' : `Zaplatit ${formatCurrency(invoice.total)}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
