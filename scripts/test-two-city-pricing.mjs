// scripts/test-two-city-pricing.mjs — run: node scripts/test-two-city-pricing.mjs
// Rules of spec v2.2: own rent, blend, estimate, town reduction, metro rule, wages by state.
import {
  PRICING, priceHousing, priceOtherCosts, rentToHousing, round50,
} from '../lib/locationPricing.js';
import {
  CITY_COSTS, CITY_WAGE_IDX, COST_CATS, DELHI_BASE, REGION_WAGE_IDX,
  parentStateOf, priceTown, resolveLocationBasket, wageIdxForState,
} from '../lib/cityCosts.js';
import { RENT_PLACES } from '../lib/data/rentPlaces.js';
import { TOWN_ROWS } from '../lib/data/townCosts.js';
import { resolveWageFloor } from '../lib/wageFloor.js';
import { STATES_IN } from '../lib/locations.js';
import { UI, tl } from '../lib/i18n.js';

const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const place = (id, lat, lon, listings, medianRent, extra = {}) => ({
  id, lat, lon, listings, medianRent, hold: null, metro: false, core: false, satellite: false, ...extra,
});
// One degree of latitude is 111.19 km on this sphere.
const km = (d) => d / 111.19;

// A small made-up map: two ready cities north and south of the origin, one metro far away.
const map = [
  place('North', 20 + km(90), 75, 10, 9000, { core: true }),
  place('South', 20 - km(190), 75, 10, 6000, { core: true }),
  place('Metro', 20, 75 + 5, 10, 30000, { core: true, metro: true }),
];
const at = { lat: 20, lon: 75 };
const w = [1 / 100 ** 2, 1 / 200 ** 2];
const mean = (w[0] * rentToHousing(9000) + w[1] * rentToHousing(6000)) / (w[0] + w[1]);

// 1. Delhi's own median gives the Delhi line, so nothing is rescaled.
assert(rentToHousing(PRICING.DELHI_MEDIAN_RENT) === DELHI_BASE.housing, 'Delhi anchor');

// 2. No listings: both cities count, nearer one more, then 15% off for a town.
let h = priceHousing(at, map);
assert(h.source === 'estimate' && h.neighbours.map((n) => n.city).join() === 'North,South', JSON.stringify(h));
assert(h.housing === round50(mean * 0.85), `estimate ${h.housing}`);

// 3. The metro is never a neighbour for a distant town, even when it is closer.
h = priceHousing({ lat: 20, lon: 78 }, map);
assert(!h.neighbours.some((n) => n.city === 'Metro'), 'metro skipped');

// 4. Within 40 km of the metro: average with and without it, no 15% cut.
h = priceHousing({ lat: 20, lon: 80 - 0.2 }, map);
assert(h.nearMetro?.city === 'Metro' && h.neighbours[0].city === 'Metro', JSON.stringify(h));
assert(h.housing > rentToHousing(9000) && h.housing < rentToHousing(30000), `near metro ${h.housing}`);

// 5. One to seven listings: own share n / (n + 2).
for (const n of [1, 3, 7]) {
  h = priceHousing(at, [...map, place('Town', 20, 75, n, 5000)]);
  const want = (n * rentToHousing(5000) + 2 * mean * 0.85) / (n + 2);
  assert(h.source === 'blend' && h.listings === n && h.housing === round50(want), `blend n=${n}: ${h.housing} vs ${want}`);
}

// 6. Eight or more: own rent only. A held place is treated as having none.
h = priceHousing(at, [...map, place('Town', 20, 75, 8, 5000)]);
assert(h.source === 'own' && h.housing === round50(rentToHousing(5000)), JSON.stringify(h));
h = priceHousing(at, [...map, place('Town', 20, 75, 20, 5000, { hold: 'furnished' })]);
assert(h.source === 'estimate', 'held rents are not used');

// 7. The 97 listed cities get no 15% cut; nor does any satellite act as a neighbour.
h = priceHousing(at, [...map, place('City', 20, 75, 0, null, { core: true })]);
assert(h.housing === round50(mean), 'listed city keeps the full estimate');
h = priceHousing(at, [...map, place('Suburb', 20 + km(50), 75, 12, 25000, { satellite: true })]);
assert(!h.neighbours.some((n) => n.city === 'Suburb'), 'satellite skipped');

// 7b. Five listings are enough to price the towns around a city; four are not, unless it is flagged.
const near = (n, extra) => priceHousing(at, [...map, place('Near', 20 + km(30), 75, n, 5000, extra)]).neighbours.map((x) => x.city);
assert(near(5).includes('Near') && !near(4).includes('Near'), 'neighbour bar');
assert(near(4, { neighbour: true }).includes('Near'), 'flagged city can be a neighbour');
assert(!near(9, { hold: 'furnished' }).includes('Near'), 'held city is never a neighbour');

// 7c. A place searched without finding a rent does not hide the one next door.
h = priceHousing(at, [...map, place('Empty', 20, 75, 0, null), place('NextDoor', 20 + km(4), 75, 2, 5000)]);
assert(h.source === 'blend' && h.listings === 2, `next door ${JSON.stringify(h)}`);

// 8. Other costs: two nearest base cities, no distance discount, own basket on the spot.
const base = [
  { id: 'A', lat: 20 + km(90), lon: 75, basket: { food: 4000, ancillaryIdx: 0.8 } },
  { id: 'B', lat: 20 - km(90), lon: 75, basket: { food: 5000, ancillaryIdx: 1 } },
  { id: 'C', lat: 30, lon: 75, basket: { food: 9000, ancillaryIdx: 2 } },
];
let o = priceOtherCosts(at, base, ['food']);
assert(o.costs.food === 4500 && o.ancillaryIdx === 0.9 && o.neighbours.length === 2, JSON.stringify(o));
o = priceOtherCosts({ lat: base[0].lat, lon: 75 }, base, ['food']);
assert(o.costs.food === 4000 && o.neighbours.length === 1, 'base city uses its own costs');

// 9. Every stored town is complete, matches a fresh calculation, and takes wages from its own state.
const states = new Set(STATES_IN.map((s) => s.value));
const ids = new Set(RENT_PLACES.map((p) => p.id));
let checked = 0;
for (const r of TOWN_ROWS) {
  const [id, , state, lat, lon] = r;
  assert(states.has(state) && parentStateOf(id) === state, `${id} state`);
  assert(id.length <= 50, `${id} does not fit the region column`);
  const b = resolveLocationBasket(id);
  for (const c of COST_CATS) assert(b[c] > 0, `${id} ${c}`);
  assert(b.wageIdx === wageIdxForState(state) && b.wageIdx > 0, `${id} wage index`);
  assert(b.confidence !== 'high', `${id} confidence`);
  for (const n of b.sourceMeta.housingFrom) assert(ids.has(n.city) || state === 'Andaman_Nicobar' || state === 'Ladakh', `${id} neighbour ${n.city}`);
  const fresh = priceTown({ lat, lon, state });
  assert(COST_CATS.every((c) => fresh[c] === b[c]), `${id} table is out of date`);
  checked++;
}
assert(checked > 3000, `only ${checked} towns`);

// 10. Udupi's costs come from Goa and Bengaluru, but its wages stay Karnataka's.
const udupi = resolveLocationBasket('Town_Karnataka_Udupi');
assert(udupi.sourceMeta.otherFrom[0].city === 'Goa' && udupi.wageIdx === REGION_WAGE_IDX.Karnataka, 'Udupi');
assert(udupi.wageIdx !== CITY_WAGE_IDX.Goa, 'Udupi must not take Goa wages');
const floor = resolveWageFloor({ country: 'IN', industry: 'Construction', region: 'Town_Uttar_Pradesh_Hapur', regionMin: 11314 });
assert(floor.wageFloorConfidence === 'verified', 'a UP town uses the verified UP construction rate');

// 11. A base city with its own rents uses them; a held one keeps the Numbeo line.
for (const p of RENT_PLACES) {
  const b = CITY_COSTS[p.id];
  if (!b) continue;
  const ready = !p.hold && p.listings >= PRICING.READY_LISTINGS;
  assert(b.housingSource === (ready ? 'own' : 'numbeo'), `${p.id} ${b.housingSource}`);
  if (ready) assert(b.housing === round50(rentToHousing(p.medianRent)), `${p.id} housing`);
}

// 12. The new notes exist in all eight languages with their blanks.
const need = {
  costNote_cityRent: ['city', 'n'], costNote_own: ['city', 'n'], costNote_blend: ['city', 'n', 'places'],
  costNote_estimate: ['city', 'places'], costNote_other: ['places'], costNote_adjusted: ['city', 'places'],
  costNote_nearMetro: ['city', 'metro'], costNote_place: ['city', 'km'], locHint_town: ['city'], fb_rent: [],
};
for (const lang of Object.keys(UI)) {
  for (const [key, vars] of Object.entries(need)) {
    const text = tl(lang, key);
    assert(text && text !== key, `${lang} ${key} missing`);
    if (lang !== 'en') assert(text !== tl('en', key), `${lang} ${key} is still English`);
    for (const v of vars) assert(text.includes(`{${v}}`), `${lang} ${key} lost {${v}}`);
  }
}

console.log(`Two-city pricing checks passed (${checked} towns).`);
