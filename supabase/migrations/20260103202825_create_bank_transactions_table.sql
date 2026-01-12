/*
  # Create Bank Transactions and Invoice Payments Tables

  This migration creates the infrastructure for bank transaction matching:

  1. New Tables
    - `bank_transactions`
      - `id` (uuid, primary key) - Unique transaction ID
      - `user_id` (uuid, foreign key) - References auth.users
      - `transaction_date` (date) - Date of the transaction
      - `amount` (bigint) - Amount in smallest currency unit (haléře)
      - `currency` (text) - Currency code (CZK, EUR, etc.)
      - `counter_account` (text) - Counter party account number
      - `counter_name` (text) - Counter party name
      - `variable_symbol` (text) - Variable symbol
      - `constant_symbol` (text) - Constant symbol
      - `specific_symbol` (text) - Specific symbol
      - `message` (text) - Transaction message/note
      - `matched_invoice_id` (uuid, nullable) - References matched invoice
      - `match_status` (text) - Match status: unmatched, auto_matched, manually_matched, ignored
      - `imported_at` (timestamptz) - When transaction was imported
      - `raw_data` (jsonb) - Original CSV row data
      - `created_at` (timestamptz) - Record creation timestamp

    - `invoice_payments`
      - `id` (uuid, primary key) - Unique payment ID
      - `invoice_id` (uuid, foreign key) - References invoices
      - `transaction_id` (uuid, nullable) - References bank_transactions
      - `amount` (bigint) - Payment amount in smallest currency unit
      - `payment_date` (date) - Date of payment
      - `payment_method` (text) - Payment method
      - `note` (text) - Payment note
      - `created_at` (timestamptz) - Record creation timestamp

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to access their own data
    - Users can only see transactions and payments linked to their invoices

  3. Indexes
    - Index on user_id for fast lookups
    - Index on variable_symbol for matching
    - Index on transaction_date for filtering
    - Index on match_status for filtering
*/

-- Create bank_transactions table
CREATE TABLE IF NOT EXISTS bank_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  transaction_date date NOT NULL,
  amount bigint NOT NULL,
  currency text DEFAULT 'CZK' NOT NULL,
  counter_account text,
  counter_name text,
  variable_symbol text,
  constant_symbol text,
  specific_symbol text,
  message text,
  matched_invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL,
  match_status text DEFAULT 'unmatched' CHECK (match_status IN ('unmatched', 'auto_matched', 'manually_matched', 'ignored')) NOT NULL,
  imported_at timestamptz DEFAULT now() NOT NULL,
  raw_data jsonb,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create invoice_payments table
CREATE TABLE IF NOT EXISTS invoice_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  transaction_id uuid REFERENCES bank_transactions(id) ON DELETE SET NULL,
  amount bigint NOT NULL,
  payment_date date NOT NULL,
  payment_method text DEFAULT 'bank_transfer' NOT NULL,
  note text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bank_transactions_user_id ON bank_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_variable_symbol ON bank_transactions(variable_symbol) WHERE variable_symbol IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bank_transactions_transaction_date ON bank_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_match_status ON bank_transactions(match_status);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_invoice_id ON invoice_payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_transaction_id ON invoice_payments(transaction_id) WHERE transaction_id IS NOT NULL;

-- Enable RLS
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for bank_transactions
CREATE POLICY "Users can view own bank transactions"
  ON bank_transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bank transactions"
  ON bank_transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bank transactions"
  ON bank_transactions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own bank transactions"
  ON bank_transactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for invoice_payments
CREATE POLICY "Users can view payments for own invoices"
  ON invoice_payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_payments.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert payments for own invoices"
  ON invoice_payments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_payments.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update payments for own invoices"
  ON invoice_payments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_payments.invoice_id
      AND invoices.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_payments.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete payments for own invoices"
  ON invoice_payments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_payments.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );