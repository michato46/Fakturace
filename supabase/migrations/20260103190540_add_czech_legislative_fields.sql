/*
  # Rozšíření faktur o povinná pole podle české legislativy
  
  ## Přehled změn
  
  Rozšíření tabulky `invoices` a `user_profiles` o všechna povinná pole podle zákona o DPH č. 235/2004 Sb.
  
  ## 1. Nová pole v tabulce invoices
  
  ### Základní informace
    - `document_type` (text) - typ dokladu: "Daňový doklad", "Faktura", "Zálohová faktura"
    
  ### Dodavatel (načítá se z user_profiles, ale můžeme uložit snapshot)
    - `supplier_name` (text) - název dodavatele (snapshot)
    - `supplier_street` (text) - ulice dodavatele
    - `supplier_city` (text) - město dodavatele
    - `supplier_zip` (text) - PSČ dodavatele
    - `supplier_ico` (text) - IČO dodavatele
    - `supplier_dic` (text) - DIČ dodavatele
    - `supplier_phone` (text) - telefon dodavatele
    - `supplier_email` (text) - email dodavatele
    - `supplier_bank_account` (text) - číslo účtu dodavatele
    
  ### Odběratel (rozšíření stávajících polí)
    - Přejmenování: client_address → rozdělení na client_street, client_city, client_zip
    - `client_phone` (text) - telefon odběratele
    
  ### Platební údaje
    - `constant_symbol` (text) - konstantní symbol
    - `payment_note` (text) - poznámka k platbě
    
  ### Ostatní
    - `note` (text) - poznámka k faktuře
    
  ## 2. Rozšíření user_profiles
  
    - `street` (text) - ulice (rozdělení address)
    - `city` (text) - město
    - `zip` (text) - PSČ
    
  ## Poznámky
  
  - Existující pole `client_address` ponecháme pro zpětnou kompatibilitu
  - Nová pole `client_street`, `client_city`, `client_zip` budou primární
  - Dodavatelská data se při vytvoření faktury zkopírují z user_profiles jako snapshot
*/

-- Přidání nových polí do invoices tabulky
DO $$
BEGIN
  -- Základní informace
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'document_type'
  ) THEN
    ALTER TABLE invoices ADD COLUMN document_type text DEFAULT 'Faktura' NOT NULL;
  END IF;

  -- Dodavatel (snapshot)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_name'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_street'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_street text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_city'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_city text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_zip'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_zip text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_ico'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_ico text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_dic'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_dic text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_phone'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_phone text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_email'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'supplier_bank_account'
  ) THEN
    ALTER TABLE invoices ADD COLUMN supplier_bank_account text;
  END IF;

  -- Odběratel (rozšíření)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'client_street'
  ) THEN
    ALTER TABLE invoices ADD COLUMN client_street text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'client_city'
  ) THEN
    ALTER TABLE invoices ADD COLUMN client_city text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'client_zip'
  ) THEN
    ALTER TABLE invoices ADD COLUMN client_zip text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'client_phone'
  ) THEN
    ALTER TABLE invoices ADD COLUMN client_phone text;
  END IF;

  -- Platební údaje
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'constant_symbol'
  ) THEN
    ALTER TABLE invoices ADD COLUMN constant_symbol text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'payment_note'
  ) THEN
    ALTER TABLE invoices ADD COLUMN payment_note text;
  END IF;

  -- Ostatní
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'note'
  ) THEN
    ALTER TABLE invoices ADD COLUMN note text;
  END IF;
END $$;

-- Přidání nových polí do user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'street'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN street text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'city'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN city text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'zip'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN zip text;
  END IF;
END $$;