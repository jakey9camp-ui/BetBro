-- Add new status values to existing enum (must be in separate transaction)
ALTER TYPE bet_status ADD VALUE IF NOT EXISTS 'ended_pending_vote';
ALTER TYPE bet_status ADD VALUE IF NOT EXISTS 'closed_success';
ALTER TYPE bet_status ADD VALUE IF NOT EXISTS 'closed_failed_dispute';
ALTER TYPE bet_status ADD VALUE IF NOT EXISTS 'closed_failed_timeout';
