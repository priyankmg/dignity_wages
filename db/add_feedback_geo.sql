-- ============================================================
-- Add IP geolocation columns to existing dwi_feedback table
-- Run once in Neon SQL Editor if the table already exists.
-- Safe to re-run (IF NOT EXISTS / ADD COLUMN IF NOT EXISTS).
-- ============================================================

ALTER TABLE dwi_feedback
  ADD COLUMN IF NOT EXISTS ip_address  TEXT,
  ADD COLUMN IF NOT EXISTS ip_country  VARCHAR(100),
  ADD COLUMN IF NOT EXISTS ip_region   VARCHAR(100),
  ADD COLUMN IF NOT EXISTS ip_city     VARCHAR(100),
  ADD COLUMN IF NOT EXISTS user_agent  TEXT;

CREATE INDEX IF NOT EXISTS idx_feedback_geo
  ON dwi_feedback (ip_country, ip_region);

-- Sanity check
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'dwi_feedback'
ORDER BY ordinal_position;
