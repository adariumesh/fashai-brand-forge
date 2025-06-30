-- Enable the storage extension
CREATE EXTENSION IF NOT EXISTS storage;

-- Create storage buckets for Promptheos
INSERT INTO storage.buckets (id, name, public, allowed_mime_types, file_size_limit, avif_autodetection)
VALUES 
  (
    'design-assets',
    'design-assets',
    true,  -- Public bucket for generated designs
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
    52428800,  -- 50MB limit
    false
  ),
  (
    'mockup-images',
    'mockup-images', 
    true,  -- Public bucket for mockup images
    ARRAY['image/png', 'image/jpeg', 'image/webp'],
    104857600,  -- 100MB limit
    false
  ),
  (
    'user-uploads',
    'user-uploads',
    false,  -- Private bucket for user uploads
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
    10485760,  -- 10MB limit
    false
  );

-- Storage policies for design-assets bucket (public read, authenticated write)
CREATE POLICY "Public read access for design assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'design-assets');

CREATE POLICY "Authenticated users can upload design assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'design-assets' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update their own design assets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'design-assets' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own design assets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'design-assets' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies for mockup-images bucket (public read, authenticated write)
CREATE POLICY "Public read access for mockup images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'mockup-images');

CREATE POLICY "Authenticated users can upload mockup images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'mockup-images' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update their own mockup images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'mockup-images' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own mockup images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'mockup-images' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies for user-uploads bucket (private, user-specific)
CREATE POLICY "Users can read their own uploads"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'user-uploads' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can upload to their own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'user-uploads' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update their own uploads"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'user-uploads' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own uploads"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'user-uploads' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );