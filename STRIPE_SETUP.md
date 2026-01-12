# Stripe Payment Integration Setup Guide

This guide will help you configure Stripe payments for your invoicing application.

## Overview

The app now requires users to have an active subscription to access the invoice features. After signing up, users are redirected to a pricing page where they can choose from three subscription plans:

- **Starter**: 99 Kč/month
- **Professional**: 199 Kč/month (recommended)
- **Enterprise**: 299 Kč/month

## Prerequisites

1. A Stripe account ([Sign up here](https://dashboard.stripe.com/register))
2. Access to your Stripe Dashboard
3. Supabase project with deployed edge functions (already configured)

---

## Step 1: Get Your Stripe API Keys

1. Log in to your [Stripe Dashboard](https://dashboard.stripe.com/)
2. Click on **Developers** in the left menu
3. Click on **API keys**
4. You'll see two keys:
   - **Publishable key** (starts with `pk_test_` or `pk_live_`)
   - **Secret key** (starts with `sk_test_` or `sk_live_`)
5. Keep these handy for Step 4

---

## Step 2: Create Stripe Products

You need to create three subscription products in Stripe. You can do this via the Dashboard or CLI.

### Option A: Via Stripe Dashboard (Recommended)

1. In your Stripe Dashboard, go to **Products**
2. Click **+ Add product**

#### Product 1: Starter Plan

- **Name**: Starter Plan
- **Description**: Ideální pro začínající podnikatele
- **Pricing model**: Standard pricing
- **Price**: 99
- **Billing period**: Monthly
- **Currency**: CZK
- Click **Add product**
- Copy the **Price ID** (starts with `price_`)

#### Product 2: Professional Plan

- **Name**: Professional Plan
- **Description**: Pro rostoucí firmy
- **Pricing model**: Standard pricing
- **Price**: 199
- **Billing period**: Monthly
- **Currency**: CZK
- Click **Add product**
- Copy the **Price ID**

#### Product 3: Enterprise Plan

- **Name**: Enterprise Plan
- **Description**: Pro velké společnosti
- **Pricing model**: Standard pricing
- **Price**: 299
- **Billing period**: Monthly
- **Currency**: CZK
- Click **Add product**
- Copy the **Price ID**

### Option B: Via Stripe CLI

```bash
# Install Stripe CLI if you haven't: https://stripe.com/docs/stripe-cli

# Login to Stripe
stripe login

# Create products and prices
stripe products create --name="Starter Plan" --description="Ideální pro začínající podnikatele"
stripe prices create --product=prod_XXX --unit-amount=9900 --currency=czk --recurring[interval]=month

stripe products create --name="Professional Plan" --description="Pro rostoucí firmy"
stripe prices create --product=prod_YYY --unit-amount=19900 --currency=czk --recurring[interval]=month

stripe products create --name="Enterprise Plan" --description="Pro velké společnosti"
stripe prices create --product=prod_ZZZ --unit-amount=29900 --currency=czk --recurring[interval]=month
```

---

## Step 3: Update Price IDs in Code

Open `src/pages/Pricing.tsx` and replace the placeholder price IDs with your actual Stripe Price IDs:

Find these three lines (around lines 112, 184, and 242):

```typescript
// Line ~112 - Starter Plan
onClick={() => handleSubscribe('price_1234567890_STARTER')}

// Line ~184 - Professional Plan
onClick={() => handleSubscribe('price_1234567890_PROFESSIONAL')}

// Line ~242 - Enterprise Plan
onClick={() => handleSubscribe('price_1234567890_ENTERPRISE')}
```

Replace them with your actual Price IDs:

```typescript
onClick={() => handleSubscribe('price_YOUR_STARTER_PRICE_ID')}
onClick={() => handleSubscribe('price_YOUR_PROFESSIONAL_PRICE_ID')}
onClick={() => handleSubscribe('price_YOUR_ENTERPRISE_PRICE_ID')}
```

---

## Step 4: Configure Stripe Webhook

1. In your Stripe Dashboard, go to **Developers** → **Webhooks**
2. Click **+ Add endpoint**
3. Enter your webhook URL:
   ```
   https://YOUR_SUPABASE_PROJECT_ID.supabase.co/functions/v1/stripe-webhook
   ```
   (Replace `YOUR_SUPABASE_PROJECT_ID` with your actual project ID from Supabase)

4. Click **Select events** and add these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`

5. Click **Add endpoint**
6. Click on your newly created endpoint
7. Click **Reveal** next to **Signing secret**
8. Copy the signing secret (starts with `whsec_`)

---

## Step 5: Set Supabase Secrets

You need to configure two secrets in Supabase:

### Via Supabase Dashboard:

1. Go to your Supabase project
2. Navigate to **Project Settings** → **Edge Functions**
3. Scroll to **Secrets**
4. Add these two secrets:
   - `STRIPE_SECRET_KEY`: Your Stripe Secret Key (from Step 1)
   - `STRIPE_WEBHOOK_SECRET`: Your Webhook Signing Secret (from Step 4)

### Via Supabase CLI:

```bash
# Install Supabase CLI if you haven't
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_ID

# Set the secrets
supabase secrets set STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET
```

---

## Step 6: Test the Integration

### Testing in Test Mode

Use Stripe's test mode with these test card numbers:

**Successful Payment:**
- Card number: `4242 4242 4242 4242`
- Expiry: Any future date (e.g., 12/34)
- CVC: Any 3 digits (e.g., 123)
- ZIP: Any 5 digits (e.g., 12345)

**Declined Payment:**
- Card number: `4000 0000 0000 0002`

**Requires Authentication:**
- Card number: `4000 0025 0000 3155`

### Testing Flow:

1. Sign up for a new account
2. You should be automatically redirected to `/pricing`
3. Select a plan (e.g., Professional)
4. Complete the Stripe checkout with a test card
5. You'll be redirected back to the app
6. Verify you now have access to the dashboard

### Verify Webhook:

1. In Stripe Dashboard, go to **Developers** → **Webhooks**
2. Click on your endpoint
3. Check the **Recent events** section
4. You should see successful webhook deliveries

### Verify Database:

Check your Supabase database to ensure the subscription was created:

```sql
-- Check if customer was created
SELECT * FROM stripe_customers;

-- Check if subscription was created
SELECT * FROM stripe_subscriptions;
```

---

## Step 7: Go Live

When you're ready for production:

1. **Switch to Live Mode** in Stripe Dashboard (toggle in top right)
2. **Create new products and prices** in Live Mode (repeat Step 2)
3. **Update price IDs** in `src/pages/Pricing.tsx` with Live Mode Price IDs
4. **Create a new webhook endpoint** for Live Mode (repeat Step 4)
5. **Update Supabase secrets** with Live Mode keys:
   ```bash
   supabase secrets set STRIPE_SECRET_KEY=sk_live_YOUR_LIVE_SECRET_KEY
   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_YOUR_LIVE_WEBHOOK_SECRET
   ```
6. **Test thoroughly** with real cards (use small amounts)
7. **Deploy your app**

---

## How It Works

### User Flow:

1. **New User Signs Up** → Automatically redirected to Pricing page
2. **Selects a Plan** → Redirected to Stripe Checkout
3. **Completes Payment** → Webhook updates database
4. **Subscription Created** → User gets access to dashboard
5. **Access Granted** → Can now create invoices

### Subscription Statuses:

Users with these statuses have access:
- `active` - Subscription is paid and active
- `trialing` - In trial period (14-day free trial)

Users with these statuses are blocked:
- `not_started` - No subscription yet
- `incomplete` - Payment not completed
- `past_due` - Payment failed
- `canceled` - Subscription canceled
- `unpaid` - No payment received

### Database Tables:

- `stripe_customers`: Links Supabase users to Stripe customers
- `stripe_subscriptions`: Stores subscription data
- `stripe_orders`: Stores one-time payment data (not used for subscriptions)

---

## Troubleshooting

### Problem: Webhook not receiving events

**Solution:**
- Verify webhook URL is correct
- Check webhook secret is set in Supabase
- Check Supabase Edge Function logs
- Test webhook with Stripe CLI: `stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook`

### Problem: User stuck on pricing page after payment

**Solution:**
- Check Stripe Dashboard → Payments to verify payment succeeded
- Check `stripe_subscriptions` table for subscription status
- Check browser console for JavaScript errors
- Manually update subscription status to `active` for testing:
  ```sql
  UPDATE stripe_subscriptions
  SET status = 'active'
  WHERE customer_id = 'cus_XXX';
  ```

### Problem: "Customer not found" error

**Solution:**
- Ensure `stripe_customers` table exists
- Check RLS policies allow inserts
- Check Edge Function logs for errors

### Problem: Checkout session creation fails

**Solution:**
- Verify Stripe Secret Key is set correctly
- Check price IDs are correct and match your Stripe products
- Check network tab for API errors
- Verify user is authenticated (session exists)

---

## Security Best Practices

1. **Never commit Stripe keys** to version control
2. **Use environment variables** for all secrets
3. **Validate webhook signatures** (already implemented)
4. **Use HTTPS** for all endpoints (Supabase does this automatically)
5. **Regularly rotate API keys**
6. **Monitor Stripe Dashboard** for suspicious activity
7. **Enable Stripe Radar** for fraud detection
8. **Use Strong Customer Authentication (SCA)** in Europe

---

## Additional Features

### Add Trial Period:

In your Stripe product settings, you can add a trial period:
1. Go to product → Click on the price
2. Add trial period (e.g., 14 days)
3. Users will have access during trial

### Add Coupons/Promo Codes:

```typescript
// In stripe-checkout edge function
const session = await stripe.checkout.sessions.create({
  // ... existing config
  allow_promotion_codes: true, // Enable promo codes
});
```

### Cancel Subscription:

Create a new page for users to manage subscriptions:

```typescript
const { data } = await supabase
  .from('stripe_subscriptions')
  .select('subscription_id')
  .eq('user_id', user.id)
  .single();

// Create customer portal session
const portalSession = await stripe.billingPortal.sessions.create({
  customer: customerId,
  return_url: window.location.origin,
});

// Redirect to portal
window.location.href = portalSession.url;
```

---

## Support Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Subscriptions Guide](https://stripe.com/docs/billing/subscriptions/overview)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Stripe Test Cards](https://stripe.com/docs/testing)

---

## Questions?

If you run into issues:
1. Check the browser console for errors
2. Check Stripe Dashboard → Developers → Logs
3. Check Supabase Dashboard → Edge Functions → Logs
4. Consult the Stripe documentation
5. Test with Stripe CLI locally

---

**Remember:** Always test thoroughly in test mode before going live!
