// pages/api/feedback.js
// Stores user feedback (thumbs + optional comment) for a DWI result.
// Captures approximate city/region/country and a short browser label.
// Raw IP addresses and full user-agent strings are not stored.
//
// Inserts degrade gracefully if newer columns are not yet migrated in Neon:
//   geo + browser → geo only → legacy columns only.

import { resolveRequestGeo, browserLabel, isMobileUserAgent } from '../../lib/geo';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { session_id, thumbs, comment, industry, region, family_size, dwi_monthly } = req.body || {};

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

  try {
    const geo = await resolveRequestGeo(req);
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    const attempts = [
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
        if (err?.code !== '42703' && !/column .* does not exist/i.test(err?.message || '')) {
          throw err;
        }
      }
    }
    throw lastErr || new Error('All feedback insert attempts failed');
  } catch (err) {
    console.error('feedback error:', err.message);
    return res.status(500).json({ error: 'Could not save feedback.' });
  }
}
