-- ============================================================
-- One-time fix for existing Neon DBs
-- ============================================================
-- dwi_base_costs.country was declared CHAR(3). Postgres pads
-- 'IN' to 'IN ' (trailing space), which broke API lookups
-- keyed on 'IN' and surfaced as:
--   "Unknown combination — check country, industry, and region values"
--
-- Run this once in the Neon SQL Editor after deploying the
-- API trim fix. Safe to re-run.
-- ============================================================

-- 1. Trim padded country codes in place
UPDATE dwi_base_costs
SET country = TRIM(country)
WHERE country <> TRIM(country);

UPDATE dwi_regions
SET country = TRIM(country),
    region_id = TRIM(region_id),
    tier = TRIM(tier),
    currency = TRIM(currency)
WHERE country <> TRIM(country)
   OR region_id <> TRIM(region_id)
   OR tier <> TRIM(tier)
   OR currency <> TRIM(currency);

UPDATE dwi_industries
SET country = TRIM(country),
    industry_id = TRIM(industry_id)
WHERE country <> TRIM(country)
   OR industry_id <> TRIM(industry_id);

UPDATE dwi_tier_multipliers
SET tier = TRIM(tier)
WHERE tier <> TRIM(tier);

-- 2. Widen base_costs.country so new inserts are not re-padded
ALTER TABLE dwi_base_costs
  ALTER COLUMN country TYPE VARCHAR(2);

-- 3. Sanity check — should return IN / BD / VN with no trailing spaces
SELECT country, length(country) AS len, food
FROM dwi_base_costs
ORDER BY country;
