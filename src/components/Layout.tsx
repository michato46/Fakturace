import { ReactNode, useState } from 'react';
import { LayoutDashboard, FileText, Plus, Menu, X, Receipt, Settings, Palette, TrendingUp, Calculator, Calendar, Users, CreditCard, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface LayoutProps {
  children: ReactNode;
  currentPage: string;
  onNavigate: (route: { page: string; id?: string }) => void;
}

export default function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    window.location.hash = '/';
  };

  const navigation = [
    { name: 'Dashboard', page: 'dashboard', icon: LayoutDashboard },
    { name: 'Faktury', page: 'list', icon: FileText },
    { name: 'Klienti', page: 'clients', icon: Users },
    { name: 'Příjmové pokladní doklady', page: 'receipt-list', icon: Receipt },
    { name: 'Bankovní transakce', page: 'transactions', icon: CreditCard },
    { name: 'Cash Flow', page: 'cashflow', icon: TrendingUp },
    { name: 'Přiznání DPH', page: 'vat', icon: Calculator },
    { name: 'Roční report', page: 'annual', icon: Calendar },
    { name: 'Nová faktura', page: 'new', icon: Plus },
    { name: 'Šablony', page: 'templates', icon: Palette },
    { name: 'Nastavení', page: 'settings', icon: Settings },
  ];

  const handleNavigate = (page: string) => {
    onNavigate({ page });
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <Receipt className="w-8 h-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">Fakturace</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-md"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-gray-200 bg-white">
            <nav className="p-4 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.page ||
                  (item.page === 'clients' && currentPage === 'clientForm');
                return (
                  <button
                    key={item.name}
                    onClick={() => handleNavigate(item.page)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.name}
                  </button>
                );
              })}
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Odhlásit se
              </button>
            </nav>
          </div>
        )}
      </div>

      <div className="hidden lg:flex">
        <div className="fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200">
          <div className="flex flex-col h-full">
            <div className="flex items-center gap-2 px-6 py-6 border-b border-gray-200">
              <Receipt className="w-8 h-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">Fakturace</span>
            </div>

            <nav className="flex-1 p-4 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.page ||
                  (item.page === 'clients' && currentPage === 'clientForm');
                return (
                  <button
                    key={item.name}
                    onClick={() => handleNavigate(item.page)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.name}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-gray-200">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors mb-3"
              >
                <LogOut className="w-5 h-5" />
                Odhlásit se
              </button>
              <div className="text-xs text-gray-500">
                Česká fakturační aplikace
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 lg:pl-64">
          <main className="p-6">
            {children}
          </main>
        </div>
      </div>

      <div className="lg:hidden pt-16">
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
