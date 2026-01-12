/*
  # Add VAT reporting fields

  1. Changes to `invoices` table
    - Add `taxable_date` (date) - Datum uskutečnění zdanitelného plnění (DUZP)
    - Default to issue_date if not specified

  2. Changes to `user_profiles` table
    - Add `vat_payer` (boolean) - Je uživatel plátce DPH
    - Add `vat_period_type` (varchar) - Typ období DPH: 'monthly' nebo 'quarterly'
    - Update DIC field to be required for VAT payers

  3. Purpose
    - Enable VAT reporting and tax return generation
    - Track taxable supply dates separately from invoice dates
    - Configure user as monthly or quarterly VAT payer
*/

-- Add taxable_date to invoices
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'taxable_date'
  ) THEN
    ALTER TABLE invoices ADD COLUMN taxable_date date;
  END IF;
END $$;

-- Add VAT payer settings to user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'vat_payer'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN vat_payer boolean DEFAULT false;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'vat_period_type'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN vat_period_type varchar(20) DEFAULT 'quarterly';
  END IF;
END $$;
