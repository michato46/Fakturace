import { useState, useEffect, createContext, useContext } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SubscriptionProvider, useSubscription } from './contexts/SubscriptionContext';
import { supabase } from './lib/supabase';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Pricing from './pages/Pricing';
import Dashboard from './pages/Dashboard';
import InvoiceList from './pages/InvoiceList';
import InvoiceNew from './pages/InvoiceNew';
import InvoiceDetail from './pages/InvoiceDetail';
import InvoiceEdit from './pages/InvoiceEdit';
import Settings from './pages/Settings';
import TemplateSelection from './pages/TemplateSelection';
import CashFlow from './pages/CashFlow';
import VATReport from './pages/VATReport';
import AnnualReport from './pages/AnnualReport';
import ReceiptList from './pages/ReceiptList';
import ReceiptNew from './pages/ReceiptNew';
import ReceiptDetail from './pages/ReceiptDetail';
import DeliveryNoteNew from './pages/DeliveryNoteNew';
import DeliveryNoteDetail from './pages/DeliveryNoteDetail';
import CreditNoteNew from './pages/CreditNoteNew';
import FinalInvoiceNew from './pages/FinalInvoiceNew';
import ClientList from './pages/ClientList';
import ClientForm from './pages/ClientForm';
import BankTransactions from './pages/BankTransactions';
import PublicPayment from './pages/PublicPayment';
import { CheckCircle, X, AlertTriangle } from 'lucide-react';

type Route =
  | { page: 'landing' }
  | { page: 'signin' }
  | { page: 'signup' }
  | { page: 'pricing' }
  | { page: 'pay'; id: string }
  | { page: 'dashboard' }
  | { page: 'list' }
  | { page: 'cashflow' }
  | { page: 'vat' }
  | { page: 'annual' }
  | { page: 'new'; clientId?: string }
  | { page: 'detail'; id: string }
  | { page: 'edit'; id: string }
  | { page: 'receipt-list' }
  | { page: 'receipt-new'; id?: string }
  | { page: 'receipt-detail'; id: string }
  | { page: 'delivery-new'; id: string }
  | { page: 'delivery-detail'; id: string }
  | { page: 'credit-note-new'; id: string }
  | { page: 'final-invoice-new'; id: string }
  | { page: 'clients' }
  | { page: 'clientForm'; clientId?: string }
  | { page: 'transactions' }
  | { page: 'settings' }
  | { page: 'templates' };

interface ToastContextType {
  showToast: (message: string, type?: 'success' | 'error') => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

function AppContent() {
  const { user, loading } = useAuth();
  const { hasActiveSubscription, loading: subscriptionLoading } = useSubscription();
  const [route, setRoute] = useState<Route | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setInitError('Aplikace není správně nakonfigurována. Zkontrolujte nastavení.');
      return;
    }
  }, []);

  useEffect(() => {
    if (loading) return;

    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);

      if (hash === '' || hash === '/') {
        if (user) {
          if (subscriptionLoading) {
            setRoute({ page: 'dashboard' });
          } else if (hasActiveSubscription) {
            setRoute({ page: 'dashboard' });
          } else {
            setRoute({ page: 'pricing' });
            window.location.hash = '/pricing';
          }
        } else {
          setRoute({ page: 'landing' });
        }
      } else if (hash === '/signin') {
        if (user) {
          if (subscriptionLoading || hasActiveSubscription) {
            setRoute({ page: 'dashboard' });
            window.location.hash = '/dashboard';
          } else {
            setRoute({ page: 'pricing' });
            window.location.hash = '/pricing';
          }
        } else {
          setRoute({ page: 'signin' });
        }
      } else if (hash === '/signup') {
        if (user) {
          if (subscriptionLoading || hasActiveSubscription) {
            setRoute({ page: 'dashboard' });
            window.location.hash = '/dashboard';
          } else {
            setRoute({ page: 'pricing' });
            window.location.hash = '/pricing';
          }
        } else {
          setRoute({ page: 'signup' });
        }
      } else if (hash === '/pricing') {
        setRoute({ page: 'pricing' });
      } else if (hash === '/dashboard') {
        if (user) {
          setRoute({ page: 'dashboard' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/invoices') {
        if (user) {
          setRoute({ page: 'list' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/invoices/new') {
        if (user) {
          setRoute({ page: 'new' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/cashflow' || hash === '/reports/cashflow') {
        if (user) {
          setRoute({ page: 'cashflow' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/reports/vat') {
        if (user) {
          setRoute({ page: 'vat' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/reports/annual') {
        if (user) {
          setRoute({ page: 'annual' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/receipts') {
        if (user) {
          setRoute({ page: 'receipt-list' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/receipts/new') {
        if (user) {
          setRoute({ page: 'receipt-new' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/clients') {
        if (user) {
          setRoute({ page: 'clients' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/clients/new') {
        if (user) {
          setRoute({ page: 'clientForm' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/finance/transactions') {
        if (user) {
          setRoute({ page: 'transactions' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/settings') {
        if (user) {
          setRoute({ page: 'settings' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash === '/templates') {
        if (user) {
          setRoute({ page: 'templates' });
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash.startsWith('/pay/')) {
        const parts = hash.split('/');
        const id = parts[2];
        if (id) {
          setRoute({ page: 'pay', id });
        }
      } else if (hash.startsWith('/clients/')) {
        if (user) {
          const parts = hash.split('/');
          const id = parts[2];
          const action = parts[3];
          if (id && action === 'edit') {
            setRoute({ page: 'clientForm', clientId: id });
          }
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash.startsWith('/receipts/')) {
        if (user) {
          const parts = hash.split('/');
          const id = parts[2];
          if (id && id !== 'new') {
            setRoute({ page: 'receipt-detail', id });
          }
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash.startsWith('/delivery/')) {
        if (user) {
          const parts = hash.split('/');
          const id = parts[2];
          if (id) {
            setRoute({ page: 'delivery-detail', id });
          }
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      } else if (hash.startsWith('/invoices/')) {
        if (user) {
          const parts = hash.split('/');
          const id = parts[2];
          const action = parts[3];
          if (id && action === 'edit') {
            setRoute({ page: 'edit', id });
          } else if (id && action === 'receipt') {
            setRoute({ page: 'receipt-new', id });
          } else if (id && action === 'delivery') {
            setRoute({ page: 'delivery-new', id });
          } else if (id && action === 'credit-note') {
            setRoute({ page: 'credit-note-new', id });
          } else if (id && action === 'final-invoice') {
            setRoute({ page: 'final-invoice-new', id });
          } else if (id) {
            setRoute({ page: 'detail', id });
          }
        } else {
          setRoute({ page: 'landing' });
          window.location.hash = '/';
        }
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user, loading, hasActiveSubscription, subscriptionLoading]);

  const navigate = (newRoute: Route) => {
    setRoute(newRoute);
    if (newRoute.page === 'landing') {
      window.location.hash = '/';
    } else if (newRoute.page === 'signin') {
      window.location.hash = '/signin';
    } else if (newRoute.page === 'signup') {
      window.location.hash = '/signup';
    } else if (newRoute.page === 'pricing') {
      window.location.hash = '/pricing';
    } else if (newRoute.page === 'dashboard') {
      window.location.hash = '/dashboard';
    } else if (newRoute.page === 'list') {
      window.location.hash = '/invoices';
    } else if (newRoute.page === 'cashflow') {
      window.location.hash = '/cashflow';
    } else if (newRoute.page === 'vat') {
      window.location.hash = '/reports/vat';
    } else if (newRoute.page === 'annual') {
      window.location.hash = '/reports/annual';
    } else if (newRoute.page === 'receipt-list') {
      window.location.hash = '/receipts';
    } else if (newRoute.page === 'receipt-new') {
      if (newRoute.id) {
        window.location.hash = `/invoices/${newRoute.id}/receipt`;
      } else {
        window.location.hash = '/receipts/new';
      }
    } else if (newRoute.page === 'receipt-detail') {
      window.location.hash = `/receipts/${newRoute.id}`;
    } else if (newRoute.page === 'delivery-new') {
      window.location.hash = `/invoices/${newRoute.id}/delivery`;
    } else if (newRoute.page === 'delivery-detail') {
      window.location.hash = `/delivery/${newRoute.id}`;
    } else if (newRoute.page === 'credit-note-new') {
      window.location.hash = `/invoices/${newRoute.id}/credit-note`;
    } else if (newRoute.page === 'final-invoice-new') {
      window.location.hash = `/invoices/${newRoute.id}/final-invoice`;
    } else if (newRoute.page === 'new') {
      window.location.hash = '/invoices/new';
    } else if (newRoute.page === 'clients') {
      window.location.hash = '/clients';
    } else if (newRoute.page === 'clientForm') {
      if (newRoute.clientId) {
        window.location.hash = `/clients/${newRoute.clientId}/edit`;
      } else {
        window.location.hash = '/clients/new';
      }
    } else if (newRoute.page === 'transactions') {
      window.location.hash = '/finance/transactions';
    } else if (newRoute.page === 'settings') {
      window.location.hash = '/settings';
    } else if (newRoute.page === 'templates') {
      window.location.hash = '/templates';
    } else if (newRoute.page === 'detail') {
      window.location.hash = `/invoices/${newRoute.id}`;
    } else if (newRoute.page === 'edit') {
      window.location.hash = `/invoices/${newRoute.id}/edit`;
    }
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="flex justify-center mb-4">
            <AlertTriangle className="w-16 h-16 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Chyba konfigurace</h1>
          <p className="text-gray-600 mb-6">{initError}</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Zkusit znovu
          </button>
        </div>
      </div>
    );
  }

  if (loading || !route) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Načítání...</p>
        </div>
      </div>
    );
  }

  if (route.page === 'pay') {
    return (
      <ToastContext.Provider value={{ showToast }}>
        <PublicPayment invoiceId={route.id} />
        {toast && (
          <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5">
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg ${
                toast.type === 'success'
                  ? 'bg-green-600 text-white'
                  : 'bg-red-600 text-white'
              }`}
            >
              {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
              <span className="font-medium">{toast.message}</span>
              <button
                onClick={() => setToast(null)}
                className="ml-2 hover:bg-white/20 rounded p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </ToastContext.Provider>
    );
  }

  if (!user && (route.page === 'landing' || route.page === 'signin' || route.page === 'signup')) {
    return (
      <ToastContext.Provider value={{ showToast }}>
        {route.page === 'landing' && <Landing onNavigate={navigate} />}
        {route.page === 'signin' && <SignIn onNavigate={navigate} />}
        {route.page === 'signup' && <SignUp onNavigate={navigate} />}
        {toast && (
          <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5">
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg ${
                toast.type === 'success'
                  ? 'bg-green-600 text-white'
                  : 'bg-red-600 text-white'
              }`}
            >
              {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
              <span className="font-medium">{toast.message}</span>
              <button
                onClick={() => setToast(null)}
                className="ml-2 hover:bg-white/20 rounded p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </ToastContext.Provider>
    );
  }

  if (!user) {
    return null;
  }

  if (user && !hasActiveSubscription && route.page === 'pricing') {
    return (
      <ToastContext.Provider value={{ showToast }}>
        <Pricing onSuccess={() => {
          showToast('Platba úspěšná!');
          navigate({ page: 'dashboard' });
        }} />
        {toast && (
          <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5">
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg ${
                toast.type === 'success'
                  ? 'bg-green-600 text-white'
                  : 'bg-red-600 text-white'
              }`}
            >
              {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
              <span className="font-medium">{toast.message}</span>
              <button
                onClick={() => setToast(null)}
                className="ml-2 hover:bg-white/20 rounded p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </ToastContext.Provider>
    );
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      <Layout currentPage={route.page} onNavigate={navigate}>
        {route.page === 'dashboard' && <Dashboard onNavigate={navigate} />}
        {route.page === 'list' && <InvoiceList onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'cashflow' && <CashFlow onNavigate={navigate} />}
        {route.page === 'vat' && <VATReport onNavigate={navigate} />}
        {route.page === 'annual' && <AnnualReport onNavigate={navigate} />}
        {route.page === 'receipt-list' && <ReceiptList onNavigate={navigate} />}
        {route.page === 'receipt-new' && <ReceiptNew onNavigate={navigate} onSuccess={showToast} invoiceId={route.id} />}
        {route.page === 'receipt-detail' && <ReceiptDetail receiptId={route.id} onNavigate={navigate} />}
        {route.page === 'delivery-new' && <DeliveryNoteNew invoiceId={route.id} onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'delivery-detail' && <DeliveryNoteDetail deliveryNoteId={route.id} onNavigate={navigate} />}
        {route.page === 'credit-note-new' && <CreditNoteNew originalInvoiceId={route.id} onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'final-invoice-new' && <FinalInvoiceNew proformaInvoiceId={route.id} onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'clients' && <ClientList onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'clientForm' && <ClientForm onNavigate={navigate} onSuccess={showToast} clientId={route.clientId} />}
        {route.page === 'transactions' && <BankTransactions onNavigate={navigate} />}
        {route.page === 'new' && <InvoiceNew onNavigate={navigate} onSuccess={showToast} clientId={route.clientId} />}
        {route.page === 'detail' && <InvoiceDetail invoiceId={route.id} onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'edit' && <InvoiceEdit invoiceId={route.id} onNavigate={navigate} onSuccess={showToast} />}
        {route.page === 'settings' && <Settings onSuccess={showToast} />}
        {route.page === 'templates' && <TemplateSelection onSuccess={showToast} />}
      </Layout>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg ${
              toast.type === 'success'
                ? 'bg-green-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
            <span className="font-medium">{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="ml-2 hover:bg-white/20 rounded p-1 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

function App() {
  return (
    <AuthProvider>
      <SubscriptionProvider>
        <AppContent />
      </SubscriptionProvider>
    </AuthProvider>
  );
}

export default App;
