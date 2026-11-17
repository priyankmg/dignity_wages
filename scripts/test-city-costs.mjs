// scripts/test-city-costs.mjs
// Sanity checks for Numbeo-scaled city baskets vs the Delhi reference.

import { CITY_COSTS, DELHI_BASE, NUMBEO_NOV_2026 } from '../lib/cityCosts.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const cities = [
  'Mumbai', 'Bangalore', 'Kolkata', 'Chennai', 'Chandigarh',
  'Pune', 'Patna', 'Hyderabad', 'Kanpur', 'Jaipur',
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
assert(m.food > DELHI_BASE.food, `Mumbai food ${m.food}`);
assert(m.energy > DELHI_BASE.energy, `Mumbai energy ${m.energy}`);
// Cheap BEST/local pass must not collapse transport vs a gasoline blend.
assert(m.transport > 1500, `Mumbai transport ${m.transport} collapsed`);
assert(m.housing === 25900, `Mumbai housing rounded ${m.housing}`);
assert(m.energy === 3150, `Mumbai energy rounded ${m.energy}`);

const p = CITY_COSTS.Patna;
assert(p.housing < DELHI_BASE.housing, `Patna housing ${p.housing}`);
assert(p.housing === 4100, `Patna housing rounded ${p.housing}`);
assert(p.confidence === 'low', 'Patna thin sample');

const k = CITY_COSTS.Kanpur;
assert(k.housing < DELHI_BASE.housing, `Kanpur housing ${k.housing}`);
assert(k.confidence === 'low', 'Kanpur thin sample');

assert(!CITY_COSTS.Delhi, 'Delhi must stay on the existing national/metro formula');

const delhi1br = NUMBEO_NOV_2026.Delhi.rent1brOut;
assert(Math.abs(DELHI_BASE.housing / delhi1br - 0.775) < 0.01, 'Delhi housing is modest ~77% of 1BR outside centre');

console.log('City baskets (INR / month, modest dignified lumps):');
for (const city of cities) {
  const b = CITY_COSTS[city];
  const total = b.food + b.energy + b.housing + b.healthcare + b.transport + b.social + b.leisure;
  console.log(
    `${city.padEnd(12)} food ${b.food}  energy ${b.energy}  housing ${b.housing}  health ${b.healthcare}  trans ${b.transport}  social ${b.social}  leisure ${b.leisure}  sum ${total}  conf ${b.confidence}`
  );
}

console.log('\nAll city-cost checks passed.');
