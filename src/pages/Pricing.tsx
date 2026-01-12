import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface PricingProps {
  onSuccess: () => void;
}

export default function Pricing({ onSuccess }: PricingProps) {
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async (priceId: string) => {
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        alert('Musíte být přihlášeni');
        setLoading(false);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        alert('Musíte být přihlášeni');
        setLoading(false);
        return;
      }

      console.log('Odesílám požadavek na Stripe checkout s price_id:', priceId);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            price_id: priceId,
            success_url: `${window.location.origin}/#/dashboard?payment=success`,
            cancel_url: `${window.location.origin}/#/pricing?payment=canceled`,
            mode: 'subscription',
          }),
        }
      );

      console.log('Odpověď ze serveru:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('HTTP Error:', response.status, errorText);

        let errorMessage = 'Chyba při komunikaci se serverem';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }

        alert(`Chyba: ${errorMessage}`);
        setLoading(false);
        return;
      }

      const data = await response.json();
      console.log('Data z odpovědi:', data);

      if (data.error) {
        console.error('Chyba z API:', data.error);
        alert(`Chyba: ${data.error}`);
        setLoading(false);
        return;
      }

      if (data.url) {
        console.log('Otevírám Stripe checkout v novém okně:', data.url);
        window.open(data.url, '_blank');
        setLoading(false);
      } else {
        console.error('Odpověď neobsahuje URL pro přesměrování');
        alert('Chyba: Server nevrátil URL pro platbu');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error creating checkout session:', error);
      alert(`Chyba při vytváření platby: ${error instanceof Error ? error.message : 'Neznámá chyba'}`);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Vyberte si váš plán
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Začněte vytvářet profesionální faktury během několika minut
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-gray-200 hover:border-blue-300 transition-all">
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Starter</h3>
              <div className="flex items-baseline mb-4">
                <span className="text-5xl font-bold text-gray-900">99</span>
                <span className="text-2xl text-gray-600 ml-2">Kč</span>
                <span className="text-gray-500 ml-2">/měsíc</span>
              </div>
              <p className="text-gray-600">Ideální pro začínající podnikatele</p>
            </div>

            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Až 50 faktur měsíčně</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">3 šablony faktur</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Export do PDF</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">QR platby</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Evidence klientů</span>
              </li>
            </ul>

            <button
              onClick={() => handleSubscribe('price_1SmD8UFdzE3OLKrDvxC7QTkK')}
              disabled={loading}
              className="w-full py-3 px-6 bg-gray-900 text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Zpracovávám...
                </>
              ) : (
                'Začít'
              )}
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-2xl p-8 border-4 border-blue-500 relative transform scale-105">
            <div className="absolute -top-5 left-1/2 transform -translate-x-1/2">
              <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                Nejoblíbenější
              </span>
            </div>

            <div className="mb-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Professional</h3>
              <div className="flex items-baseline mb-4">
                <span className="text-5xl font-bold text-blue-600">199</span>
                <span className="text-2xl text-gray-600 ml-2">Kč</span>
                <span className="text-gray-500 ml-2">/měsíc</span>
              </div>
              <p className="text-gray-600">Pro rostoucí firmy</p>
            </div>

            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700 font-medium">Neomezené faktury</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Všechny šablony faktur</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Export PDF, CSV, Excel</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">QR platby</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Dodací listy</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Příjmové pokladní doklady</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Zálohové faktury</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Dobropisy</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Import bankovních transakcí</span>
              </li>
            </ul>

            <button
              onClick={() => handleSubscribe('price_1So1E6FdzE3OLKrD692KG0Ja')}
              disabled={loading}
              className="w-full py-3 px-6 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Zpracovávám...
                </>
              ) : (
                'Začít'
              )}
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-gray-200 hover:border-blue-300 transition-all">
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Enterprise</h3>
              <div className="flex items-baseline mb-4">
                <span className="text-5xl font-bold text-gray-900">299</span>
                <span className="text-2xl text-gray-600 ml-2">Kč</span>
                <span className="text-gray-500 ml-2">/měsíc</span>
              </div>
              <p className="text-gray-600">Pro velké společnosti</p>
            </div>

            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700 font-medium">Vše z Professional</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Prioritní podpora</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">API přístup</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Vlastní šablony faktur</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Automatické zálohy</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Více uživatelů</span>
              </li>
              <li className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">Školení a onboarding</span>
              </li>
            </ul>

            <button
              onClick={() => handleSubscribe('price_1So1FPFdzE3OLKrDTphnyRzh')}
              disabled={loading}
              className="w-full py-3 px-6 bg-gray-900 text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Zpracovávám...
                </>
              ) : (
                'Začít'
              )}
            </button>
          </div>
        </div>

        <div className="mt-16 text-center">
          <p className="text-gray-600 mb-4">
            Všechny plány zahrnují 14denní zkušební období zdarma
          </p>
          <p className="text-sm text-gray-500">
            Můžete kdykoli zrušit. Bez skrytých poplatků.
          </p>
        </div>
      </div>
    </div>
  );
}
