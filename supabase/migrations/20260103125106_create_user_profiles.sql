/*
  # Create user_profiles table

  1. New Tables
    - `user_profiles`
      - `id` (uuid, primary key, references auth.users)
      - `company_name` (varchar) - Název firmy
      - `ico` (varchar) - IČO (8 číslic)
      - `dic` (varchar) - DIČ (volitelné)
      - `address` (text) - Adresa firmy
      - `bank_account` (varchar) - Číslo účtu (formát 123456789/0100)
      - `iban` (varchar) - IBAN
      - `email` (varchar) - Kontaktní e-mail
      - `phone` (varchar) - Telefonní číslo
      - `created_at` (timestamptz) - Datum vytvoření
      - `updated_at` (timestamptz) - Datum poslední aktualizace

  2. Security
    - Enable RLS on `user_profiles` table
    - Add policy for authenticated users to read their own profile
    - Add policy for authenticated users to insert their own profile
    - Add policy for authenticated users to update their own profile

  3. Important Notes
    - Profile is tied to authenticated user via auth.users
    - Each user can have only one profile
    - IBAN is calculated from Czech bank account number
*/

CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name varchar(255),
  ico varchar(20),
  dic varchar(20),
  address text,
  bank_account varchar(30),
  iban varchar(34),
  email varchar(255),
  phone varchar(20),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);