import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@14.21.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeSecret) {
      throw new Error('STRIPE_SECRET_KEY is not configured');
    }

    const stripe = new Stripe(stripeSecret, {
      apiVersion: '2024-04-10',
      httpClient: Stripe.createFetchHttpClient(),
    });

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { invoice_id, price_id, success_url, cancel_url, mode } = await req.json();

    console.log('Creating checkout session for:', { invoice_id, price_id, mode });

    const origin = req.headers.get('origin') || req.headers.get('referer')?.split('/').slice(0, 3).join('/') || '';

    let sessionConfig: any = {
      payment_method_types: ['card'],
      mode: mode || 'payment',
      success_url: success_url || `${origin}/success`,
      cancel_url: cancel_url || `${origin}/cancel`,
    };

    if (price_id) {
      sessionConfig.line_items = [{ price: price_id, quantity: 1 }];

      if (mode === 'subscription') {
        const authHeader = req.headers.get('Authorization');
        if (authHeader) {
          const token = authHeader.replace('Bearer ', '');
          const { data: { user } } = await supabase.auth.getUser(token);

          if (user) {
            const { data: customer } = await supabase
              .from('stripe_customers')
              .select('customer_id')
              .eq('user_id', user.id)
              .is('deleted_at', null)
              .maybeSingle();

            let customerId = customer?.customer_id;

            if (!customerId) {
              const newCustomer = await stripe.customers.create({
                email: user.email,
                metadata: { userId: user.id },
              });

              await supabase.from('stripe_customers').insert({
                user_id: user.id,
                customer_id: newCustomer.id,
              });

              customerId = newCustomer.id;
              console.log('Created new customer:', customerId);
            }

            sessionConfig.customer = customerId;
          }
        }
      }
    } else if (invoice_id) {
      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .select('*, invoice_items(*)')
        .eq('id', invoice_id)
        .maybeSingle();

      if (invoiceError || !invoice) {
        return new Response(
          JSON.stringify({ error: 'Invoice not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (invoice.status === 'paid') {
        return new Response(
          JSON.stringify({ error: 'Invoice is already paid' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      sessionConfig.line_items = [{
        price_data: {
          currency: 'czk',
          product_data: {
            name: `Faktura ${invoice.invoice_number}`,
            description: `Platba za fakturu ${invoice.invoice_number}`,
          },
          unit_amount: invoice.total,
        },
        quantity: 1,
      }];

      sessionConfig.metadata = {
        invoice_id: invoice.id,
        invoice_number: invoice.invoice_number,
      };

      await supabase
        .from('invoices')
        .update({
          stripe_checkout_session_id: 'pending',
        })
        .eq('id', invoice_id);
    } else {
      return new Response(
        JSON.stringify({ error: 'Either invoice_id or price_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    console.log('Session created:', session.id, session.url);

    if (invoice_id) {
      await supabase
        .from('invoices')
        .update({
          stripe_checkout_session_id: session.id,
          stripe_payment_url: session.url,
        })
        .eq('id', invoice_id);
    }

    return new Response(
      JSON.stringify({ url: session.url, sessionId: session.id }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error('Stripe error:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'Unknown error',
        type: error.type || 'unknown',
        raw: String(error)
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
