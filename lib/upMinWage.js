// Uttar Pradesh minimum wage, by district.
//
// Since 1 April 2026 the state has three rates, not one:
//   I   Gautam Buddha Nagar (Noida) and Ghaziabad
//   II  every other district with a Nagar Nigam (municipal corporation)
//   III all other districts
//
// Rates below: unskilled, basic + VDA, 1 October 2026 to 31 March 2027.
// Basic wages: Order 374/36-2-2026-2041256, 17 April 2026 (interim order).
// VDA: Labour Dept office memo I/1498869/2026-2041256, 21 October 2026.
//
// These replace any UP figure in the dwi_regions table, so no database change
// is needed. Next VDA revision is due 1 April 2027: update UP_MIN_WAGE only.

import { UP_DISTRICT_TOWNS } from './data/upDistricts.js';

export const UP_MIN_WAGE = {
  I:   { monthly: 13883.59, day: 533.98 },
  II:  { monthly: 13189.68, day: 507.30 },
  III: { monthly: 12530.25, day: 481.93 },
};

const CATEGORY_I = new Set(['Gautam Buddha Nagar', 'Ghaziabad']);
const CATEGORY_II = new Set([
  'Agra', 'Aligarh', 'Ayodhya', 'Bareilly', 'Firozabad', 'Gorakhpur', 'Jhansi',
  'Kanpur Nagar', 'Lucknow', 'Mathura', 'Meerut', 'Moradabad', 'Prayagraj',
  'Saharanpur', 'Shahjahanpur', 'Varanasi',
]);

const DISTRICT_OF = new Map([
  ['Lucknow', 'Lucknow'], ['Kanpur', 'Kanpur Nagar'], ['Noida', 'Gautam Buddha Nagar'],
  ['Agra', 'Agra'], ['Bhadohi', 'Bhadohi'], ['Varanasi', 'Varanasi'], ['Moradabad', 'Moradabad'],
]);
for (const [district, towns] of Object.entries(UP_DISTRICT_TOWNS)) {
  for (const id of towns) DISTRICT_OF.set(id, district);
}

export function upDistrictOf(region) {
  return DISTRICT_OF.get(region) ?? null;
}

/** With no known district (villages, statewide) use III, the lowest rate. */
export function upCategory(district) {
  if (CATEGORY_I.has(district)) return 'I';
  if (CATEGORY_II.has(district)) return 'II';
  return 'III';
}

/** Monthly unskilled minimum for a UP region id, in whole rupees. */
export function upMinWage(region, district = upDistrictOf(region)) {
  return Math.round(UP_MIN_WAGE[upCategory(district)].monthly);
}
