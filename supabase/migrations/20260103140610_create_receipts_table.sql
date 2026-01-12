/*
  # Create receipts table for cash payment receipts

  1. New Tables
    - `receipts`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `invoice_id` (uuid, nullable, foreign key to invoices)
      - `receipt_number` (text, unique) - Format: PD-YYYYMMDD-XXX
      - `issue_date` (date) - Date of receipt
      - `payer_name` (text) - Name of person/company paying
      - `payer_address` (text, nullable) - Address of payer
      - `amount` (integer) - Amount in cents
      - `amount_words` (text) - Amount written in words
      - `purpose` (text) - Purpose of payment
      - `issued_by` (text, nullable) - Name of person who issued receipt
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `receipts` table
    - Add policies for authenticated users to manage their own receipts

  3. Indexes
    - Index on user_id for faster queries
    - Index on invoice_id for lookups
    - Index on receipt_number for uniqueness checks
*/

CREATE TABLE IF NOT EXISTS receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL,
  receipt_number text UNIQUE NOT NULL,
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  payer_name text NOT NULL,
  payer_address text,
  amount integer NOT NULL CHECK (amount > 0),
  amount_words text NOT NULL,
  purpose text NOT NULL,
  issued_by text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own receipts"
  ON receipts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own receipts"
  ON receipts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own receipts"
  ON receipts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own receipts"
  ON receipts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_receipts_user_id ON receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_receipts_invoice_id ON receipts(invoice_id);
CREATE INDEX IF NOT EXISTS idx_receipts_issue_date ON receipts(issue_date);
