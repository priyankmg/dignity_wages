// Forward / search geocoding via OpenStreetMap Nominatim (India).

import { inferStateFromGeoText, STATES_IN } from './locations.js';

export const NOMINATIM_UA =
  'DignityWageIndex/1.0 (https://dignity-wages.vercel.app; dignity wage research)';

function normName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[&,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function searchPlacesInIndia(query, stateValue) {
  const stateLabel = STATES_IN.find((s) => s.value === stateValue)?.label || stateValue;
  const q = `${query}, ${stateLabel}, India`;
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', q);
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('countrycodes', 'in');
  url.searchParams.set('limit', '6');

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': NOMINATIM_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error('geocode_unavailable');
  const rows = await res.json();
  if (!Array.isArray(rows) || !rows.length) return [];

  return rows
    .filter((r) => r.lat && r.lon)
    .map((r) => {
      const addr = r.address || {};
      const stateName = addr.state || addr.region;
      const cityLabel =
        addr.city || addr.town || addr.village || addr.municipality || addr.county || r.name;
      const inferredState = inferStateFromGeoText(stateName, cityLabel);
      return {
        lat: parseFloat(r.lat),
        lon: parseFloat(r.lon),
        displayName: r.display_name,
        cityLabel: cityLabel || query,
        stateInferred: inferredState,
        type: r.type,
        importance: r.importance || 0,
      };
    });
}

export function pickBestPlace(places, stateValue, query) {
  const nq = normName(query);
  if (!places.length) return null;

  const inState = places.filter((p) => p.stateInferred === stateValue);
  const pool = inState.length ? inState : places;

  const exact = pool.find(
    (p) => normName(p.cityLabel) === nq || normName(p.cityLabel).startsWith(nq),
  );
  if (exact) return exact;

  pool.sort((a, b) => (b.importance || 0) - (a.importance || 0));
  return pool[0];
}

export function matchNumbeoCityKey(cityLabel, query, numbeoKeys) {
  const nq = normName(query);
  const nc = normName(cityLabel);
  for (const key of numbeoKeys) {
    const nk = normName(key);
    if (nk === nq || nk === nc || nc.includes(nk) || nk.includes(nq)) return key;
  }
  const aliases = {
    bengaluru: 'Bangalore',
    bombay: 'Mumbai',
    gurugram: 'Gurgaon',
    nasik: 'Nashik',
    calcutta: 'Kolkata',
    madras: 'Chennai',
    trivandrum: 'Thiruvananthapuram',
    cochin: 'Kochi',
  };
  for (const [alias, key] of Object.entries(aliases)) {
    if ((nq.includes(alias) || nc.includes(alias)) && numbeoKeys.includes(key)) return key;
  }
  return null;
}