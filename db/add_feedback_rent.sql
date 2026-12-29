-- ============================================================
-- Add the reported one-room rent to dwi_feedback.
-- Run once in the Neon SQL Editor. Safe to re-run; additive only.
-- Feedback still saves before this is run, without the rent.
-- ============================================================

ALTER TABLE dwi_feedback
  ADD COLUMN IF NOT EXISTS reported_rent INTEGER;

-- Towns worth reviewing: three or more people reported a rent.
-- After checking the reports, add them to data/rents.csv and run
--   node scripts/build-location-costs.mjs
SELECT region,
       COUNT(*)                                                    AS reports,
       PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY reported_rent) AS median_rent,
       MIN(reported_rent) AS lowest, MAX(reported_rent) AS highest,
       MAX(created_at)    AS latest
FROM dwi_feedback
WHERE reported_rent IS NOT NULL
GROUP BY region
HAVING COUNT(*) >= 3
ORDER BY reports DESC;
