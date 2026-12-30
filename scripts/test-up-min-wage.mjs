// Uttar Pradesh minimum wage by district. Run: node scripts/test-up-min-wage.mjs
import assert from 'node:assert';
import { TOWN_ROWS } from '../lib/data/townCosts.js';
import { UP_DISTRICT_TOWNS } from '../lib/data/upDistricts.js';
import { UP_MIN_WAGE, upDistrictOf, upMinWage } from '../lib/upMinWage.js';
import { parentStateOf } from '../lib/cityCosts.js';

const T = (n) => `Town_Uttar_Pradesh_${n}`;
const want = {
  Noida: 13884, [T('Ghaziabad')]: 13884,
  Lucknow: 13190, Kanpur: 13190, Agra: 13190, Varanasi: 13190, Moradabad: 13190,
  [T('Saharanpur')]: 13190, [T('Firozabad')]: 13190, [T('Meerut')]: 13190,
  Bhadohi: 12530, [T('Hapur')]: 12530, [T('Mirzapur')]: 12530,
  Rural_UP: 12530, Uttar_Pradesh: 12530,
};
for (const [id, w] of Object.entries(want)) {
  assert.equal(parentStateOf(id) || id, 'Uttar_Pradesh', id);
  assert.equal(upMinWage(id), w, id);
}

const towns = TOWN_ROWS.filter((r) => r[2] === 'Uttar_Pradesh').map((r) => r[0]);
const listed = Object.values(UP_DISTRICT_TOWNS).flat();
for (const id of towns) assert(upDistrictOf(id), `${id} has no district in lib/data/upDistricts.js`);
assert.equal(new Set(listed).size, listed.length, 'a town is listed in two districts');
assert.deepEqual([...listed].sort(), [...towns].sort());
for (const r of Object.values(UP_MIN_WAGE)) assert(Math.abs(r.day * 26 - r.monthly) < 0.5);
console.log(`UP minimum wage OK: ${towns.length} towns in ${Object.keys(UP_DISTRICT_TOWNS).length} districts.`);
