-- Add notes column to evidence table
ALTER TABLE evidence
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add comment
COMMENT ON COLUMN evidence.notes IS 'Optional notes or context provided by the uploader';
