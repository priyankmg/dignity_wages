// scripts/test-city-costs.mjs
// Sanity checks for city baskets, and for the rural and statewide choices.

import {
  CITY_COSTS, DELHI_BASE, NUMBEO_NOV_2026, resolveLocationBasket,
  deriveFromCapital, distanceDecay, DISTANCE_DECAY, REGION_WAGE_IDX, parentStateOf, COST_CATS,
} from '../lib/cityCosts.js';
import { RURAL_PARENT } from '../lib/locations.js';
import { typicalTownCosts } from '../lib/townTable.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const cities = [
  'Mumbai', 'Bangalore', 'Kolkata', 'Chennai', 'Chandigarh',
  'Pune', 'Patna', 'Hyderabad', 'Kanpur', 'Jaipur',
  'Lucknow', 'Ahmedabad', 'Bhopal', 'Bhubaneswar', 'Guwahati',
  'Thiruvananthapuram', 'Dehradun', 'Goa', 'Nagpur', 'Kochi',
  'Gurgaon', 'Raipur', 'Ranchi', 'Srinagar',
];

for (const city of cities) {
  const b = CITY_COSTS[city];
  assert(b, `missing basket for ${city}`);
  assert(b.housing > 0 && b.food > 0 && b.transport > 0, `${city} zero cost`);
  assert(b.asOf === '2026-11', `${city} asOf`);
  assert(['high', 'medium', 'low'].includes(b.confidence), `${city} confidence`);
}

const m = CITY_COSTS.Mumbai;
assert(m.housing > DELHI_BASE.housing, `Mumbai housing ${m.housing} should exceed Delhi ${DELHI_BASE.housing}`);
assert(m.transport > 1500, `Mumbai transport ${m.transport} collapsed`);
assert(m.housingSource === 'own' && m.listings >= 8, 'Mumbai uses its own rents');

assert(!CITY_COSTS.Delhi, 'Delhi must stay on the existing national/metro formula');
assert(resolveLocationBasket('Delhi') === null, 'Delhi resolve is null (national base)');

const delhi1br = NUMBEO_NOV_2026.Delhi.rent1brOut;
assert(Math.abs(DELHI_BASE.housing / delhi1br - 0.775) < 0.01, 'Delhi housing is modest ~77% of 1BR outside centre');

// Distance decay: housing falls faster than food
const h80 = distanceDecay(80, DISTANCE_DECAY.housing);
const f80 = distanceDecay(80, DISTANCE_DECAY.food);
assert(h80 < f80, `housing decay ${h80} should be < food ${f80} at 80 km`);
assert(h80 < 1 && h80 > DISTANCE_DECAY.housing.floor, 'housing decay in range');

const mh = resolveLocationBasket('Maharashtra');
assert(mh?.sourceMeta?.type === 'derived_from_capital', mh?.sourceMeta);
assert(mh.capital === 'Mumbai', mh.capital);
assert(mh.kmFromCapital === 280, mh.kmFromCapital);
assert(mh.housing < CITY_COSTS.Mumbai.housing, `MH housing ${mh.housing} vs Mumbai ${CITY_COSTS.Mumbai.housing}`);

const rural = resolveLocationBasket('Rural_Maharashtra');
assert(rural.sourceMeta.type === 'village_estimate', rural.sourceMeta.type);
assert(rural.housing < CITY_COSTS.Mumbai.housing, 'rural housing below Mumbai');

const lucknow = resolveLocationBasket('Lucknow');
assert(lucknow.sourceMeta.type === 'city_numbeo_scaled', lucknow.sourceMeta);
const up = resolveLocationBasket('Uttar_Pradesh');
assert(up.capital === 'Lucknow', up.capital);
// Every "Rural <state>" is a typical small town in that state less 18%, and
// keeps its own state's rural wage scaler and legal minimum.
for (const [region, state] of Object.entries(RURAL_PARENT)) {
  const b = resolveLocationBasket(region);
  assert(b.sourceMeta.type === 'village_estimate' && b.sourceMeta.towns > 0, `${region} not a village estimate`);
  assert(b.parentState === state && parentStateOf(region) === state, `${region} state`);
  assert(b.wageIdx === REGION_WAGE_IDX[region], `${region} wages moved`);
  const town = typicalTownCosts(state).costs;
  for (const c of COST_CATS) {
    assert(b[c] === Math.round((town[c] * 0.82) / 50) * 50, `${region} ${c}: ${b[c]} vs town ${town[c]}`);
  }
}

// Islands: Chennai with fixed local multipliers, not a 1,400 km estimate.
const an = resolveLocationBasket('Andaman_Nicobar');
assert(an.sourceMeta.type === 'adjusted_city' && an.sourceMeta.housingFrom[0].city === 'Chennai', 'island source');
assert(an.energy > CITY_COSTS.Chennai.energy, 'island energy is dearer');

// A picker city without full data of its own uses its two nearest cities.
const imphal = resolveLocationBasket('Manipur');
assert(imphal.sourceMeta.type === 'two_city' && imphal.sourceMeta.otherFrom.length === 2, 'Imphal uses two cities');

console.log('Observed capital baskets (INR / month):');
for (const city of cities) {
  const b = CITY_COSTS[city];
  const total = COST_SUM(b);
  console.log(
    `${city.padEnd(22)} housing ${String(b.housing).padStart(6)}  food ${String(b.food).padStart(5)}  sum ${total}  conf ${b.confidence}`
  );
}

console.log('\nDerived from capital:');
for (const region of ['Maharashtra', 'Rural_Maharashtra', 'Uttar_Pradesh', 'Rural_UP', 'Gujarat', 'Rural_Gujarat', 'Manipur', 'Puducherry', 'Andaman_Nicobar']) {
  const b = resolveLocationBasket(region);
  const from = b.capital && b.sourceMeta.type === 'derived_from_capital' ? `${b.capital} ${b.kmFromCapital} km` : b.sourceMeta.type;
  console.log(
    `${region.padEnd(22)} via ${from.padEnd(18)} housing ${b.housing}  food ${b.food}  conf ${b.confidence}`
  );
}

function COST_SUM(b) {
  return b.food + b.energy + b.housing + b.healthcare + b.transport + b.social + b.leisure;
}

// unused import guard
assert(typeof deriveFromCapital === 'function');

console.log('\nAll city-cost checks passed.');
