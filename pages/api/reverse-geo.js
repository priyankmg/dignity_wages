// POST /api/reverse-geo — map device GPS to state + region picker ids.

import { inferStateFromGeoText, STATES_IN } from '../../lib/locations.js';
import { regionForDetectedPlace } from '../../lib/townTable.js';

const UA = 'DignityWageIndex/1.0 (https://www.dignitywageindex.com; dignity wage research)';

function inIndia(lat, lon) {
  return lat >= 6 && lat <= 38 && lon >= 67 && lon <= 98;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { lat, lon } = req.body || {};
  const latitude = Number(lat);
  const longitude = Number(lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return res.status(400).json({ error: 'lat and lon required' });
  }
  if (!inIndia(latitude, longitude)) {
    return res.status(200).json({ ok: false, reason: 'outside_india' });
  }

  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(latitude));
    url.searchParams.set('lon', String(longitude));
    url.searchParams.set('format', 'json');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('zoom', '10');

    const nom = await fetch(url.toString(), {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!nom.ok) return res.status(502).json({ error: 'geocode_unavailable' });

    const data = await nom.json();
    const addr = data.address || {};
    const regionName = addr.state || addr.region || addr.state_district;
    const cityName =
      addr.city || addr.town || addr.village || addr.suburb || addr.county || addr.state_district;

    const state = inferStateFromGeoText(regionName, cityName);
    if (!state) {
      return res.status(200).json({
        ok: false,
        reason: 'unknown',
        displayName: data.display_name,
      });
    }

    const region = regionForDetectedPlace(state, cityName, regionName, { lat: latitude, lon: longitude });
    const stateLabel = STATES_IN.find((s) => s.value === state)?.label ?? state;

    return res.status(200).json({
      ok: true,
      state,
      stateLabel,
      region,
      cityLabel: cityName || stateLabel,
      confidence: 'high',
      source: 'gps',
    });
  } catch {
    return res.status(502).json({ error: 'geocode_failed' });
  }
}