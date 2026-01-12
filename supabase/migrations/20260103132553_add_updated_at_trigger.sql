/*
  # Add automatic updated_at trigger

  1. Changes
    - Create function to automatically update updated_at timestamp
    - Add trigger to user_profiles table to call this function on UPDATE

  2. Purpose
    - Ensures updated_at is always current when a profile is modified
    - Removes need to manually set updated_at in application code
*/

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
