// scripts/test-city-lookup.mjs — run: node scripts/test-city-lookup.mjs
// Uses a fake geocoder reply, so it needs no network.
import { resolveCityOnline } from '../lib/resolveCity.js';
import { resolveLocationBasket, CITY_COSTS } from '../lib/cityCosts.js';
import { LOCATIONS_BY_STATE, findLocationAcrossStates, inferStateFromGeoText } from '../lib/locations.js';
import { HUB_CITIES } from '../lib/hubCities.js';

const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const reply = (city, state, lat, lon) => {
  globalThis.fetch = async () => ({ ok: true, json: async () => [
    { lat: String(lat), lon: String(lon), display_name: city, address: { city, state }, importance: 0.5 },
  ] });
};

const never = async () => { throw new Error('geocoder should not be called'); };

// 1. A town in the stored table resolves without the geocoder, by any spelling.
globalThis.fetch = never;
let r;
for (const [st, q, want] of [
  ['Tamil_Nadu', 'Dindigul', 'Town_Tamil_Nadu_Dindigul'],
  ['Karnataka', 'udupi', 'Town_Karnataka_Udupi'],
  ['Karnataka', 'Mysore', 'Town_Karnataka_Mysore'],
  ['Karnataka', 'Mysuru', 'Town_Karnataka_Mysore'],
  ['Telangana', 'Secunderabad', 'Hyderabad'],
  ['Delhi', 'Jaitpur', 'Delhi'],
  ['Delhi', 'Johripur', 'Delhi'],
  ['Tamil_Nadu', 'Madras', 'Chennai'],
  ['Karnataka', 'ಉಡುಪಿ', 'Town_Karnataka_Udupi'],
  ['Maharashtra', 'Thane', 'Town_Maharashtra_Thane'],
  ['Maharashtra', 'Chandrapur', 'Town_Maharashtra_Chandrapur'],
]) {
  r = await resolveCityOnline({ state: st, query: q });
  assert(r.ok && r.region === want, `${q} -> ${JSON.stringify(r)}`);
}

// 1b. A place outside the table is geocoded and priced from two cities.
reply('Aldona', 'Goa', 15.5937, 73.8737);
r = await resolveCityOnline({ state: 'Goa', query: 'Zzaldona' });
assert(r.ok && r.region === 'Dyn_Goa_Aldona', JSON.stringify(r));
assert(resolveLocationBasket(r.region).wageIdx === resolveLocationBasket('Goa').wageIdx, 'wages follow the state');

// 2. A name that merely contains another city's name must not borrow its prices.
for (const [city, st, label, lat, lon, wrong] of [
  ['Visakhapatnam', 'Andhra_Pradesh', 'Andhra Pradesh', 17.6868, 83.2185, 'Patna'],
  ['Goalpara', 'Assam', 'Assam', 26.1766, 90.6264, 'Goa'],
  ['Suratgarh', 'Rajasthan', 'Rajasthan', 29.3190, 73.8990, 'Surat'],
  ['Jagraon', 'Punjab', 'Punjab', 30.7870, 75.4730, 'Agra'],
]) {
  reply(city, label, lat, lon);
  r = await resolveCityOnline({ state: st, query: city });
  assert(r.ok && r.region !== wrong && r.region.startsWith('Town_'), `${city} matched ${wrong}: ${JSON.stringify(r)}`);
}

// 3. Every hub is in the picker, has a cost basket, and never acts as a price source.
for (const [key, h] of Object.entries(HUB_CITIES)) {
  assert(LOCATIONS_BY_STATE[h.state].cities.some((c) => c.value === key), `${key} not in picker`);
  const b = resolveLocationBasket(key);
  assert(b?.food > 0 && b.housing > 0 && b.parentState === h.state, `${key} basket`);
  assert(!CITY_COSTS[key], `${key} must not be a price source`);
  assert(b.sourceMeta.otherFrom.length >= 1 && b.confidence !== 'high', `${key} confidence exceeds its source`);
}

// 4. Common alternate spellings resolve without the geocoder.
globalThis.fetch = never;
for (const [st, q, want] of [
  ['Tamil_Nadu', 'Tirupur', 'Tiruppur'], ['Tamil_Nadu', 'Shivakasi', 'Sivakasi'], ['Uttar_Pradesh', 'Banaras', 'Varanasi'],
]) {
  r = await resolveCityOnline({ state: st, query: q });
  assert(r.ok && r.region === want, `${q} -> ${JSON.stringify(r)}`);
}
// 5. A longer name that merely contains another city must not jump states.
for (const q of ['Visakhapatnam', 'Goalpara', 'Suratgarh', 'Jagraon']) {
  const cross = findLocationAcrossStates(q);
  assert(!cross, `${q} falsely matched ${JSON.stringify(cross)}`);
}
assert(findLocationAcrossStates('Patna')?.region === 'Patna', 'Patna should still resolve');
assert(findLocationAcrossStates('Goa')?.state === 'Goa', 'Goa should still resolve');
assert(inferStateFromGeoText('', 'Visakhapatnam') !== 'Bihar', 'Visakhapatnam must not infer Bihar');
assert(inferStateFromGeoText('', 'Goalpara') !== 'Goa', 'Goalpara must not infer Goa');
assert(inferStateFromGeoText('Andhra Pradesh', 'Visakhapatnam') === 'Andhra_Pradesh', 'Andhra Pradesh still infers');

console.log('All city-lookup checks passed.');

// 5. A listed city found through another script must give the listed entry, not a new estimate.
reply('Tiruppur', 'Tamil Nadu', 10.9, 77.5);
r = await resolveCityOnline({ state: 'Tamil_Nadu', query: 'திருப்பூர்' });
assert(r.ok && r.region === 'Tiruppur', `Tamil-script Tiruppur -> ${JSON.stringify(r)}`);
console.log('Other-script lookup check passed.');
