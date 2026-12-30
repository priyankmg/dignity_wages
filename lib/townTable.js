// lib/townTable.js — server only (the table is about 1 MB; never import it in a page).
// Reads the stored cost table and finds towns by name.

import { TOWN_ROWS } from './data/townCosts.js';
import { haversineKm } from './locationPricing.js';
import { inferRegionFromGeoText, isExactLocationName } from './locations.js';

const CATS = ['food', 'energy', 'housing', 'healthcare', 'transport', 'social', 'leisure'];

export function normTownName(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

const toPairs = (list) => list.map(([city, km]) => ({ city, km }));

function toTown(r) {
  return {
    id: r[0],
    name: r[1],
    state: r[2],
    lat: r[3],
    lon: r[4],
    population: r[5],
    costs: Object.fromEntries(CATS.map((c, i) => [c, r[7][i]])),
    ancillaryIdx: r[8],
    pricing: {
      housingSource: r[9],
      listings: r[10],
      housingFrom: toPairs(r[11]),
      otherFrom: toPairs(r[12]),
      nearMetro: r[13] ? { city: r[13][0], km: r[13][1] } : null,
    },
    confidence: r[14],
  };
}

const byId = new Map(TOWN_ROWS.map((r) => [r[0], r]));
const byName = new Map();  // state|name  → row (a town's main name)
const byAlias = new Map(); // state|alias → row (other spellings and Indian scripts)
const byState = new Map();
for (const r of [...TOWN_ROWS].sort((a, b) => b[5] - a[5])) {
  if (!byState.has(r[2])) byState.set(r[2], []);
  byState.get(r[2]).push({ row: r, name: normTownName(r[1]) });
  const nameKey = `${r[2]}|${normTownName(r[1])}`;
  if (!byName.has(nameKey)) byName.set(nameKey, r);
  for (const alias of r[6] ? r[6].split('|') : []) {
    const key = `${r[2]}|${normTownName(alias)}`;
    if (!byAlias.has(key)) byAlias.set(key, r); // larger town wins a shared alias
  }
}

export function getStoredTown(id) {
  const r = byId.get(id);
  return r ? toTown(r) : null;
}

const middle = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const typicalCache = new Map();

/**
 * Middle cost, line by line, of a state's towns that have no rent listings of
 * their own: a typical small town in that state.
 */
export function typicalTownCosts(state) {
  if (typicalCache.has(state)) return typicalCache.get(state);
  const rows = TOWN_ROWS.filter((r) => r[2] === state && r[9] === 'estimate');
  const out = rows.length ? {
    costs: Object.fromEntries(CATS.map((c, i) => [c, Math.round(middle(rows.map((r) => r[7][i])) / 50) * 50])),
    ancillaryIdx: +middle(rows.map((r) => r[8])).toFixed(3),
    towns: rows.length,
  } : null;
  typicalCache.set(state, out);
  return out;
}

/** Exact name, other spelling, or Indian-script name within one state. */
export function findStoredTown(state, query) {
  const key = `${state}|${normTownName(query)}`;
  const r = byName.get(key) || byAlias.get(key);
  return r ? toTown(r) : null;
}

/** Type-ahead: larger towns first. */
export function searchStoredTowns(state, query, limit = 8) {
  const q = normTownName(query);
  if (q.length < 2) return [];
  const out = [];
  for (const { row, name } of byState.get(state) || []) {
    if (name.startsWith(q)) out.push({ value: row[0], label: row[1] });
    if (out.length === limit) return out;
  }
  const exact = findStoredTown(state, query);
  if (exact && !out.some((t) => t.value === exact.id)) out.push({ value: exact.id, label: exact.name });
  return out;
}

/** Closest stored town in the same state to a point. */
export function nearestStoredTown(state, lat, lon) {
  let best = null;
  for (const { row } of byState.get(state) || []) {
    const km = haversineKm(lat, lon, row[3], row[4]);
    if (!best || km < best.km) best = { id: row[0], km };
  }
  return best;
}

const GPS_TOWN_KM = 15;

/**
 * Region id for a detected place (IP city or device GPS). Picker city if the
 * name matches one, then a town by name, then the closest town to the fix.
 */
export function regionForDetectedPlace(state, cityName, regionName, fix) {
  const picker = inferRegionFromGeoText(state, cityName, regionName);
  if (state === 'Delhi' || (cityName && picker && isExactLocationName(state, picker, cityName))) return picker;
  const named = cityName && findStoredTown(state, cityName);
  if (named) return named.id;
  if (fix) {
    let best = null;
    for (const { row } of byState.get(state) || []) {
      const km = haversineKm(fix.lat, fix.lon, row[3], row[4]);
      if (km <= GPS_TOWN_KM && (!best || km < best.km)) best = { id: row[0], km };
    }
    if (best) return best.id;
  }
  return picker;
}
