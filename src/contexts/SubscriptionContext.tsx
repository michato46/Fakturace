import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface SubscriptionContextType {
  hasActiveSubscription: boolean;
  subscriptionStatus: string | null;
  loading: boolean;
  checkSubscription: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType>({
  hasActiveSubscription: false,
  subscriptionStatus: null,
  loading: true,
  checkSubscription: async () => {},
});

export const useSubscription = () => useContext(SubscriptionContext);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const checkSubscription = async () => {
    if (!user) {
      setHasActiveSubscription(false);
      setSubscriptionStatus(null);
      setLoading(false);
      return;
    }

    if (!supabase?.from) {
      console.error('Supabase not properly initialized');
      setHasActiveSubscription(true);
      setSubscriptionStatus('trial');
      setLoading(false);
      return;
    }

    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('is_admin')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
      }

      if (profile?.is_admin) {
        setHasActiveSubscription(true);
        setSubscriptionStatus('admin');
        setLoading(false);
        return;
      }

      const { data: customer, error: customerError } = await supabase
        .from('stripe_customers')
        .select('customer_id')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .maybeSingle();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
      }

      if (!customer) {
        setHasActiveSubscription(true);
        setSubscriptionStatus('trial');
        setLoading(false);
        return;
      }

      const { data: subscription, error: subscriptionError } = await supabase
        .from('stripe_subscriptions')
        .select('status')
        .eq('customer_id', customer.customer_id)
        .is('deleted_at', null)
        .maybeSingle();

      if (subscriptionError) {
        console.error('Error fetching subscription:', subscriptionError);
      }

      if (!subscription) {
        setHasActiveSubscription(true);
        setSubscriptionStatus('trial');
        setLoading(false);
        return;
      }

      const activeStatuses = ['active', 'trialing'];
      setHasActiveSubscription(activeStatuses.includes(subscription.status));
      setSubscriptionStatus(subscription.status);
    } catch (error) {
      console.error('Error checking subscription:', error);
      setHasActiveSubscription(true);
      setSubscriptionStatus('trial');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSubscription();
  }, [user]);

  return (
    <SubscriptionContext.Provider
      value={{
        hasActiveSubscription,
        subscriptionStatus,
        loading,
        checkSubscription,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}
