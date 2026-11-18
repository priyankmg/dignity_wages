// pages/api/disclaimer.js
// Logs legal-disclaimer accept / deny decisions.
// Always attempts to persist to dwi_disclaimer_ack when DATABASE_URL is set.

import { getClientIp, resolveRequestGeo, parseBrowser, isMobileUserAgent } from '../../lib/geo';
import { DISCLAIMER_VERSION } from '../../lib/disclaimer';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { acknowledgement, lang, session_id, disclaimer_version } = req.body || {};
  const status = acknowledgement === 'denied' ? 'denied' : acknowledgement === 'accepted' ? 'accepted' : null;
  if (!status) {
    return res.status(400).json({ error: 'acknowledgement must be accepted or denied' });
  }

  const ip = getClientIp(req);
  const user_agent = req.headers['user-agent'] || null;
  const browser = parseBrowser(user_agent);
  const is_mobile = isMobileUserAgent(user_agent);
  const ALLOWED_LANGS = new Set(['en', 'hi', 'bn', 'mr', 'te', 'ta', 'gu', 'kn']);
  const langVal = ALLOWED_LANGS.has(lang) ? lang : 'en';
  const version = String(disclaimer_version || DISCLAIMER_VERSION).slice(0, 20);

  if (!process.env.DATABASE_URL) {
    return res.status(200).json({ ok: true, source: 'no-db' });
  }

  try {
    const geo = await resolveRequestGeo(req);
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    await sql`
      INSERT INTO dwi_disclaimer_ack
        (session_id, acknowledgement, disclaimer_version, lang,
         ip_address, ip_country, ip_region, ip_city,
         user_agent, browser, is_mobile)
      VALUES
        (${session_id ?? null}, ${status}, ${version}, ${langVal},
         ${ip}, ${geo.ip_country ?? null}, ${geo.ip_region ?? null}, ${geo.ip_city ?? null},
         ${user_agent}, ${browser}, ${is_mobile})
    `;

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('disclaimer ack error:', err.message);
    // Never block the user UI on logging failure
    return res.status(200).json({ ok: true, source: 'error-suppressed' });
  }
}
