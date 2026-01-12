/*
  # Add invoice template selection to user profiles

  1. Changes
    - Add `invoice_template` column to `user_profiles` table
      - Type: varchar(20)
      - Default value: 'classic'
      - Allowed values: 'classic', 'professional', 'modern'
  
  2. Notes
    - This allows users to select their preferred invoice PDF template
    - Default template is 'classic' for existing and new users
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'invoice_template'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN invoice_template VARCHAR(20) DEFAULT 'classic';
  END IF;
END $$;