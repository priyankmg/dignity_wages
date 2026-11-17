// scripts/test-city-costs.mjs
// Sanity checks for Numbeo-scaled capital baskets and distance decay.

import {
  CITY_COSTS, DELHI_BASE, NUMBEO_NOV_2026, resolveLocationBasket,
  deriveFromCapital, distanceDecay, DISTANCE_DECAY,
} from '../lib/cityCosts.js';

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
assert(m.housing === 25900, `Mumbai housing rounded ${m.housing}`);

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
assert(rural.kmFromCapital > mh.kmFromCapital, 'rural further than state');
assert(rural.housing <= mh.housing, `rural housing ${rural.housing} vs state ${mh.housing}`);

const lucknow = resolveLocationBasket('Lucknow');
assert(lucknow.sourceMeta.type === 'city_numbeo_scaled', lucknow.sourceMeta);
const up = resolveLocationBasket('Uttar_Pradesh');
assert(up.capital === 'Lucknow', up.capital);
assert(up.housing < lucknow.housing, `UP ${up.housing} vs Lucknow ${lucknow.housing}`);

const kutch = resolveLocationBasket('Rural_Gujarat');
assert(kutch.capital === 'Ahmedabad', kutch.capital);
assert(kutch.kmFromCapital === 420, kutch.kmFromCapital);

const an = resolveLocationBasket('Andaman_Nicobar');
assert(an.capital === 'Chennai', an.capital);
assert(an.energy > CITY_COSTS.Chennai.energy * 0.9, 'island energy not collapsed');

const manipur = resolveLocationBasket('Manipur');
assert(manipur.capital === 'Guwahati', manipur.capital);
assert(manipur.kmFromCapital === 490, manipur.kmFromCapital);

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
  console.log(
    `${region.padEnd(22)} via ${String(b.capital).padEnd(12)} ${String(b.kmFromCapital).padStart(4)} km  housing ${b.housing}  food ${b.food}  conf ${b.confidence}`
  );
}

function COST_SUM(b) {
  return b.food + b.energy + b.housing + b.healthcare + b.transport + b.social + b.leisure;
}

// unused import guard
assert(typeof deriveFromCapital === 'function');

console.log('\nAll city-cost checks passed.');
