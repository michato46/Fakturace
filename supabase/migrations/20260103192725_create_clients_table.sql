/*
  # Vytvoření tabulky klientů
  
  ## Přehled změn
  
  Vytvoření nové tabulky `clients` pro správu odběratelů/klientů v systému fakturace.
  
  ## 1. Nová tabulka clients
  
  ### Pole:
    - `id` (uuid, primary key) - jedinečný identifikátor
    - `user_id` (uuid, foreign key) - odkaz na vlastníka (vytvořil)
    - `name` (text, required) - název firmy nebo jméno osoby
    - `ico` (text, required) - IČO (8 číslic)
    - `dic` (text, optional) - DIČ (formát CZ + 8-10 číslic)
    - `street` (text, required) - ulice a číslo popisné
    - `city` (text, required) - město
    - `zip` (text, required) - PSČ (5 číslic)
    - `email` (text, optional) - kontaktní email
    - `phone` (text, optional) - telefon
    - `note` (text, optional) - interní poznámka
    - `created_at` (timestamptz) - datum vytvoření
    - `updated_at` (timestamptz) - datum poslední aktualizace
    
  ## 2. Indexy
  
    - Index na `user_id` pro rychlé vyhledávání klientů podle uživatele
    - Index na `ico` pro rychlé vyhledávání podle IČO
    - Unique constraint na kombinaci `user_id` a `ico` (každý uživatel může mít klienta s daným IČO jen jednou)
    
  ## 3. RLS (Row Level Security)
  
    - Zapnuto RLS
    - Uživatelé mohou vidět pouze své vlastní klienty
    - Uživatelé mohou vytvářet, upravovat a mazat pouze své vlastní klienty
    
  ## 4. Trigger
  
    - Automatická aktualizace `updated_at` při změně záznamu
*/

-- Vytvoření tabulky clients
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  ico text NOT NULL,
  dic text,
  street text NOT NULL,
  city text NOT NULL,
  zip text NOT NULL,
  email text,
  phone text,
  note text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT clients_user_ico_unique UNIQUE (user_id, ico)
);

-- Vytvoření indexů
CREATE INDEX IF NOT EXISTS clients_user_id_idx ON clients(user_id);
CREATE INDEX IF NOT EXISTS clients_ico_idx ON clients(ico);

-- Zapnutí RLS
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- RLS políčka pro SELECT
CREATE POLICY "Users can view own clients"
  ON clients FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS políčka pro INSERT
CREATE POLICY "Users can create own clients"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS políčka pro UPDATE
CREATE POLICY "Users can update own clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS políčka pro DELETE
CREATE POLICY "Users can delete own clients"
  ON clients FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Trigger pro automatickou aktualizaci updated_at
CREATE OR REPLACE FUNCTION update_clients_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_clients_updated_at();