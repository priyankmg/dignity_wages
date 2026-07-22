-- ============================================================
-- Add IP geolocation + parsed browser columns to existing tables
-- Run once in Neon SQL Editor if the tables already exist.
-- Safe to re-run.
-- ============================================================

ALTER TABLE dwi_feedback
  ADD COLUMN IF NOT EXISTS ip_address  TEXT,
  ADD COLUMN IF NOT EXISTS ip_country  VARCHAR(100),
  ADD COLUMN IF NOT EXISTS ip_region   VARCHAR(100),
  ADD COLUMN IF NOT EXISTS ip_city     VARCHAR(100),
  ADD COLUMN IF NOT EXISTS user_agent  TEXT,
  ADD COLUMN IF NOT EXISTS browser     VARCHAR(40),
  ADD COLUMN IF NOT EXISTS is_mobile   BOOLEAN;

ALTER TABLE dwi_audit_log
  ADD COLUMN IF NOT EXISTS browser   VARCHAR(40),
  ADD COLUMN IF NOT EXISTS is_mobile BOOLEAN;

CREATE INDEX IF NOT EXISTS idx_feedback_geo
  ON dwi_feedback (ip_country, ip_region);

CREATE INDEX IF NOT EXISTS idx_feedback_browser
  ON dwi_feedback (browser);

-- Sanity check
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'dwi_feedback'
ORDER BY ordinal_position;
