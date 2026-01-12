import { FileText, TrendingUp, CheckCircle, Clock, Shield, Zap, Receipt, CreditCard, BarChart, Users } from 'lucide-react';

interface LandingProps {
  onNavigate: (route: { page: string }) => void;
}

export default function Landing({ onNavigate }: LandingProps) {
  const features = [
    {
      icon: FileText,
      title: 'Profesionální faktury za minutu',
      description: 'Vytvářejte faktury odpovídající českému zákonu včetně EET a DPH. Připravené šablony šetří váš čas.',
    },
    {
      icon: CreditCard,
      title: 'Automatické párování plateb',
      description: 'Import bankovních výpisů a automatické propojení transakcí s fakturami. Konec ručního párování.',
    },
    {
      icon: TrendingUp,
      title: 'Přehled o financích v reálném čase',
      description: 'Cash flow analýza, DPH přiznání a roční reporty na jedno kliknutí. Vždy víte, kde stojíte.',
    },
    {
      icon: Users,
      title: 'Evidence klientů a produktů',
      description: 'Uchovávejte databázi zákazníků a opakujte faktury jedním kliknutím. Data z ARESu automaticky.',
    },
    {
      icon: Clock,
      title: 'Ušetřete hodiny práce měsíčně',
      description: 'Automatizace rutinních úkonů, rychlé vytváření dokumentů. Věnujte se svému podnikání, ne papírování.',
    },
    {
      icon: Shield,
      title: 'Bezpečné a v souladu se zákonem',
      description: 'Všechny faktury podle českých zákonů. Data zálohovaná a zabezpečená. GDPR compliant.',
    },
  ];

  const benefits = [
    'Neomezený počet faktur a klientů',
    'Příjmové pokladní doklady a dodací listy',
    'QR kódy pro rychlé platby',
    'Export do PDF a Excel',
    'Automatické číslování dokumentů',
    'Podpora pro OSVČ i s.r.o.',
    'Mobilní verze - fakturujte odkudkoliv',
    'Bez reklam a skrytých poplatků',
  ];

  const testimonials = [
    {
      name: 'Martin Novák',
      role: 'OSVČ, IT Konzultant',
      text: 'Konečně fakturační systém, který je jednoduchý a zároveň výkonný. Ušetřím minimálně 5 hodin měsíčně.',
    },
    {
      name: 'Jana Svobodová',
      role: 'Majitelka e-shopu',
      text: 'Automatické párování plateb je game changer. Už nemusím ručně procházet výpisy z banky.',
    },
    {
      name: 'Petr Dvořák',
      role: 's.r.o., Designové studio',
      text: 'Profesionální faktury, přehledné reporty pro účetní. Přesně to, co malá firma potřebuje.',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Receipt className="w-8 h-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">Fakturace</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => onNavigate({ page: 'signin' })}
                className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-colors"
              >
                Přihlásit se
              </button>
              <button
                onClick={() => onNavigate({ page: 'signup' })}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm"
              >
                Začít zdarma
              </button>
            </div>
          </div>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
            Fakturujte chytřeji,<br />vydělávejte více
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Moderní fakturační systém pro české podnikatele. Vytvářejte faktury, párujte platby automaticky a mějte přehled o financích – vše na jednom místě.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={() => onNavigate({ page: 'signup' })}
              className="px-8 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold text-lg transition-colors shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Vyzkoušet zdarma
            </button>
            <button
              onClick={() => onNavigate({ page: 'signin' })}
              className="px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-lg hover:border-gray-400 font-semibold text-lg transition-colors"
            >
              Již mám účet
            </button>
          </div>
          <p className="text-sm text-gray-500 mt-4">
            Bez kreditní karty • Aktivace okamžitě • Zrušitelné kdykoliv
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 mb-20">
          <div className="aspect-video bg-gradient-to-br from-blue-50 to-gray-100 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <BarChart className="w-24 h-24 text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">Preview aplikace</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-20 border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Vše, co potřebujete pro fakturaci
            </h2>
            <p className="text-xl text-gray-600">
              Komplexní řešení pro správu faktur a financí vašeho podnikání
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Proč si podnikatelé vybírají naši platformu
            </h2>
            <p className="text-xl text-gray-600">
              Staňte se součástí komunity spokojených uživatelů
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-16">
            <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl p-8 border border-blue-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">
                Co získáte
              </h3>
              <ul className="space-y-4">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700 text-lg">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-white rounded-2xl p-8 border border-green-100">
              <div className="text-center mb-6">
                <div className="inline-block bg-green-100 rounded-full px-4 py-2 mb-4">
                  <span className="text-green-800 font-semibold">Speciální nabídka</span>
                </div>
                <h3 className="text-4xl font-bold text-gray-900 mb-2">
                  Zdarma
                </h3>
                <p className="text-gray-600 text-lg">
                  Pro všechny funkce a neomezené použití
                </p>
              </div>
              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Neomezené faktury</span>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Všechny funkce</span>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Automatizace</span>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-gray-600">Podpora</span>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
              </div>
              <button
                onClick={() => onNavigate({ page: 'signup' })}
                className="w-full px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-lg transition-colors shadow-lg"
              >
                Začít teď zdarma
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial) => (
              <div key={testimonial.name} className="bg-white rounded-xl p-6 shadow-md border border-gray-200">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 20 20">
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  ))}
                </div>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  "{testimonial.text}"
                </p>
                <div>
                  <p className="font-semibold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-blue-600 py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Připraveni zjednodušit si fakturaci?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Přidejte se k tisícům podnikatelů, kteří už ušetřili stovky hodin administrativy
          </p>
          <button
            onClick={() => onNavigate({ page: 'signup' })}
            className="px-8 py-4 bg-white text-blue-600 rounded-lg hover:bg-gray-50 font-semibold text-lg transition-colors shadow-xl"
          >
            Začít fakturovat zdarma
          </button>
          <p className="text-blue-100 mt-4">
            Aktivace za 30 sekund • Žádná kreditní karta
          </p>
        </div>
      </section>

      <section className="bg-gray-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <Receipt className="w-6 h-6 text-blue-400" />
              <span className="text-lg font-bold text-white">Fakturace</span>
            </div>
            <div className="flex gap-8 text-gray-400 text-sm">
              <a href="#" className="hover:text-white transition-colors">Dokumentace</a>
              <a href="#" className="hover:text-white transition-colors">Podpora</a>
              <a href="#" className="hover:text-white transition-colors">GDPR</a>
              <a href="#" className="hover:text-white transition-colors">Obchodní podmínky</a>
            </div>
          </div>
          <div className="text-center mt-8 text-gray-500 text-sm">
            © 2024 Fakturace. Vytvořeno pro české podnikatele.
          </div>
        </div>
      </section>
    </div>
  );
}
