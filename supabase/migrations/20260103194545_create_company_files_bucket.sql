/*
  # Vytvoření Storage bucketu pro firemní soubory
  
  ## Přehled změn
  
  Vytvoření nového storage bucketu pro ukládání log a podpisů firem.
  
  ## 1. Nový bucket
  
    - Název: `company-files`
    - Veřejný přístup pro čtení (aby se loga zobrazovala v PDF)
    - Omezení na obrázky (jpg, jpeg, png)
    - Max velikost souboru: 500KB
  
  ## 2. RLS políčka
  
    - Každý může číst (veřejné loga)
    - Pouze vlastník může nahrávat/mazat své soubory
    - Struktura cest: `{user_id}/logo.{ext}` a `{user_id}/signature.{ext}`
  
  ## 3. Bezpečnost
  
    - Ověření autentizace při nahrávání
    - Kontrola vlastnictví podle user_id v cestě
*/

-- Vytvoření bucketu pro firemní soubory
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'company-files',
  'company-files',
  true,
  524288,
  ARRAY['image/jpeg', 'image/jpg', 'image/png']::text[]
)
ON CONFLICT (id) DO NOTHING;

-- RLS políčko pro veřejné čtení
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Public read access for company files'
  ) THEN
    CREATE POLICY "Public read access for company files"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'company-files');
  END IF;
END $$;

-- RLS políčko pro nahrávání vlastních souborů
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can upload own company files'
  ) THEN
    CREATE POLICY "Users can upload own company files"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'company-files' AND
        (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;

-- RLS políčko pro aktualizaci vlastních souborů
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can update own company files'
  ) THEN
    CREATE POLICY "Users can update own company files"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'company-files' AND
        (storage.foldername(name))[1] = auth.uid()::text
      )
      WITH CHECK (
        bucket_id = 'company-files' AND
        (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;

-- RLS políčko pro mazání vlastních souborů
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can delete own company files'
  ) THEN
    CREATE POLICY "Users can delete own company files"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'company-files' AND
        (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;
