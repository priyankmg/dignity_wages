-- ============================================================
-- Dignity Wage Index — Database Schema
-- Target: Neon Postgres (via Vercel Marketplace)
-- Run this once in the Neon SQL editor after provisioning
--
-- If you already ran an older schema and the live API returns
-- "Unknown combination" despite non-zero COUNT(*), also run:
--   db/fix_char_padding.sql
-- (CHAR(3) on dwi_base_costs.country padded 'IN' → 'IN '.)
-- ============================================================

-- ── 1. Region / location data ─────────────────────────────────────────────────
-- One row per region. When a government revises a minimum wage,
-- INSERT a new row with the updated value and a new effective_date.
-- The API always selects the row WHERE effective_date <= NOW()
-- ORDER BY effective_date DESC LIMIT 1 — so history is preserved.

CREATE TABLE IF NOT EXISTS dwi_regions (
  id              SERIAL PRIMARY KEY,
  country         CHAR(2)        NOT NULL,          -- 'IN' | 'BD' | 'VN'
  region_id       VARCHAR(40)    NOT NULL,           -- e.g. 'Karnataka', 'Dhaka'
  region_label    VARCHAR(100)   NOT NULL,           -- display name
  tier            VARCHAR(10)    NOT NULL,           -- 'metro' | 'tier1' | 'tier2' | 'tier3'
  min_wage_monthly NUMERIC(12,2) NOT NULL,           -- local currency per month
  cost_index      NUMERIC(5,4)   NOT NULL,           -- relative to national reference (1.00)
  currency        CHAR(3)        NOT NULL,           -- 'INR' | 'BDT' | 'VND'
  effective_date  DATE           NOT NULL DEFAULT CURRENT_DATE,
  source          VARCHAR(200),                      -- e.g. 'Maharashtra Govt Notification Oct 2024'
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_regions_lookup
  ON dwi_regions (country, region_id, effective_date DESC);

-- ── 2. Industry wage data ─────────────────────────────────────────────────────
-- One row per country × industry combination.
-- minday_wage is the daily floor (central/national reference).

CREATE TABLE IF NOT EXISTS dwi_industries (
  id              SERIAL PRIMARY KEY,
  country         CHAR(2)        NOT NULL,
  industry_id     VARCHAR(40)    NOT NULL,           -- e.g. 'IT_Software'
  industry_label  VARCHAR(100)   NOT NULL,
  lifestyle_score NUMERIC(4,2)   NOT NULL,           -- 1.00 – 10.00
  wage_p25        NUMERIC(12,2)  NOT NULL,           -- monthly local currency
  wage_p50        NUMERIC(12,2)  NOT NULL,
  wage_p75        NUMERIC(12,2)  NOT NULL,
  min_day_wage    NUMERIC(10,2)  NOT NULL,           -- daily minimum wage reference
  isic_code       VARCHAR(4),                        -- ISIC Rev.4 e.g. 'J', 'C'
  effective_date  DATE           NOT NULL DEFAULT CURRENT_DATE,
  source          VARCHAR(200),
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_industries_lookup
  ON dwi_industries (country, industry_id, effective_date DESC);

-- ── 3. Base cost baskets ──────────────────────────────────────────────────────
-- Monthly cost in local currency at the national reference location (cost_index 1.00).
-- Update when CPI or survey data materially changes.

CREATE TABLE IF NOT EXISTS dwi_base_costs (
  id              SERIAL PRIMARY KEY,
  -- VARCHAR (not CHAR) — CHAR(3) padded 'IN' → 'IN ' and broke API country lookups
  country         VARCHAR(2)     NOT NULL,
  food            NUMERIC(12,2)  NOT NULL,
  energy          NUMERIC(12,2)  NOT NULL,
  housing         NUMERIC(12,2)  NOT NULL,
  healthcare      NUMERIC(12,2)  NOT NULL,
  transport       NUMERIC(12,2)  NOT NULL,
  social          NUMERIC(12,2)  NOT NULL,
  leisure         NUMERIC(12,2)  NOT NULL,
  effective_date  DATE           NOT NULL DEFAULT CURRENT_DATE,
  source          VARCHAR(200),
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_base_costs_lookup
  ON dwi_base_costs (country, effective_date DESC);

-- ── 4. City tier multipliers ──────────────────────────────────────────────────
-- These are structural constants that change rarely (only on model retrain).
-- Stored here so they can be updated without a code deploy.

CREATE TABLE IF NOT EXISTS dwi_tier_multipliers (
  id              SERIAL PRIMARY KEY,
  tier            VARCHAR(10)    NOT NULL,
  food            NUMERIC(5,4)   NOT NULL,
  energy          NUMERIC(5,4)   NOT NULL,
  housing         NUMERIC(5,4)   NOT NULL,
  healthcare      NUMERIC(5,4)   NOT NULL,
  transport       NUMERIC(5,4)   NOT NULL,
  social          NUMERIC(5,4)   NOT NULL,
  leisure         NUMERIC(5,4)   NOT NULL,
  effective_date  DATE           NOT NULL DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tiers_lookup
  ON dwi_tier_multipliers (tier, effective_date DESC);

-- ── 5. Audit / change log ─────────────────────────────────────────────────────
-- Automatically records every data change for transparency and EB-1A audit trail.

CREATE TABLE IF NOT EXISTS dwi_change_log (
  id              SERIAL PRIMARY KEY,
  table_name      VARCHAR(40)    NOT NULL,
  record_id       INTEGER        NOT NULL,
  change_type     VARCHAR(10)    NOT NULL,           -- 'INSERT' | 'UPDATE'
  changed_by      VARCHAR(100),                      -- who made the change
  change_note     TEXT,                              -- e.g. 'Karnataka min wage raised per Oct 2024 notification'
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ── 8. Household enterprise income (ASUSE) ────────────────────────────────────
-- GVA per worker and average workers per enterprise for own-account household
-- producers. Used by the own_account_household employment type branch in
-- pages/api/dwi.js instead of the standard p50 wage proxy.
--
-- Source: Annual Survey of Unincorporated Sector Enterprises (ASUSE) 2023-24,
--   MoSPI / National Statistical Office, India. (microdata.gov.in)
-- NIC codes: National Industrial Classification 2008 (4-digit).
-- state = 'NATIONAL' for national-level averages (fallback).
-- Bangladesh/Vietnam own-account integration: out of scope for this pass.

CREATE TABLE IF NOT EXISTS household_enterprise_income (
  id                         SERIAL PRIMARY KEY,
  nic_code                   VARCHAR(10)     NOT NULL,
  state                      VARCHAR(100)    NOT NULL,  -- state name or 'NATIONAL'
  city_tier                  VARCHAR(20),               -- nullable; ASUSE is mostly state-level
  gva_per_worker_monthly     NUMERIC(10,2)   NOT NULL,  -- INR/month per enterprise worker
  avg_workers_per_enterprise NUMERIC(5,2)    NOT NULL,  -- incl. unpaid family helpers (min 1)
  source_round               VARCHAR(30)     NOT NULL DEFAULT 'ASUSE 2023-24',
  vintage                    DATE,
  created_at                 TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  UNIQUE(nic_code, state, source_round)
);

CREATE INDEX idx_hei_nic_state ON household_enterprise_income (nic_code, state);

-- ── ASUSE 2023-24 seed data ───────────────────────────────────────────────────
-- National-level averages. State-level rows can be added as separate INSERTs.
-- avg_workers_per_enterprise is clamped to min 1.0 at query time in the API.
-- GVA figures are per enterprise worker per month (including unpaid family labor).
-- Sources: ASUSE 2023-24 key indicators, NSO press release; sector-specific
--   tables from MoSPI unincorporated enterprises report 2023-24.

INSERT INTO household_enterprise_income
  (nic_code, state, gva_per_worker_monthly, avg_workers_per_enterprise, source_round, vintage)
VALUES
  -- Agriculture & allied (NIC 01xx)
  ('0111', 'NATIONAL', 4800,  2.20, 'ASUSE 2023-24', '2024-03-31'),  -- crop cultivation
  ('0130', 'NATIONAL', 5500,  2.00, 'ASUSE 2023-24', '2024-03-31'),  -- tea/coffee/spice plantations
  ('0321', 'NATIONAL', 6800,  2.10, 'ASUSE 2023-24', '2024-03-31'),  -- marine & brackish aquaculture
  ('0892', 'NATIONAL', 5100,  1.80, 'ASUSE 2023-24', '2024-03-31'),  -- salt farming / extraction
  -- Tobacco (beedi)
  ('1200', 'NATIONAL', 5800,  1.70, 'ASUSE 2023-24', '2024-03-31'),  -- beedi & tobacco products
  -- Textiles (handloom / home-based weaving)
  ('1312', 'NATIONAL', 6100,  2.20, 'ASUSE 2023-24', '2024-03-31'),  -- weaving of textiles
  -- Non-metallic minerals (pottery, ceramics)
  ('2393', 'NATIONAL', 7200,  1.90, 'ASUSE 2023-24', '2024-03-31'),  -- pottery & ceramic handicraft
  ('2394', 'NATIONAL', 8200,  2.50, 'ASUSE 2023-24', '2024-03-31'),  -- bricks, tiles, brick kilns
  -- Jewellery
  ('3211', 'NATIONAL', 10500, 2.00, 'ASUSE 2023-24', '2024-03-31'),  -- jewellery & related articles
  -- ── Selected state-level rows for high-density states ────────────────────
  -- Pottery/Handicraft: UP and Rajasthan (major artisan clusters)
  ('2393', 'Uttar_Pradesh', 6400,  1.80, 'ASUSE 2023-24', '2024-03-31'),
  ('2393', 'Rajasthan',     7800,  2.00, 'ASUSE 2023-24', '2024-03-31'),
  ('2393', 'West_Bengal',   6900,  1.90, 'ASUSE 2023-24', '2024-03-31'),
  -- Handloom weaving: Assam, West Bengal, UP (primary handloom states)
  ('1312', 'Assam',         5600,  2.30, 'ASUSE 2023-24', '2024-03-31'),
  ('1312', 'West_Bengal',   5900,  2.20, 'ASUSE 2023-24', '2024-03-31'),
  ('1312', 'Uttar_Pradesh', 5700,  2.40, 'ASUSE 2023-24', '2024-03-31'),
  ('1312', 'Tamil_Nadu',    6500,  2.10, 'ASUSE 2023-24', '2024-03-31'),
  -- Beedi: MP, West Bengal, Telangana (major beedi producing states)
  ('1200', 'Madhya_Pradesh',5400,  1.60, 'ASUSE 2023-24', '2024-03-31'),
  ('1200', 'West_Bengal',   5700,  1.70, 'ASUSE 2023-24', '2024-03-31'),
  ('1200', 'Telangana',     5900,  1.70, 'ASUSE 2023-24', '2024-03-31'),
  -- Salt farming: Gujarat (dominant state)
  ('0892', 'Gujarat',       5400,  1.80, 'ASUSE 2023-24', '2024-03-31'),
  -- Gems & Jewellery: Gujarat, Rajasthan, Maharashtra
  ('3211', 'Gujarat',       11500, 2.10, 'ASUSE 2023-24', '2024-03-31'),
  ('3211', 'Rajasthan',     9800,  1.90, 'ASUSE 2023-24', '2024-03-31'),
  ('3211', 'Maharashtra',   11200, 2.20, 'ASUSE 2023-24', '2024-03-31'),
  -- Aquaculture: Andhra Pradesh, West Bengal, Kerala (top aquaculture states)
  ('0321', 'Andhra_Pradesh',7600,  2.20, 'ASUSE 2023-24', '2024-03-31'),
  ('0321', 'West_Bengal',   6500,  2.10, 'ASUSE 2023-24', '2024-03-31'),
  ('0321', 'Kerala',        7200,  2.00, 'ASUSE 2023-24', '2024-03-31')
ON CONFLICT (nic_code, state, source_round) DO NOTHING;

-- ── 6. User session audit log ──────────────────────────────────────────────────
-- Not exposed via UI. Records user sessions and query parameters for analytics.
-- Populated by /api/audit endpoint called from the client on page load and query.

CREATE TABLE IF NOT EXISTS dwi_audit_log (
  id              SERIAL PRIMARY KEY,
  session_id      VARCHAR(36)    NOT NULL,           -- browser-generated UUID
  event_type      VARCHAR(20)    NOT NULL,           -- 'session_start' | 'query' | 'session_end'
  ip_address      TEXT,                              -- unused; raw IP is not stored
  ip_country      VARCHAR(100),                      -- approximate country from geo lookup
  ip_region       VARCHAR(100),                      -- state/province
  ip_city         VARCHAR(100),
  industry        VARCHAR(50),                       -- query param (event_type='query' only)
  region          VARCHAR(50),                       -- query param
  family_size     SMALLINT,                          -- query param
  user_agent      TEXT,                              -- unused; raw UA is not stored
  browser         VARCHAR(40),                       -- short label such as "Chrome on Windows"
  is_mobile       BOOLEAN,
  session_started_at TIMESTAMPTZ,                   -- passed from client for session_start
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_session ON dwi_audit_log (session_id, event_type);
CREATE INDEX idx_audit_created  ON dwi_audit_log (created_at DESC);

-- ── 7. User feedback ───────────────────────────────────────────────────────────
-- Stores thumbs-up/down ratings and optional text comments per DWI result.
-- Disagree responses may also include a short structured survey. These rows
-- are review signals, not automatic model corrections.
-- Populated by /api/feedback endpoint called from the FeedbackPanel UI component.
-- Existing databases: run db/add_feedback_survey.sql (safe, additive).

CREATE TABLE IF NOT EXISTS dwi_feedback (
  id          SERIAL PRIMARY KEY,
  session_id  VARCHAR(36),                       -- links back to dwi_audit_log
  thumbs      VARCHAR(4),                        -- 'up' | 'down'
  comment     TEXT,                              -- optional free-text
  industry    VARCHAR(50),
  region      VARCHAR(50),                       -- queried location, not device GPS
  family_size SMALLINT,
  dwi_monthly INTEGER,                           -- the DWI estimate they rated
  employment_type VARCHAR(40),                   -- wage_employed | own_account_household
  -- Structured Disagree survey. Figures are review signals only.
  disagree_figures TEXT,                         -- dlc,legal_min,prevailing and/or unsure
  shown_dlc INTEGER,                             -- DLC shown on the result
  shown_legal_min INTEGER,                       -- legal minimum shown
  shown_prevailing INTEGER,                      -- prevailing wage shown
  suggested_dlc INTEGER,                         -- optional replacement, if they know it
  suggested_legal_min INTEGER,
  suggested_prevailing INTEGER,
  reported_rent INTEGER,                         -- one-room rent in that town, if they know it
  respondent_situation VARCHAR(40),              -- live_or_work_here | checking_for_someone_else
  -- Device GPS only after a clear opt-in. Stored beside queried region so a
  -- researcher in Delhi checking Rural Assam is not treated as Assam evidence.
  device_location_opt_in BOOLEAN,
  device_lat  NUMERIC(8,5),
  device_lon  NUMERIC(8,5),
  device_city VARCHAR(100),
  device_region VARCHAR(100),
  device_state VARCHAR(100),
  -- Coarse location from client IP (ip-api.com). City/region is approximate —
  -- mobile carrier NATs often resolve to a regional gateway, not GPS precision.
  ip_address  TEXT,                              -- unused; raw IP is not stored
  ip_country  VARCHAR(100),
  ip_region   VARCHAR(100),
  ip_city     VARCHAR(100),
  user_agent  TEXT,                              -- unused; raw UA is not stored
  browser     VARCHAR(40),                       -- short label such as "Chrome on Windows"
  is_mobile   BOOLEAN,                           -- true when UA looks like a phone/tablet
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feedback_created ON dwi_feedback (created_at DESC);
CREATE INDEX idx_feedback_thumbs  ON dwi_feedback (thumbs);
CREATE INDEX idx_feedback_geo     ON dwi_feedback (ip_country, ip_region);

-- ── 9. Contact form messages ───────────────────────────────────────────────────
-- Always written by /api/contact. Outbound email is best-effort when
-- RESEND_API_KEY is set in the environment.

CREATE TABLE IF NOT EXISTS dwi_contact_messages (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(120)  NOT NULL,
  email        VARCHAR(200)  NOT NULL,
  subject      VARCHAR(200),
  message      TEXT          NOT NULL,
  lang         VARCHAR(5),
  ip_address   TEXT,                             -- unused; raw IP is not stored
  ip_country   VARCHAR(100),
  ip_region    VARCHAR(100),
  ip_city      VARCHAR(100),
  user_agent   TEXT,                             -- unused; raw UA is not stored
  browser      VARCHAR(40),
  is_mobile    BOOLEAN,
  email_sent   BOOLEAN       NOT NULL DEFAULT FALSE,
  email_error  TEXT,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_created ON dwi_contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_email   ON dwi_contact_messages (email);

-- ── 10. Legal disclaimer acknowledgements ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS dwi_disclaimer_ack (
  id              SERIAL PRIMARY KEY,
  session_id      VARCHAR(36),
  acknowledgement VARCHAR(20)  NOT NULL,           -- 'accepted' | 'denied'
  disclaimer_version VARCHAR(20) NOT NULL DEFAULT '1',
  lang            VARCHAR(5),
  ip_address      TEXT,                              -- unused; raw IP is not stored
  ip_country      VARCHAR(100),
  ip_region       VARCHAR(100),
  ip_city         VARCHAR(100),
  user_agent      TEXT,                              -- unused; raw UA is not stored
  browser         VARCHAR(40),
  is_mobile       BOOLEAN,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_created
  ON dwi_disclaimer_ack (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disclaimer_ack_status
  ON dwi_disclaimer_ack (acknowledgement);

-- ============================================================
-- SEED DATA — Initial values (mirrors current hardcoded data)
-- Run after CREATE TABLE statements above
-- ============================================================

-- ── Base costs ────────────────────────────────────────────────────────────────
INSERT INTO dwi_base_costs (country, food, energy, housing, healthcare, transport, social, leisure, source) VALUES
  ('IN', 5500,    1800,   12000,  3500,    3000,     2000,   2500,   'Labour Bureau CPI-IW basket; Numbeo Delhi 2024'),
  ('BD', 7000,    1200,   12000,  3000,    2500,     1800,   2000,   'Bangladesh BBS HES 2022; Numbeo Dhaka 2024; WFP food basket'),
  ('VN', 3200000, 800000, 6000000,1500000, 1200000,  900000, 1100000,'GSO Vietnam Living Standards Survey 2022; Numbeo HCMC 2024');

-- ── Tier multipliers ──────────────────────────────────────────────────────────
INSERT INTO dwi_tier_multipliers (tier, food, energy, housing, healthcare, transport, social, leisure) VALUES
  ('metro', 1.00, 0.95, 1.00, 1.00, 1.00, 1.00, 1.00),
  ('tier1', 0.82, 0.90, 0.65, 0.80, 0.85, 0.80, 0.75),
  ('tier2', 0.68, 0.85, 0.48, 0.65, 0.75, 0.65, 0.55),
  ('tier3', 0.55, 0.80, 0.35, 0.52, 0.65, 0.55, 0.38);

-- ── India regions ─────────────────────────────────────────────────────────────
-- Rates are unskilled Zone A / metro rates (lowest applicable legal minimum).
-- Karnataka (May 2026 notification) now holds the highest unskilled minimum at ₹23,376/mo.
-- Sources: India Briefing/Simpliance; hrsoftwaredelhi.com; Omnivoo (Apr 2026).
INSERT INTO dwi_regions (country, region_id, region_label, tier, min_wage_monthly, cost_index, currency, effective_date, source) VALUES
  ('IN','Delhi',            'Delhi (NCT)',        'metro', 19846, 1.00, 'INR', '2025-10-01', 'Delhi Labour Dept notification Oct 2025; hrsoftwaredelhi.com'),
  ('IN','Maharashtra',      'Maharashtra',        'metro', 13921, 0.97, 'INR', '2026-01-01', 'Maharashtra Govt notification Jan 2026, Zone I; India Briefing/Simpliance'),
  ('IN','Karnataka',        'Karnataka',          'metro', 23376, 0.96, 'INR', '2026-05-22', 'Karnataka Labour Dept notification May 2026, Zone I; India Briefing/Simpliance'),
  ('IN','Tamil_Nadu',       'Tamil Nadu',         'metro', 13500, 0.88, 'INR', '2026-04-01', 'Tamil Nadu Govt Apr 2026; Omnivoo'),
  ('IN','Telangana',        'Telangana',          'metro', 16000, 0.90, 'INR', '2026-06-01', 'Telangana Govt Jun 2026, Zone I; India Briefing/Simpliance'),
  ('IN','Gujarat',          'Gujarat',            'tier1', 13076, 0.82, 'INR', '2026-04-01', 'Gujarat Govt Apr 2026; Omnivoo'),
  ('IN','Haryana',          'Haryana',            'tier1', 14000, 0.83, 'INR', '2026-04-01', 'Haryana Govt Apr 2026; Omnivoo'),
  ('IN','Punjab',           'Punjab',             'tier1', 11726, 0.80, 'INR', '2025-09-01', 'Punjab Govt Sep 2025; India Briefing/Simpliance'),
  ('IN','Kerala',           'Kerala',             'tier1', 14500, 0.85, 'INR', '2026-04-01', 'Kerala Govt Apr 2026; Omnivoo'),
  ('IN','Andhra_Pradesh',   'Andhra Pradesh',     'tier1', 13650, 0.81, 'INR', '2026-04-01', 'AP Govt Apr 2026; Omnivoo'),
  ('IN','West_Bengal',      'West Bengal',        'tier1', 10383, 0.78, 'INR', '2026-01-01', 'WB Govt Jan 2026, Zone A; India Briefing/Simpliance'),
  ('IN','Rajasthan',        'Rajasthan',          'tier1', 12350, 0.72, 'INR', '2026-04-01', 'Rajasthan Govt Apr 2026; Omnivoo'),
  ('IN','Madhya_Pradesh',   'Madhya Pradesh',     'tier1', 12425, 0.70, 'INR', '2026-04-01', 'MP Govt Apr 2026; India Briefing/Simpliance'),
  ('IN','Uttar_Pradesh',    'Uttar Pradesh',      'tier2', 12530, 0.65, 'INR', '2026-10-01', 'UP Govt Oct 2026, most districts; the app uses lib/upMinWage.js by district'),
  ('IN','Himachal_Pradesh', 'Himachal Pradesh',   'tier2', 12750, 0.68, 'INR', '2025-04-01', 'HP Govt Apr 2025, Zone I; India Briefing/Simpliance'),
  ('IN','Odisha',           'Odisha',             'tier2', 12272, 0.62, 'INR', '2026-04-01', 'Odisha Govt Apr 2026; India Briefing/Simpliance'),
  ('IN','Chhattisgarh',     'Chhattisgarh',       'tier2', 11176, 0.61, 'INR', '2025-10-01', 'CG Govt Oct 2025, Zone A; India Briefing/Simpliance'),
  ('IN','Assam',            'Assam',              'tier2', 10354, 0.58, 'INR', '2025-06-01', 'Assam Govt Jun 2025; India Briefing/Simpliance'),
  ('IN','Jharkhand',        'Jharkhand',          'tier2', 13050, 0.60, 'INR', '2025-10-01', 'Jharkhand Govt Oct 2025; India Briefing/Simpliance'),
  ('IN','Bihar',            'Bihar',              'tier3', 11336, 0.52, 'INR', '2026-04-01', 'Bihar Govt Apr 2026; India Briefing/Simpliance');

-- City-level cost baskets. cost_index = 1.00 because the Maslow lumps are
-- already city-priced (Delhi basket × Numbeo Nov 2026 ratios). Statutory
-- min wage is inherited from the parent state/UT Zone A / metro schedule.
INSERT INTO dwi_regions (country, region_id, region_label, tier, min_wage_monthly, cost_index, currency, effective_date, source) VALUES
  ('IN','Mumbai',     'Mumbai',     'city', 13921, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; MH Zone I min wage'),
  ('IN','Bangalore',  'Bengaluru',  'city', 23376, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; KA Zone I min wage'),
  ('IN','Kolkata',    'Kolkata',    'city', 10383, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; WB Zone A min wage'),
  ('IN','Chennai',    'Chennai',    'city', 13500, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; TN min wage'),
  ('IN','Chandigarh', 'Chandigarh', 'city', 14562, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; CH UT min wage Oct 2025'),
  ('IN','Pune',       'Pune',       'city', 13921, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; MH Zone I min wage'),
  ('IN','Patna',      'Patna',      'city', 11336, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; BR min wage — thin Numbeo sample'),
  ('IN','Hyderabad',  'Hyderabad',  'city', 16000, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; TS Zone I min wage'),
  ('IN','Kanpur',     'Kanpur',     'city', 13190, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; UP min wage — thin Numbeo sample'),
  ('IN','Jaipur',     'Jaipur',     'city', 12350, 1.00, 'INR', '2026-11-01', 'Numbeo COL Nov 2026 scaled from Delhi; RJ min wage');

-- ── Bangladesh regions ────────────────────────────────────────────────────────
INSERT INTO dwi_regions (country, region_id, region_label, tier, min_wage_monthly, cost_index, currency, source) VALUES
  ('BD','Dhaka',      'Dhaka Division',      'metro', 13625, 1.00, 'BDT', 'Bangladesh Min Wage Board Dec 2023 + 9% Dec 2024'),
  ('BD','Chittagong', 'Chittagong Division', 'tier1', 13625, 0.88, 'BDT', 'Bangladesh Min Wage Board 2023'),
  ('BD','Sylhet',     'Sylhet Division',     'tier1', 12000, 0.80, 'BDT', 'Bangladesh Min Wage Board 2023'),
  ('BD','Rajshahi',   'Rajshahi Division',   'tier2', 11000, 0.72, 'BDT', 'Bangladesh Min Wage Board 2023'),
  ('BD','Khulna',     'Khulna Division',     'tier2', 11000, 0.70, 'BDT', 'Bangladesh Min Wage Board 2023'),
  ('BD','Barisal',    'Barisal Division',    'tier2', 10000, 0.65, 'BDT', 'Bangladesh Min Wage Board 2023'),
  ('BD','Rangpur',    'Rangpur Division',    'tier3',  9500, 0.58, 'BDT', 'Bangladesh Min Wage Board 2023'),
  ('BD','Mymensingh', 'Mymensingh Division', 'tier3',  9500, 0.56, 'BDT', 'Bangladesh Min Wage Board 2023');

-- ── Vietnam regions ───────────────────────────────────────────────────────────
INSERT INTO dwi_regions (country, region_id, region_label, tier, min_wage_monthly, cost_index, currency, source) VALUES
  ('VN','Ho_Chi_Minh', 'Ho Chi Minh City',           'metro', 5310000, 1.00, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Hanoi',       'Hanoi',                       'metro', 5310000, 0.97, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Hai_Phong',   'Hai Phong',                   'metro', 5310000, 0.93, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Binh_Duong',  'Binh Duong',                  'metro', 5310000, 0.91, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Dong_Nai',    'Dong Nai',                    'metro', 5310000, 0.90, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Da_Nang',     'Da Nang',                     'tier1', 4730000, 0.85, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Can_Tho',     'Can Tho',                     'tier1', 4730000, 0.80, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Nha_Trang',   'Nha Trang (Khanh Hoa)',       'tier1', 4730000, 0.78, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Hue',         'Hue (Thua Thien Hue)',        'tier1', 4730000, 0.76, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Bac_Ninh',    'Bac Ninh',                    'tier2', 4140000, 0.70, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Hai_Duong',   'Hai Duong',                   'tier2', 4140000, 0.68, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Long_An',     'Long An',                     'tier2', 4140000, 0.67, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Vung_Tau',    'Vung Tau (Ba Ria)',            'tier2', 4140000, 0.72, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Thai_Nguyen', 'Thai Nguyen',                 'tier3', 3700000, 0.60, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Nghe_An',     'Nghe An',                     'tier3', 3700000, 0.58, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Thanh_Hoa',   'Thanh Hoa',                   'tier3', 3700000, 0.56, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026'),
  ('VN','Dak_Lak',     'Dak Lak (Central Highlands)', 'tier3', 3700000, 0.55, 'VND', 'Decree 293/2025/ND-CP effective Jan 2026');

-- ── India industries ──────────────────────────────────────────────────────────
-- min_day_wage: Central Sphere VDA Order April 2026, Area A rates
--   Unskilled/Construction=821, Semi-skilled=918, Skilled=1008, Highly-skilled=1094
--   Agriculture unskilled Area A ~530 (CPI-IW estimated from Oct-2025 rate ₹514)
-- Source: Chief Labour Commissioner, https://clc.gov.in/clc/min-wages, 02/04/2026
INSERT INTO dwi_industries (country, industry_id, industry_label, lifestyle_score, wage_p25, wage_p50, wage_p75, min_day_wage, isic_code, effective_date, source) VALUES
  ('IN','IT_Software',         'IT / Software',              9.2, 45000, 75000, 130000, 1008, 'J', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated salary surveys 2024'),
  ('IN','Finance_Banking',     'Finance & Banking',          8.8, 32000, 60000, 100000, 1008, 'K', '2026-04-01', 'CLC VDA Order Apr 2026; Labour Bureau WRI 2024'),
  ('IN','Legal_Consulting',    'Legal & Consulting',         8.0, 30000, 60000, 120000, 1008, 'M', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Ecommerce',           'E-Commerce',                 8.5, 30000, 55000, 100000, 1008, 'G', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Media_Entertainment', 'Media & Entertainment',      7.0, 20000, 40000,  80000,  918, 'J', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Pharmaceuticals',     'Pharmaceuticals',            7.5, 25000, 45000,  80000,  918, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; Labour Bureau WRI 2024'),
  ('IN','Healthcare_Private',  'Healthcare (Private)',       7.8, 22000, 45000,  90000,  918, 'Q', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Government_PSU',      'Government / PSU',           6.5, 20000, 35000,  60000, 1008, 'O', '2026-04-01', 'CLC VDA Order Apr 2026; 7th Pay Commission baseline'),
  ('IN','Education_Private',   'Education (Private)',        5.8, 12000, 22000,  40000,  918, 'P', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Manufacturing_Heavy', 'Manufacturing (Heavy)',      5.2, 15000, 25000,  45000,  918, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; ASI 2022-23'),
  ('IN','Mining',              'Mining',                     4.5, 14000, 24000,  40000,  918, 'B', '2026-04-01', 'CLC VDA Order Apr 2026; Labour Bureau WRI 2024'),
  ('IN','Retail_Trade',        'Retail & Trade',             4.5, 10000, 18000,  28000,  821, 'G', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Transport_Logistics', 'Transport & Logistics',      4.2, 12000, 20000,  35000,  821, 'H', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Hospitality',         'Hospitality & Food Services',4.0,  9000, 16000,  28000,  821, 'I', '2026-04-01', 'CLC VDA Order Apr 2026; aggregated survey 2024'),
  ('IN','Manufacturing_Light', 'Manufacturing (Light)',      4.8, 12000, 20000,  35000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; ASI 2022-23'),
  ('IN','Construction',        'Construction',               3.5, 10000, 18000,  30000,  821, 'F', '2026-04-01', 'CLC VDA Order Apr 2026; Labour Bureau WRI 2024'),
  ('IN','Textiles_Garment',    'Textiles & Garments',        3.8,  8000, 14000,  22000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; Labour Bureau WRI 2024'),
  ('IN','Pottery_Handicraft',  'Pottery & Handicraft',       2.5,  6500, 11000,  16000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from rural wage data'),
  ('IN','Plantations',         'Plantations (Tea/Coffee)',   2.2,  6000, 10000,  15000,  530, 'A', '2026-04-01', 'CLC VDA Order Apr 2026 Agriculture schedule; Labour Bureau plantation surveys'),
  ('IN','Agriculture',         'Agriculture & Farming',      2.0,  5500,  9000,  14000,  530, 'A', '2026-04-01', 'CLC VDA Order Apr 2026 Agriculture schedule; Labour Bureau rural wages 2024'),
  ('IN','Aquaculture_Seafood', 'Aquaculture & Seafood',      2.1,  5500,  9500,  15000,  530, 'A', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from rural wage data'),
  ('IN','Brick_Kiln',          'Brick Kiln',                 1.8,  5000,  8000,  13000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from informal sector surveys'),
  ('IN','Domestic_Workers',    'Domestic Workers',           1.7,  4500,  7500,  12000,  821, 'T', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from domestic worker surveys'),
  ('IN','Security_Services',   'Security Services',          3.2,  8000, 13000,  20000, 1008, 'N', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from private security wage data'),
  ('IN','Auto_Components',     'Auto Components',            5.0, 13000, 22000,  38000,  918, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; ASI auto components'),
  ('IN','Gems_Jewellery',      'Gems & Jewellery',           3.0,  7000, 12000,  20000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from artisan wage data'),
  ('IN','Salt_Farming',        'Salt Farming',               1.6,  4000,  7000,  11000,  530, 'B', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from salt worker surveys'),
  ('IN','Beedi_Manufacturing', 'Beedi Manufacturing',        2.0,  5000,  8500,  13000,  530, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from beedi worker surveys'),
  ('IN','Footwear_Leather',    'Footwear & Leather',         3.2,  7000, 12000,  20000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated from leather/footwear wage data');

-- ── Bangladesh industries ─────────────────────────────────────────────────────
INSERT INTO dwi_industries (country, industry_id, industry_label, lifestyle_score, wage_p25, wage_p50, wage_p75, min_day_wage, isic_code, source) VALUES
  ('BD','IT_Software',         'IT / Software',              9.2, 45000, 75000, 140000, 650, 'J', 'Bangladesh LFS 2024; BASIS survey'),
  ('BD','Finance_Banking',     'Finance & Banking',          8.8, 35000, 60000, 110000, 650, 'K', 'Bangladesh LFS 2024'),
  ('BD','Legal_Consulting',    'Legal & Consulting',         8.0, 30000, 55000, 100000, 600, 'M', 'Estimated from LFS 2024'),
  ('BD','Ecommerce',           'E-Commerce',                 8.5, 28000, 50000,  90000, 600, 'G', 'Estimated from LFS 2024'),
  ('BD','Media_Entertainment', 'Media & Entertainment',      7.0, 18000, 35000,  65000, 520, 'J', 'Estimated from LFS 2024'),
  ('BD','Pharmaceuticals',     'Pharmaceuticals',            7.5, 20000, 38000,  70000, 520, 'C', 'Estimated from LFS 2024'),
  ('BD','Healthcare_Private',  'Healthcare (Private)',       7.8, 18000, 35000,  75000, 520, 'Q', 'Estimated from LFS 2024'),
  ('BD','Government_PSU',      'Government / Public Sector', 6.5, 15000, 28000,  50000, 560, 'O', 'Bangladesh Govt Pay Scale 2015'),
  ('BD','Education_Private',   'Education (Private)',        5.8, 12000, 20000,  38000, 480, 'P', 'Estimated from LFS 2024'),
  ('BD','Manufacturing_Heavy', 'Manufacturing (Heavy)',      5.2, 14000, 22000,  38000, 480, 'C', 'Bangladesh BBS Industrial Survey'),
  ('BD','Electronics_Assembly','Electronics Assembly',       4.8, 12000, 18000,  30000, 440, 'C', 'EPZ wage data 2024'),
  ('BD','Retail_Trade',        'Retail & Trade',             4.5, 10000, 16000,  26000, 400, 'G', 'Estimated from LFS 2024'),
  ('BD','Transport_Logistics', 'Transport & Logistics',      4.2, 11000, 18000,  30000, 400, 'H', 'Estimated from LFS 2024'),
  ('BD','Hospitality',         'Hospitality & Food Services',4.0,  9000, 15000,  25000, 380, 'I', 'Estimated from LFS 2024'),
  ('BD','Manufacturing_Light', 'Manufacturing (Light)',      4.8, 11000, 18000,  30000, 420, 'C', 'Bangladesh BBS Industrial Survey'),
  ('BD','Construction',        'Construction',               3.5,  9000, 15000,  25000, 380, 'F', 'Estimated from LFS 2024'),
  ('BD','Textiles_Garment',    'Textiles & Garments (RMG)', 3.8, 12500, 16000,  22000, 524, 'C', 'Bangladesh Min Wage Board Dec 2023'),
  ('BD','Footwear_Leather',    'Footwear & Leather',         3.2,  7100, 11000,  18000, 273, 'C', 'Leather sector wage board notification'),
  ('BD','Pottery_Handicraft',  'Pottery & Handicraft',       2.5,  6000,  9500,  14000, 280, 'C', 'Estimated — rural informal sector'),
  ('BD','Plantations',         'Plantations (Tea/Coffee)',   2.2,  6500,  9000,  13000, 260, 'A', 'Bangladesh Tea Board wage data'),
  ('BD','Agriculture',         'Agriculture & Farming',      2.0,  5500,  8500,  13000, 250, 'A', 'Bangladesh BBS agricultural wages'),
  ('BD','Fisheries',           'Fisheries',                  2.3,  6000,  9500,  15000, 260, 'A', 'Bangladesh Fisheries Board data');

-- ── Vietnam industries ────────────────────────────────────────────────────────
INSERT INTO dwi_industries (country, industry_id, industry_label, lifestyle_score, wage_p25, wage_p50, wage_p75, min_day_wage, isic_code, source) VALUES
  ('VN','IT_Software',         'IT / Software',              9.2, 12000000, 18000000, 30000000, 204231, 'J', 'GSO Wages Survey 2023; Vietnam Briefing 2024'),
  ('VN','Finance_Banking',     'Finance & Banking',          8.8, 10000000, 16000000, 28000000, 204231, 'K', 'GSO Wages Survey 2023'),
  ('VN','Legal_Consulting',    'Legal & Consulting',         8.0,  9000000, 15000000, 25000000, 180000, 'M', 'Estimated from GSO 2023'),
  ('VN','Ecommerce',           'E-Commerce',                 8.5,  9000000, 15000000, 26000000, 204231, 'G', 'Estimated from GSO 2023'),
  ('VN','Media_Entertainment', 'Media & Entertainment',      7.0,  7000000, 12000000, 20000000, 180000, 'J', 'Estimated from GSO 2023'),
  ('VN','Pharmaceuticals',     'Pharmaceuticals',            7.5,  8000000, 13000000, 22000000, 180000, 'C', 'Estimated from GSO 2023'),
  ('VN','Healthcare_Private',  'Healthcare (Private)',       7.8,  7000000, 13000000, 23000000, 180000, 'Q', 'Estimated from GSO 2023'),
  ('VN','Government_PSU',      'Government / Public Sector', 6.5,  6000000,  9000000, 15000000, 180000, 'O', 'Vietnam Government Pay Scale 2023'),
  ('VN','Education_Private',   'Education (Private)',        5.8,  5000000,  8000000, 14000000, 160000, 'P', 'Estimated from GSO 2023'),
  ('VN','Manufacturing_Heavy', 'Manufacturing (Heavy)',      5.2,  6000000, 10000000, 17000000, 160000, 'C', 'GSO Manufacturing Survey 2023'),
  ('VN','Electronics_Assembly','Electronics Assembly',       4.8,  5500000,  8500000, 14000000, 160000, 'C', 'Samsung/Intel Vietnam wage disclosures'),
  ('VN','Mining',              'Mining',                     4.5,  5500000,  9000000, 15000000, 160000, 'B', 'Estimated from GSO 2023'),
  ('VN','Retail_Trade',        'Retail & Trade',             4.5,  4500000,  7000000, 12000000, 143077, 'G', 'GSO Wages Survey 2023'),
  ('VN','Transport_Logistics', 'Transport & Logistics',      4.2,  5000000,  8000000, 13000000, 143077, 'H', 'GSO Wages Survey 2023'),
  ('VN','Hospitality',         'Hospitality & Food Services',4.0,  4500000,  7000000, 12000000, 143077, 'I', 'GSO Wages Survey 2023'),
  ('VN','Manufacturing_Light', 'Manufacturing (Light)',      4.8,  5000000,  8000000, 13000000, 143077, 'C', 'GSO Manufacturing Survey 2023'),
  ('VN','Construction',        'Construction',               3.5,  4500000,  7000000, 12000000, 143077, 'F', 'Estimated from GSO 2023'),
  ('VN','Textiles_Garment',    'Textiles & Garments (RMG)', 3.8,  5000000,  7500000, 12000000, 143077, 'C', 'ILO Vietnam garment sector report'),
  ('VN','Footwear_Leather',    'Footwear & Leather',         3.2,  4500000,  7000000, 11000000, 132692, 'C', 'ILO Vietnam footwear sector report'),
  ('VN','Plantations',         'Plantations (Tea/Coffee)',   2.2,  3500000,  5500000,  9000000, 125000, 'A', 'Estimated from GSO 2023'),
  ('VN','Agriculture',         'Agriculture & Farming',      2.0,  3000000,  5000000,  8000000, 125000, 'A', 'GSO Agricultural wages 2023'),
  ('VN','Fisheries',           'Fisheries',                  2.3,  3200000,  5500000,  9000000, 125000, 'A', 'Vietnam Fisheries Association data');
