// GET /api/geo-hint — coarse state/city suggestion from IP (no GPS).

import { resolveRequestGeo } from '../../lib/geo.js';
import { inferStateFromGeoText, STATES_IN } from '../../lib/locations.js';
import { regionForDetectedPlace } from '../../lib/townTable.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const geo = await resolveRequestGeo(req);
  if (geo.ip_country && geo.ip_country !== 'IN' && geo.ip_country !== 'India') {
    return res.status(200).json({ ok: false, reason: 'outside_india' });
  }

  const state = inferStateFromGeoText(geo.ip_region, geo.ip_city);
  if (!state) {
    return res.status(200).json({
      ok: false,
      reason: 'unknown',
      ip_region: geo.ip_region,
      ip_city: geo.ip_city,
    });
  }

  const region = regionForDetectedPlace(state, geo.ip_city, geo.ip_region);
  const stateLabel = STATES_IN.find((s) => s.value === state)?.label ?? state;

  return res.status(200).json({
    ok: true,
    state,
    stateLabel,
    region,
    cityLabel: geo.ip_city || stateLabel,
    confidence: geo.ip_city ? 'medium' : 'low',
    source: 'ip',
  });
}