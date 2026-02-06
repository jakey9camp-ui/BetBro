-- Create storage buckets for videos and images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('app-9blw7gu5z4sh_videos', 'app-9blw7gu5z4sh_videos', true, 52428800, ARRAY['video/mp4', 'video/quicktime', 'video/webm']),
  ('app-9blw7gu5z4sh_images', 'app-9blw7gu5z4sh_images', true, 1048576, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies for videos bucket
CREATE POLICY "Authenticated users can upload videos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'app-9blw7gu5z4sh_videos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can view videos"
ON storage.objects FOR SELECT
USING (bucket_id = 'app-9blw7gu5z4sh_videos');

CREATE POLICY "Users can update own videos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'app-9blw7gu5z4sh_videos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own videos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'app-9blw7gu5z4sh_videos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies for images bucket
CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'app-9blw7gu5z4sh_images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can view images"
ON storage.objects FOR SELECT
USING (bucket_id = 'app-9blw7gu5z4sh_images');

CREATE POLICY "Users can update own images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'app-9blw7gu5z4sh_images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'app-9blw7gu5z4sh_images' AND auth.uid()::text = (storage.foldername(name))[1]);