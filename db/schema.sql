-- ============================================================
-- Dignity Wage Index — Database Schema
-- Target: Neon Postgres (via Vercel Marketplace)
-- Run this once in the Neon SQL editor after provisioning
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
  country         CHAR(3)        NOT NULL,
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
INSERT INTO dwi_regions (country, region_id, region_label, tier, min_wage_monthly, cost_index, currency, source) VALUES
  ('IN','Delhi',            'Delhi (NCT)',        'metro', 17494, 1.00, 'INR', 'Delhi Labour Dept notification 2024'),
  ('IN','Maharashtra',      'Maharashtra',        'metro', 16000, 0.97, 'INR', 'Maharashtra Govt notification 2024'),
  ('IN','Karnataka',        'Karnataka',          'metro', 16000, 0.96, 'INR', 'Karnataka Labour Dept 2024'),
  ('IN','Tamil_Nadu',       'Tamil Nadu',         'metro', 13000, 0.88, 'INR', 'Tamil Nadu Govt 2024'),
  ('IN','Telangana',        'Telangana',          'metro', 14000, 0.90, 'INR', 'Telangana Govt 2024'),
  ('IN','Gujarat',          'Gujarat',            'tier1', 12000, 0.82, 'INR', 'Gujarat Govt 2024'),
  ('IN','Haryana',          'Haryana',            'tier1', 12500, 0.83, 'INR', 'Haryana Govt 2024'),
  ('IN','Punjab',           'Punjab',             'tier1', 11000, 0.80, 'INR', 'Punjab Govt 2024'),
  ('IN','Kerala',           'Kerala',             'tier1', 13500, 0.85, 'INR', 'Kerala Govt 2024'),
  ('IN','Andhra_Pradesh',   'Andhra Pradesh',     'tier1', 11500, 0.81, 'INR', 'AP Govt 2024'),
  ('IN','West_Bengal',      'West Bengal',        'tier1', 10000, 0.78, 'INR', 'WB Govt 2024'),
  ('IN','Rajasthan',        'Rajasthan',          'tier1',  9500, 0.72, 'INR', 'Rajasthan Govt 2024'),
  ('IN','Madhya_Pradesh',   'Madhya Pradesh',     'tier1',  9000, 0.70, 'INR', 'MP Govt 2024'),
  ('IN','Uttar_Pradesh',    'Uttar Pradesh',      'tier2',  8500, 0.65, 'INR', 'UP Govt 2024'),
  ('IN','Himachal_Pradesh', 'Himachal Pradesh',   'tier2',  9000, 0.68, 'INR', 'HP Govt 2024'),
  ('IN','Odisha',           'Odisha',             'tier2',  8000, 0.62, 'INR', 'Odisha Govt 2024'),
  ('IN','Chhattisgarh',     'Chhattisgarh',       'tier2',  8000, 0.61, 'INR', 'CG Govt 2024'),
  ('IN','Assam',            'Assam',              'tier2',  7500, 0.58, 'INR', 'Assam Govt 2024'),
  ('IN','Jharkhand',        'Jharkhand',          'tier2',  7500, 0.60, 'INR', 'Jharkhand Govt 2024'),
  ('IN','Bihar',            'Bihar',              'tier3',  6900, 0.52, 'INR', 'Bihar Govt 2024');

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
INSERT INTO dwi_industries (country, industry_id, industry_label, lifestyle_score, wage_p25, wage_p50, wage_p75, min_day_wage, isic_code, source) VALUES
  ('IN','IT_Software',         'IT / Software',              9.2, 45000, 75000, 130000, 954,  'J', 'Labour Bureau WRI; aggregated salary surveys 2024'),
  ('IN','Finance_Banking',     'Finance & Banking',          8.8, 32000, 60000, 100000, 954,  'K', 'Labour Bureau WRI 2024'),
  ('IN','Legal_Consulting',    'Legal & Consulting',         8.0, 30000, 60000, 120000, 954,  'M', 'Aggregated survey 2024'),
  ('IN','Ecommerce',           'E-Commerce',                 8.5, 30000, 55000, 100000, 954,  'G', 'Aggregated survey 2024'),
  ('IN','Media_Entertainment', 'Media & Entertainment',      7.0, 20000, 40000,  80000, 868,  'J', 'Aggregated survey 2024'),
  ('IN','Pharmaceuticals',     'Pharmaceuticals',            7.5, 25000, 45000,  80000, 868,  'C', 'Labour Bureau WRI 2024'),
  ('IN','Healthcare_Private',  'Healthcare (Private)',       7.8, 22000, 45000,  90000, 868,  'Q', 'Aggregated survey 2024'),
  ('IN','Government_PSU',      'Government / PSU',           6.5, 20000, 35000,  60000, 954,  'O', '7th Pay Commission baseline'),
  ('IN','Education_Private',   'Education (Private)',        5.8, 12000, 22000,  40000, 868,  'P', 'Aggregated survey 2024'),
  ('IN','Manufacturing_Heavy', 'Manufacturing (Heavy)',      5.2, 15000, 25000,  45000, 868,  'C', 'ASI 2022-23'),
  ('IN','Mining',              'Mining',                     4.5, 14000, 24000,  40000, 868,  'B', 'Labour Bureau WRI 2024'),
  ('IN','Retail_Trade',        'Retail & Trade',             4.5, 10000, 18000,  28000, 783,  'G', 'Aggregated survey 2024'),
  ('IN','Transport_Logistics', 'Transport & Logistics',      4.2, 12000, 20000,  35000, 783,  'H', 'Aggregated survey 2024'),
  ('IN','Hospitality',         'Hospitality & Food Services',4.0,  9000, 16000,  28000, 783,  'I', 'Aggregated survey 2024'),
  ('IN','Manufacturing_Light', 'Manufacturing (Light)',      4.8, 12000, 20000,  35000, 783,  'C', 'ASI 2022-23'),
  ('IN','Construction',        'Construction',               3.5, 10000, 18000,  30000, 783,  'F', 'Labour Bureau WRI 2024'),
  ('IN','Textiles_Garment',    'Textiles & Garments',        3.8,  8000, 14000,  22000, 783,  'C', 'Labour Bureau WRI 2024'),
  ('IN','Pottery_Handicraft',  'Pottery & Handicraft',       2.5,  6500, 11000,  16000, 783,  'C', 'Estimated from rural wage data'),
  ('IN','Plantations',         'Plantations (Tea/Coffee)',   2.2,  6000, 10000,  15000, 783,  'A', 'Labour Bureau plantation surveys'),
  ('IN','Agriculture',         'Agriculture & Farming',      2.0,  5500,  9000,  14000, 783,  'A', 'Labour Bureau rural wages 2024');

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
