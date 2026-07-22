-- ============================================================
-- HOTFIX: restore DWI lookups after seeding Neon
-- ============================================================
-- Symptom: every /api/dwi call returns
--   "Unknown combination — check country, industry, and region values"
--
-- Cause 1: dwi_base_costs.country was CHAR(3), so 'IN' is stored as
--          'IN ' (trailing space). API looks up baseCosts['IN'] → miss.
-- Cause 2: some UI industries (Beedi, Brick kiln, …) were never seeded.
--
-- Run this once in the Neon SQL Editor. Safe to re-run.
-- Also merge + deploy PR #3 (code trim + fallback merge) for a durable fix.
-- ============================================================

-- 1. Fix CHAR padding — alter + trim in one step (TRIM alone on CHAR(3)
--    is a no-op because Postgres re-pads on write)
ALTER TABLE dwi_base_costs
  ALTER COLUMN country TYPE VARCHAR(2)
  USING TRIM(country);

UPDATE dwi_regions
SET country   = TRIM(country),
    region_id = TRIM(region_id),
    tier      = TRIM(tier),
    currency  = TRIM(currency);

UPDATE dwi_industries
SET country     = TRIM(country),
    industry_id = TRIM(industry_id);

UPDATE dwi_tier_multipliers
SET tier = TRIM(tier);

-- 2. Seed India industries the UI exposes that older schema.sql omitted
INSERT INTO dwi_industries
  (country, industry_id, industry_label, lifestyle_score, wage_p25, wage_p50, wage_p75, min_day_wage, isic_code, effective_date, source)
SELECT v.*
FROM (VALUES
  ('IN','Aquaculture_Seafood', 'Aquaculture & Seafood',      2.1::numeric,  5500::numeric,  9500::numeric, 15000::numeric,  530::numeric, 'A', '2026-04-01'::date, 'CLC VDA Order Apr 2026; estimated'),
  ('IN','Brick_Kiln',          'Brick Kiln',                 1.8,  5000,  8000, 13000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated'),
  ('IN','Domestic_Workers',    'Domestic Workers',           1.7,  4500,  7500, 12000,  821, 'T', '2026-04-01', 'CLC VDA Order Apr 2026; estimated'),
  ('IN','Security_Services',   'Security Services',          3.2,  8000, 13000, 20000, 1008, 'N', '2026-04-01', 'CLC VDA Order Apr 2026; estimated'),
  ('IN','Auto_Components',     'Auto Components',            5.0, 13000, 22000, 38000,  918, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; ASI'),
  ('IN','Gems_Jewellery',      'Gems & Jewellery',           3.0,  7000, 12000, 20000,  821, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated'),
  ('IN','Salt_Farming',        'Salt Farming',               1.6,  4000,  7000, 11000,  530, 'B', '2026-04-01', 'CLC VDA Order Apr 2026; estimated'),
  ('IN','Beedi_Manufacturing', 'Beedi Manufacturing',        2.0,  5000,  8500, 13000,  530, 'C', '2026-04-01', 'CLC VDA Order Apr 2026; estimated')
) AS v(country, industry_id, industry_label, lifestyle_score, wage_p25, wage_p50, wage_p75, min_day_wage, isic_code, effective_date, source)
WHERE NOT EXISTS (
  SELECT 1 FROM dwi_industries i
  WHERE TRIM(i.country) = v.country AND TRIM(i.industry_id) = v.industry_id
);

-- 3. Sanity checks
SELECT country, length(country) AS len, food FROM dwi_base_costs ORDER BY country;
SELECT industry_id FROM dwi_industries WHERE TRIM(country)='IN' AND industry_id LIKE '%Beedi%';
