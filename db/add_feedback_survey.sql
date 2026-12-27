-- ============================================================
-- Add structured Disagree survey columns to dwi_feedback
-- Run once in the Neon SQL Editor if the table already exists.
-- Safe to re-run. Additive only — existing rows stay unchanged.
--
-- Feedback is a review signal. These columns do not rewrite the
-- wage model. Device location is stored only when the visitor
-- opted in, and is kept separate from the queried region.
-- Raw IP addresses are not stored.
-- ============================================================

ALTER TABLE dwi_feedback
  ADD COLUMN IF NOT EXISTS employment_type          VARCHAR(40),
  ADD COLUMN IF NOT EXISTS disagree_figures         TEXT,
  ADD COLUMN IF NOT EXISTS shown_dlc                INTEGER,
  ADD COLUMN IF NOT EXISTS shown_legal_min          INTEGER,
  ADD COLUMN IF NOT EXISTS shown_prevailing         INTEGER,
  ADD COLUMN IF NOT EXISTS suggested_dlc            INTEGER,
  ADD COLUMN IF NOT EXISTS suggested_legal_min      INTEGER,
  ADD COLUMN IF NOT EXISTS suggested_prevailing     INTEGER,
  ADD COLUMN IF NOT EXISTS respondent_situation     VARCHAR(40),
  ADD COLUMN IF NOT EXISTS device_location_opt_in   BOOLEAN,
  ADD COLUMN IF NOT EXISTS device_lat               NUMERIC(8,5),
  ADD COLUMN IF NOT EXISTS device_lon               NUMERIC(8,5),
  ADD COLUMN IF NOT EXISTS device_city              VARCHAR(100),
  ADD COLUMN IF NOT EXISTS device_region            VARCHAR(100),
  ADD COLUMN IF NOT EXISTS device_state             VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_feedback_disagree_figures
  ON dwi_feedback (disagree_figures);

CREATE INDEX IF NOT EXISTS idx_feedback_situation
  ON dwi_feedback (respondent_situation);

-- Sanity check
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'dwi_feedback'
ORDER BY ordinal_position;
