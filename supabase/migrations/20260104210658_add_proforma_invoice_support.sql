/*
  # Přidání podpory pro zálohové faktury

  1. Změny v tabulce invoices
    - `proforma_id` (uuid, nullable) - Reference na zálohovou fakturu (pro finální faktury)
  
  2. Indexy
    - Index na proforma_id pro rychlé vyhledávání finálních faktur k záloze
  
  3. Constraints
    - Foreign key constraint na proforma_id
  
  4. Poznámky
    - Zálohové faktury mají document_type = 'Zálohová faktura'
    - Číslo zálohové faktury začíná prefixem "ZF-"
    - Finální faktury mají proforma_id vyplněné a obsahují položku s odpočtem zálohy
*/

-- Přidat sloupec pro referenci na zálohovou fakturu
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'proforma_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN proforma_id uuid REFERENCES invoices(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Vytvořit index pro rychlé vyhledávání finálních faktur k záloze
CREATE INDEX IF NOT EXISTS idx_invoices_proforma_id ON invoices(proforma_id);

-- Přidat komentáře pro dokumentaci
COMMENT ON COLUMN invoices.proforma_id IS 'Reference na zálohovou fakturu (pro finální faktury s odpočtem zálohy)';
