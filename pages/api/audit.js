// pages/api/audit.js
// Internal audit trail — not exposed in the UI.
// Logs: session start/end, query parameters, IP address + geolocation.
// Client calls this from pages/index.js on mount and on each DWI query.

import { getClientIp, resolveRequestGeo, parseBrowser, isMobileUserAgent } from '../../lib/geo';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { session_id, event_type, industry, region, family_size, session_started_at } = req.body || {};

  if (!session_id || !event_type) return res.status(400).json({ error: 'session_id and event_type required' });

  const ip = getClientIp(req);
  const user_agent = req.headers['user-agent'] || null;
  const browser = parseBrowser(user_agent);
  const is_mobile = isMobileUserAgent(user_agent);

  if (!process.env.DATABASE_URL) {
    // No DB configured — silently succeed so the UI is unaffected
    return res.status(200).json({ ok: true, source: 'no-db' });
  }

  try {
    const geo = await resolveRequestGeo(req);

    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    await sql`
      INSERT INTO dwi_audit_log
        (session_id, event_type, ip_address, ip_country, ip_region, ip_city,
         industry, region, family_size, user_agent, browser, is_mobile, session_started_at)
      VALUES
        (${session_id}, ${event_type}, ${ip}, ${geo.ip_country ?? null},
         ${geo.ip_region ?? null}, ${geo.ip_city ?? null},
         ${industry ?? null}, ${region ?? null},
         ${family_size ? parseInt(family_size) : null},
         ${user_agent}, ${browser}, ${is_mobile}, ${session_started_at ?? null})
    `;

    return res.status(200).json({ ok: true });
  } catch (err) {
    // Never let audit failures surface to the user
    console.error('audit log error:', err.message);
    return res.status(200).json({ ok: true, source: 'error-suppressed' });
  }
}
