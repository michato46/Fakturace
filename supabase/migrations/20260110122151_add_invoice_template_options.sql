/*
  # Add Invoice Template Selection

  1. Changes
    - Add `invoice_template` column to `user_profiles` table
    - Support for 9 different template styles: classic, professional, modern, minimal, elegant, corporate, creative, bold, simple
    - Default template is 'classic'

  2. Security
    - No changes to RLS policies needed
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'invoice_template'
  ) THEN
    ALTER TABLE user_profiles 
    ADD COLUMN invoice_template VARCHAR(30) DEFAULT 'classic';
    
    -- Add check constraint to ensure only valid template names
    ALTER TABLE user_profiles
    ADD CONSTRAINT invoice_template_check 
    CHECK (invoice_template IN ('classic', 'professional', 'modern', 'minimal', 'elegant', 'corporate', 'creative', 'bold', 'simple'));
  END IF;
END $$;