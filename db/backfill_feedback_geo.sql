-- ============================================================
-- Inspect + backfill geo for a feedback session from audit log
-- ============================================================
-- Live /api/feedback did not write IP columns until the feedback-geo
-- PR is merged + redeployed. Audit trail already captures geo, so we
-- can copy it onto matching feedback rows.

-- 1a. Feedback row(s)
SELECT id, session_id, thumbs, ip_address, ip_country, ip_region, ip_city, user_agent, created_at
FROM dwi_feedback
WHERE session_id = '4f2f385f-2137-444d-b248-b8ae8fc1caeb';

-- 1b. Audit rows for same session (should already have IP/geo)
SELECT id, session_id, event_type, ip_address, ip_country, ip_region, ip_city, user_agent, created_at
FROM dwi_audit_log
WHERE session_id = '4f2f385f-2137-444d-b248-b8ae8fc1caeb'
ORDER BY created_at;

-- 2. Backfill this session's feedback from its audit row (prefer query event)
UPDATE dwi_feedback f
SET
  ip_address = a.ip_address,
  ip_country = a.ip_country,
  ip_region  = a.ip_region,
  ip_city    = a.ip_city,
  user_agent = COALESCE(f.user_agent, a.user_agent)
FROM (
  SELECT DISTINCT ON (session_id)
    session_id, ip_address, ip_country, ip_region, ip_city, user_agent
  FROM dwi_audit_log
  WHERE session_id = '4f2f385f-2137-444d-b248-b8ae8fc1caeb'
    AND ip_address IS NOT NULL
  ORDER BY session_id,
           CASE event_type WHEN 'query' THEN 0 WHEN 'session_start' THEN 1 ELSE 2 END,
           created_at DESC
) a
WHERE f.session_id = a.session_id
  AND f.ip_country IS NULL;

-- 3. Confirm
SELECT session_id, thumbs, ip_address, ip_country, ip_region, ip_city, user_agent
FROM dwi_feedback
WHERE session_id = '4f2f385f-2137-444d-b248-b8ae8fc1caeb';
