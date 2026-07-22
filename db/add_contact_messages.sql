-- ============================================================
-- Contact form submissions
-- Always written by /api/contact. Email is best-effort when
-- RESEND_API_KEY (or SMTP) is configured in Vercel env.
-- ============================================================

CREATE TABLE IF NOT EXISTS dwi_contact_messages (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(120)  NOT NULL,
  email        VARCHAR(200)  NOT NULL,
  subject      VARCHAR(200),
  message      TEXT          NOT NULL,
  lang         VARCHAR(5),                          -- 'en' | 'hi'
  ip_address   TEXT,
  ip_country   VARCHAR(100),
  ip_region    VARCHAR(100),
  ip_city      VARCHAR(100),
  user_agent   TEXT,
  browser      VARCHAR(40),
  is_mobile    BOOLEAN,
  email_sent   BOOLEAN       NOT NULL DEFAULT FALSE, -- true if outbound email succeeded
  email_error  TEXT,                                 -- last send error, if any
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_created ON dwi_contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_email   ON dwi_contact_messages (email);
