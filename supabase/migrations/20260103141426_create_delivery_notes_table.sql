/*
  # Create delivery notes tables

  1. New Tables
    - `delivery_notes`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `invoice_id` (uuid, foreign key to invoices)
      - `delivery_number` (text, unique) - Format: DL-YYYYMMDD-XXX
      - `delivery_date` (date) - Date of delivery
      - `delivery_name` (text) - Name of delivery location/recipient
      - `delivery_address` (text) - Delivery address
      - `delivery_contact` (text) - Contact person
      - `note` (text, nullable) - Additional notes
      - `created_at` (timestamp)
    
    - `delivery_note_items`
      - `id` (uuid, primary key)
      - `delivery_note_id` (uuid, foreign key to delivery_notes)
      - `invoice_item_id` (uuid, foreign key to invoice_items)
      - `name` (text) - Item name
      - `quantity` (numeric) - Ordered quantity
      - `unit` (text) - Unit of measurement
      - `delivered_quantity` (numeric) - Actually delivered quantity
      - `sort_order` (integer) - Display order
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to manage their own delivery notes

  3. Indexes
    - Index on user_id for faster queries
    - Index on invoice_id for lookups
    - Index on delivery_number for uniqueness checks
*/

CREATE TABLE IF NOT EXISTS delivery_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES invoices(id) ON DELETE CASCADE,
  delivery_number text UNIQUE NOT NULL,
  delivery_date date NOT NULL DEFAULT CURRENT_DATE,
  delivery_name text NOT NULL,
  delivery_address text,
  delivery_contact text,
  note text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS delivery_note_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_note_id uuid REFERENCES delivery_notes(id) ON DELETE CASCADE,
  invoice_item_id uuid REFERENCES invoice_items(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity numeric(10,2) NOT NULL CHECK (quantity > 0),
  unit text NOT NULL,
  delivered_quantity numeric(10,2) NOT NULL CHECK (delivered_quantity >= 0),
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE delivery_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_note_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own delivery notes"
  ON delivery_notes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own delivery notes"
  ON delivery_notes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own delivery notes"
  ON delivery_notes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own delivery notes"
  ON delivery_notes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own delivery note items"
  ON delivery_note_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM delivery_notes
      WHERE delivery_notes.id = delivery_note_items.delivery_note_id
      AND delivery_notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create own delivery note items"
  ON delivery_note_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM delivery_notes
      WHERE delivery_notes.id = delivery_note_items.delivery_note_id
      AND delivery_notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own delivery note items"
  ON delivery_note_items FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM delivery_notes
      WHERE delivery_notes.id = delivery_note_items.delivery_note_id
      AND delivery_notes.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM delivery_notes
      WHERE delivery_notes.id = delivery_note_items.delivery_note_id
      AND delivery_notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own delivery note items"
  ON delivery_note_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM delivery_notes
      WHERE delivery_notes.id = delivery_note_items.delivery_note_id
      AND delivery_notes.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_delivery_notes_user_id ON delivery_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_delivery_notes_invoice_id ON delivery_notes(invoice_id);
CREATE INDEX IF NOT EXISTS idx_delivery_notes_delivery_date ON delivery_notes(delivery_date);
CREATE INDEX IF NOT EXISTS idx_delivery_note_items_delivery_note_id ON delivery_note_items(delivery_note_id);
CREATE INDEX IF NOT EXISTS idx_delivery_note_items_invoice_item_id ON delivery_note_items(invoice_item_id);
