-- Add field for post-resolution media (uploaded 3 days after results)
ALTER TABLE bets
ADD COLUMN IF NOT EXISTS post_resolution_media_url TEXT,
ADD COLUMN IF NOT EXISTS post_resolution_media_uploaded_at TIMESTAMPTZ;

COMMENT ON COLUMN bets.post_resolution_media_url IS 'Media uploaded by creator 3 days after bet resolution (highlights/recap)';
COMMENT ON COLUMN bets.post_resolution_media_uploaded_at IS 'Timestamp when post-resolution media was uploaded';
