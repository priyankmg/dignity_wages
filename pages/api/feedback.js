// pages/api/feedback.js
// Stores user feedback (thumbs + optional comment) for a DWI result.
// Disagree rows may include a short structured survey. Responses are review
// signals, not automatic model corrections.
// Captures approximate city/region/country and a short browser label.
// Raw IP addresses and full user-agent strings are not stored.
// Device GPS is stored only when the visitor opted in, beside the queried region.
//
// Inserts degrade gracefully if newer columns are not yet migrated in Neon:
//   survey + rent + device + geo + browser → survey + device + geo + browser → survey + geo + browser → geo + browser
//   → geo only → legacy columns only.

import { resolveRequestGeo, browserLabel, isMobileUserAgent } from '../../lib/geo';
import { parseFeedbackSurvey } from '../../lib/feedbackSurvey';

function isMissingColumn(err) {
  return err?.code === '42703' || /column .* does not exist/i.test(err?.message || '');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const body = req.body || {};
  const { session_id, thumbs, comment, industry, region, family_size, dwi_monthly } = body;

  if (!thumbs && !comment?.trim()) {
    return res.status(400).json({ error: 'Provide thumbs rating or a comment.' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(200).json({ ok: true, source: 'no-db' });
  }

  const user_agent = req.headers['user-agent'] || null;
  const browser = browserLabel(user_agent);
  const is_mobile = isMobileUserAgent(user_agent);
  const commentVal = comment?.trim() ?? null;
  const family = family_size ? parseInt(family_size) : null;
  const dwi = dwi_monthly ? parseInt(dwi_monthly) : null;
  const survey = parseFeedbackSurvey(body);

  try {
    const geo = await resolveRequestGeo(req);
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    const attempts = [
      () => sql`
        INSERT INTO dwi_feedback
          (session_id, thumbs, comment, industry, region, family_size, dwi_monthly,
           employment_type, disagree_figures, shown_dlc, shown_legal_min, shown_prevailing,
           suggested_dlc, suggested_legal_min, suggested_prevailing, reported_rent, respondent_situation,
           device_location_opt_in, device_lat, device_lon, device_city, device_region, device_state,
           ip_country, ip_region, ip_city, browser, is_mobile)
        VALUES
          (${session_id ?? null}, ${thumbs ?? null}, ${commentVal},
           ${industry ?? null}, ${region ?? null}, ${family}, ${dwi},
           ${survey.employment_type}, ${survey.disagree_figures},
           ${survey.shown_dlc}, ${survey.shown_legal_min}, ${survey.shown_prevailing},
           ${survey.suggested_dlc}, ${survey.suggested_legal_min}, ${survey.suggested_prevailing},
           ${survey.reported_rent},
           ${survey.respondent_situation}, ${survey.device_location_opt_in},
           ${survey.device_lat}, ${survey.device_lon},
           ${survey.device_city}, ${survey.device_region}, ${survey.device_state},
           ${geo.ip_country ?? null}, ${geo.ip_region ?? null},
           ${geo.ip_city ?? null}, ${browser}, ${is_mobile})
      `,
      () => sql`
        INSERT INTO dwi_feedback
          (session_id, thumbs, comment, industry, region, family_size, dwi_monthly,
           employment_type, disagree_figures, shown_dlc, shown_legal_min, shown_prevailing,
           suggested_dlc, suggested_legal_min, suggested_prevailing, respondent_situation,
           device_location_opt_in, device_lat, device_lon, device_city, device_region, device_state,
           ip_country, ip_region, ip_city, browser, is_mobile)
        VALUES
          (${session_id ?? null}, ${thumbs ?? null}, ${commentVal},
           ${industry ?? null}, ${region ?? null}, ${family}, ${dwi},
           ${survey.employment_type}, ${survey.disagree_figures},
           ${survey.shown_dlc}, ${survey.shown_legal_min}, ${survey.shown_prevailing},
           ${survey.suggested_dlc}, ${survey.suggested_legal_min}, ${survey.suggested_prevailing},
           ${survey.respondent_situation}, ${survey.device_location_opt_in},
           ${survey.device_lat}, ${survey.device_lon},
           ${survey.device_city}, ${survey.device_region}, ${survey.device_state},
           ${geo.ip_country ?? null}, ${geo.ip_region ?? null},
           ${geo.ip_city ?? null}, ${browser}, ${is_mobile})
      `,
      () => sql`
        INSERT INTO dwi_feedback
          (session_id, thumbs, comment, industry, region, family_size, dwi_monthly,
           employment_type, disagree_figures, shown_dlc, shown_legal_min, shown_prevailing,
           suggested_dlc, suggested_legal_min, suggested_prevailing, respondent_situation,
           ip_country, ip_region, ip_city, browser, is_mobile)
        VALUES
          (${session_id ?? null}, ${thumbs ?? null}, ${commentVal},
           ${industry ?? null}, ${region ?? null}, ${family}, ${dwi},
           ${survey.employment_type}, ${survey.disagree_figures},
           ${survey.shown_dlc}, ${survey.shown_legal_min}, ${survey.shown_prevailing},
           ${survey.suggested_dlc}, ${survey.suggested_legal_min}, ${survey.suggested_prevailing},
           ${survey.respondent_situation},
           ${geo.ip_country ?? null}, ${geo.ip_region ?? null},
           ${geo.ip_city ?? null}, ${browser}, ${is_mobile})
      `,
      () => sql`
        INSERT INTO dwi_feedback
          (session_id, thumbs, comment, industry, region, family_size, dwi_monthly,
           ip_country, ip_region, ip_city, browser, is_mobile)
        VALUES
          (${session_id ?? null}, ${thumbs ?? null}, ${commentVal},
           ${industry ?? null}, ${region ?? null}, ${family}, ${dwi},
           ${geo.ip_country ?? null}, ${geo.ip_region ?? null},
           ${geo.ip_city ?? null}, ${browser}, ${is_mobile})
      `,
      () => sql`
        INSERT INTO dwi_feedback
          (session_id, thumbs, comment, industry, region, family_size, dwi_monthly,
           ip_country, ip_region, ip_city)
        VALUES
          (${session_id ?? null}, ${thumbs ?? null}, ${commentVal},
           ${industry ?? null}, ${region ?? null}, ${family}, ${dwi},
           ${geo.ip_country ?? null}, ${geo.ip_region ?? null},
           ${geo.ip_city ?? null})
      `,
      () => sql`
        INSERT INTO dwi_feedback
          (session_id, thumbs, comment, industry, region, family_size, dwi_monthly)
        VALUES
          (${session_id ?? null}, ${thumbs ?? null}, ${commentVal},
           ${industry ?? null}, ${region ?? null}, ${family}, ${dwi})
      `,
    ];

    let lastErr = null;
    for (const attempt of attempts) {
      try {
        await attempt();
        return res.status(200).json({ ok: true, browser });
      } catch (err) {
        lastErr = err;
        if (!isMissingColumn(err)) throw err;
      }
    }
    throw lastErr || new Error('All feedback insert attempts failed');
  } catch (err) {
    console.error('feedback error:', err.message);
    return res.status(500).json({ error: 'Could not save feedback.' });
  }
}
