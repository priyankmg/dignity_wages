// pages/api/feedback.js
// Stores user feedback (thumbs + optional comment) for a DWI result.
// Also captures client IP + coarse geolocation (city/region/country),
// raw user-agent, and a parsed browser name (Safari ≠ Mozilla).
// Associated with the query that produced it (industry, region, family_size, dwi_monthly).

import { getClientIp, resolveRequestGeo, parseBrowser, isMobileUserAgent } from '../../lib/geo';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { session_id, thumbs, comment, industry, region, family_size, dwi_monthly } = req.body || {};

  if (!thumbs && !comment?.trim()) {
    return res.status(400).json({ error: 'Provide thumbs rating or a comment.' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(200).json({ ok: true, source: 'no-db' });
  }

  const ip = getClientIp(req);
  const user_agent = req.headers['user-agent'] || null;
  const browser = parseBrowser(user_agent);
  const is_mobile = isMobileUserAgent(user_agent);

  try {
    // Vercel geo headers first (reliable on mobile); ip-api.com as fallback
    const geo = await resolveRequestGeo(req);
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    await sql`
      INSERT INTO dwi_feedback
        (session_id, thumbs, comment, industry, region, family_size, dwi_monthly,
         ip_address, ip_country, ip_region, ip_city, user_agent, browser, is_mobile)
      VALUES
        (${session_id ?? null}, ${thumbs ?? null}, ${comment?.trim() ?? null},
         ${industry ?? null}, ${region ?? null},
         ${family_size ? parseInt(family_size) : null},
         ${dwi_monthly ? parseInt(dwi_monthly) : null},
         ${ip}, ${geo.ip_country ?? null}, ${geo.ip_region ?? null},
         ${geo.ip_city ?? null}, ${user_agent}, ${browser}, ${is_mobile})
    `;

    return res.status(200).json({ ok: true, browser });
  } catch (err) {
    console.error('feedback error:', err.message);
    return res.status(500).json({ error: 'Could not save feedback.' });
  }
}
