/*
  # Add Stripe Payment Fields to Invoices

  1. Changes
    - Add `stripe_checkout_session_id` to track Stripe checkout sessions
    - Add `stripe_payment_intent_id` to track Stripe payment intents
    - Add `stripe_payment_url` to store the checkout URL for easy access
    
  2. Security
    - No changes to RLS policies needed - these fields are just additional metadata
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'stripe_checkout_session_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN stripe_checkout_session_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'stripe_payment_intent_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN stripe_payment_intent_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'stripe_payment_url'
  ) THEN
    ALTER TABLE invoices ADD COLUMN stripe_payment_url text;
  END IF;
END $$;