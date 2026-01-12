/*
  # Přidání podpory pro dobropisy (credit notes)

  1. Změny v tabulce invoices
    - `original_invoice_id` (uuid, nullable) - Reference na původní fakturu (pro dobropisy)
    - `credit_note_reason` (text, nullable) - Důvod vystavení dobropisu
    - `is_credit_note` (boolean) - Označení, zda je dokument dobropis
  
  2. Indexy
    - Index na original_invoice_id pro rychlé vyhledávání dobropisů k faktuře
  
  3. Constraints
    - Foreign key constraint na original_invoice_id
  
  4. Poznámky
    - Dobropisy budou mít záporné částky (subtotal, vat_*, total)
    - Číslo dobropisu bude začínat prefixem "D-"
    - DocumentType hodnota bude "Dobropis"
*/

-- Přidat sloupce pro dobropisy
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'original_invoice_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN original_invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'credit_note_reason'
  ) THEN
    ALTER TABLE invoices ADD COLUMN credit_note_reason text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'is_credit_note'
  ) THEN
    ALTER TABLE invoices ADD COLUMN is_credit_note boolean DEFAULT false NOT NULL;
  END IF;
END $$;

-- Vytvořit index pro rychlé vyhledávání dobropisů k faktuře
CREATE INDEX IF NOT EXISTS idx_invoices_original_invoice_id ON invoices(original_invoice_id);

-- Přidat komentáře pro dokumentaci
COMMENT ON COLUMN invoices.original_invoice_id IS 'Reference na původní fakturu (pro dobropisy)';
COMMENT ON COLUMN invoices.credit_note_reason IS 'Důvod vystavení dobropisu';
COMMENT ON COLUMN invoices.is_credit_note IS 'Označení, zda je dokument dobropis';
