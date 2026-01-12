/*
  # Czech Invoicing System

  1. New Tables
    - `invoices`
      - `id` (uuid, primary key)
      - `user_id` (uuid, nullable for now - for future auth)
      - `invoice_number` (varchar 20, unique) - Format: RRRRMMDD-XXX
      - `client_name` (varchar 255) - Client company name
      - `client_ico` (varchar 20) - Czech company ID number
      - `client_dic` (varchar 20) - Czech VAT ID
      - `client_address` (text) - Client address
      - `client_email` (varchar 255) - Client email
      - `issue_date` (date) - Date when invoice was issued
      - `due_date` (date) - Payment due date
      - `payment_method` (varchar 50) - Payment method (default: bank_transfer)
      - `variable_symbol` (varchar 20) - Czech payment variable symbol
      - `subtotal` (integer) - Amount in haléře (cents)
      - `vat_12` (integer) - VAT 12% amount in haléře
      - `vat_21` (integer) - VAT 21% amount in haléře
      - `total` (integer) - Total amount in haléře
      - `status` (varchar 20) - draft/sent/paid/overdue
      - `created_at` (timestamptz)
    
    - `invoice_items`
      - `id` (uuid, primary key)
      - `invoice_id` (uuid, foreign key to invoices)
      - `name` (varchar 255) - Item description
      - `quantity` (decimal) - Quantity
      - `unit` (varchar 20) - Unit: ks/hod/m²/kg
      - `unit_price` (integer) - Price per unit in haléře
      - `vat_rate` (integer) - VAT rate: 0/12/21
      - `total` (integer) - Total price in haléře

  2. Security
    - Enable RLS on both tables
    - Public access policies (authentication can be added later)
*/

-- Create invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  invoice_number varchar(20) UNIQUE NOT NULL,
  client_name varchar(255) NOT NULL,
  client_ico varchar(20),
  client_dic varchar(20),
  client_address text,
  client_email varchar(255),
  issue_date date DEFAULT CURRENT_DATE NOT NULL,
  due_date date NOT NULL,
  payment_method varchar(50) DEFAULT 'bank_transfer' NOT NULL,
  variable_symbol varchar(20),
  subtotal integer DEFAULT 0 NOT NULL,
  vat_12 integer DEFAULT 0 NOT NULL,
  vat_21 integer DEFAULT 0 NOT NULL,
  total integer DEFAULT 0 NOT NULL,
  status varchar(20) DEFAULT 'draft' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT valid_status CHECK (status IN ('draft', 'sent', 'paid', 'overdue'))
);

-- Create invoice_items table
CREATE TABLE IF NOT EXISTS invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  name varchar(255) NOT NULL,
  quantity decimal(10, 2) NOT NULL,
  unit varchar(20) DEFAULT 'ks' NOT NULL,
  unit_price integer NOT NULL,
  vat_rate integer NOT NULL,
  total integer NOT NULL,
  CONSTRAINT valid_vat_rate CHECK (vat_rate IN (0, 12, 21)),
  CONSTRAINT valid_unit CHECK (unit IN ('ks', 'hod', 'm²', 'kg'))
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at DESC);

-- Enable Row Level Security
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;

-- Public access policies (for now - can be restricted later with auth)
CREATE POLICY "Allow public read access to invoices"
  ON invoices FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to invoices"
  ON invoices FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to invoices"
  ON invoices FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to invoices"
  ON invoices FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to invoice_items"
  ON invoice_items FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to invoice_items"
  ON invoice_items FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to invoice_items"
  ON invoice_items FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to invoice_items"
  ON invoice_items FOR DELETE
  TO public
  USING (true);