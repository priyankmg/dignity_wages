-- ============================================================
-- Legal disclaimer acknowledgement log
-- Written by /api/disclaimer on I Understand / I Do Not Agree.
-- Run once in Neon SQL Editor (safe to re-run).
-- ============================================================

CREATE TABLE IF NOT EXISTS dwi_disclaimer_ack (
  id                 SERIAL PRIMARY KEY,
  session_id         VARCHAR(36),
  document           VARCHAR(40)  NOT NULL DEFAULT 'Legal Disclaimer',
  acknowledgement    VARCHAR(40)  NOT NULL,  -- 'Acknowledged' | 'Disagreed'
  disclaimer_version VARCHAR(20)  NOT NULL DEFAULT '1',
  lang               VARCHAR(5),
  ip_address         TEXT,
  ip_country         VARCHAR(100),
  ip_region          VARCHAR(100),
  ip_city            VARCHAR(100),
  user_agent         TEXT,
  browser            VARCHAR(40),
  is_mobile          BOOLEAN,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Upgrade path if an older table already exists
ALTER TABLE dwi_disclaimer_ack
  ADD COLUMN IF NOT EXISTS document VARCHAR(40) NOT NULL DEFAULT 'Legal Disclaimer';

ALTER TABLE dwi_disclaimer_ack
  ALTER COLUMN acknowledgement TYPE VARCHAR(40);

-- Normalize legacy values if present
UPDATE dwi_disclaimer_ack
SET acknowledgement = 'Acknowledged'
WHERE acknowledgement IN ('accepted', 'Accepted', 'acknowledge');

UPDATE dwi_disclaimer_ack
SET acknowledgement = 'Disagreed'
WHERE acknowledgement IN ('denied', 'Denied', 'disagree');

UPDATE dwi_disclaimer_ack
SET document = 'Legal Disclaimer'
WHERE document IS NULL OR TRIM(document) = '';

CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_created
  ON dwi_disclaimer_ack (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_status
  ON dwi_disclaimer_ack (acknowledgement);
CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_document
  ON dwi_disclaimer_ack (document);
