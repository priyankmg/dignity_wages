// POST /api/resolve-city — verify typed city via Nominatim, return picker or dynamic region id.

import { resolveCityOnline } from '../../lib/resolveCity.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { state, query } = req.body || {};
  if (!state || !String(query || '').trim()) {
    return res.status(400).json({ ok: false, code: 'missing_input', error: 'state and query required' });
  }

  try {
    const out = await resolveCityOnline({ state, query: String(query).trim() });
    const status = out.ok ? 200 : out.code === 'geocode_unavailable' ? 502 : 200;
    return res.status(status).json(out);
  } catch {
    return res.status(502).json({
      ok: false,
      code: 'geocode_failed',
      error: 'City lookup failed. Try again or pick from the list.',
    });
  }
}