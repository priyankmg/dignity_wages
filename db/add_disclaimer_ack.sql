-- ============================================================
-- Legal disclaimer acknowledgement log
-- Written by /api/disclaimer on accept or deny.
-- Run once in Neon SQL Editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS dwi_disclaimer_ack (
  id              SERIAL PRIMARY KEY,
  session_id      VARCHAR(36),
  acknowledgement VARCHAR(20)  NOT NULL,           -- 'accepted' | 'denied'
  disclaimer_version VARCHAR(20) NOT NULL DEFAULT '1',
  lang            VARCHAR(5),                      -- language shown when deciding
  ip_address      TEXT,
  ip_country      VARCHAR(100),
  ip_region       VARCHAR(100),
  ip_city         VARCHAR(100),
  user_agent      TEXT,
  browser         VARCHAR(40),
  is_mobile       BOOLEAN,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_created
  ON dwi_disclaimer_ack (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_status
  ON dwi_disclaimer_ack (acknowledgement);
