/*
  # Rozšíření tabulky user_profiles o pole pro dodavatele
  
  ## Přehled změn
  
  Přidání chybějících polí do tabulky user_profiles pro kompletní profil dodavatele/firmy.
  
  ## 1. Nová pole v user_profiles
  
  ### Adresní pole (oddělené):
    - `street` (text) - Ulice a číslo popisné
    - `city` (text) - Město
    - `zip` (text) - PSČ
  
  ### Doplňkové firemní údaje:
    - `website` (text) - Webová stránka firmy
    - `swift` (text) - SWIFT/BIC kód banky
    
  ### Soubory pro personalizaci faktur:
    - `logo_url` (text) - URL loga firmy (Supabase Storage)
    - `signature_url` (text) - URL podpisu (Supabase Storage)
  
  ## 2. Poznámky
  
    - Pole `address` zůstává pro zpětnou kompatibilitu
    - Logo a podpis budou uloženy v Supabase Storage
    - Logo se zobrazí v hlavičce PDF faktury
    - Podpis se zobrazí v patičce PDF faktury
*/

-- Přidání pole street
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'street'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN street text;
  END IF;
END $$;

-- Přidání pole city
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'city'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN city text;
  END IF;
END $$;

-- Přidání pole zip
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'zip'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN zip text;
  END IF;
END $$;

-- Přidání pole website
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'website'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN website text;
  END IF;
END $$;

-- Přidání pole swift
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'swift'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN swift text;
  END IF;
END $$;

-- Přidání pole logo_url
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'logo_url'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN logo_url text;
  END IF;
END $$;

-- Přidání pole signature_url
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'signature_url'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN signature_url text;
  END IF;
END $$;
