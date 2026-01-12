/*
  # Add Invoice Numbering Settings

  1. New Tables
    - `numbering_settings`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users, unique)
      - `prefix` (text) - Invoice number prefix (e.g., "FV", "FAK")
      - `year_format` (text) - Year format: "YYYY" or "YY"
      - `separator` (text) - Separator character: "-", "/", or ""
      - `next_number` (integer) - Next invoice number to use
      - `reset_yearly` (boolean) - Whether to reset counter each year
      - `last_reset_year` (integer) - Year of last counter reset
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `numbering_settings` table
    - Add policy for authenticated users to read their own settings
    - Add policy for authenticated users to insert their own settings
    - Add policy for authenticated users to update their own settings
*/

CREATE TABLE IF NOT EXISTS numbering_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  prefix text DEFAULT '' NOT NULL,
  year_format text DEFAULT 'YYYY' NOT NULL CHECK (year_format IN ('YYYY', 'YY')),
  separator text DEFAULT '-' NOT NULL,
  next_number integer DEFAULT 1 NOT NULL CHECK (next_number > 0),
  reset_yearly boolean DEFAULT true NOT NULL,
  last_reset_year integer DEFAULT EXTRACT(YEAR FROM CURRENT_DATE) NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE numbering_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own numbering settings"
  ON numbering_settings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own numbering settings"
  ON numbering_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own numbering settings"
  ON numbering_settings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add trigger to update updated_at timestamp
CREATE TRIGGER update_numbering_settings_updated_at
  BEFORE UPDATE ON numbering_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();