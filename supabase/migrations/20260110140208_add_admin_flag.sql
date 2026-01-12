/*
  # Add admin flag to user_profiles

  1. Changes
    - Add `is_admin` boolean column to `user_profiles` table
    - Default value is false
    - Admin users can bypass subscription checks

  2. Security
    - Only users can update their is_admin flag is prohibited by RLS
    - Admin flag should be set manually via database admin panel
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN is_admin boolean DEFAULT false NOT NULL;
  END IF;
END $$;
