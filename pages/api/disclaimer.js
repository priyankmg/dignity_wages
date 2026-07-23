// pages/api/disclaimer.js
// Logs Legal Disclaimer decisions to dwi_disclaimer_ack.
// acknowledgement values: 'Acknowledged' | 'Disagreed'
// Also stores session, IP, geo, browser, language, timestamp.

import { getClientIp, resolveRequestGeo, parseBrowser, isMobileUserAgent } from '../../lib/geo';
import { DISCLAIMER_VERSION } from '../../lib/disclaimer';

const DOCUMENT = 'Legal Disclaimer';

function normalizeAck(value) {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'acknowledged' || v === 'accepted' || v === 'accept' || v === 'agree') {
    return 'Acknowledged';
  }
  if (v === 'disagreed' || v === 'denied' || v === 'deny' || v === 'disagree') {
    return 'Disagreed';
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { acknowledgement, lang, session_id, disclaimer_version } = req.body || {};
  const status = normalizeAck(acknowledgement);
  if (!status) {
    return res.status(400).json({ error: 'acknowledgement must be Acknowledged or Disagreed' });
  }

  const ip = getClientIp(req);
  const user_agent = req.headers['user-agent'] || null;
  const browser = parseBrowser(user_agent);
  const is_mobile = isMobileUserAgent(user_agent);
  const langVal = lang === 'hi' ? 'hi' : 'en';
  const version = String(disclaimer_version || DISCLAIMER_VERSION).slice(0, 20);

  if (!process.env.DATABASE_URL) {
    return res.status(200).json({ ok: true, source: 'no-db' });
  }

  try {
    const geo = await resolveRequestGeo(req);
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    // Prefer full insert (with document). Fall back if column not migrated yet.
    try {
      await sql`
        INSERT INTO dwi_disclaimer_ack
          (session_id, document, acknowledgement, disclaimer_version, lang,
           ip_address, ip_country, ip_region, ip_city,
           user_agent, browser, is_mobile)
        VALUES
          (${session_id ?? null}, ${DOCUMENT}, ${status}, ${version}, ${langVal},
           ${ip}, ${geo.ip_country ?? null}, ${geo.ip_region ?? null}, ${geo.ip_city ?? null},
           ${user_agent}, ${browser}, ${is_mobile})
      `;
    } catch (err) {
      if (!/column .* does not exist/i.test(err.message || '') && err.code !== '42703') throw err;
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
    }

    return res.status(200).json({ ok: true, acknowledgement: status, document: DOCUMENT });
  } catch (err) {
    console.error('disclaimer ack error:', err.message);
    // Never block the user UI on logging failure
    return res.status(200).json({ ok: true, source: 'error-suppressed' });
  }
}
