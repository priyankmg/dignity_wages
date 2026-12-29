// lib/cityCosts.js
// India location baskets.
//
// 1. Base cities (32 with Delhi) get a Delhi-style dignity basket scaled by
//    Numbeo crowd prices. Their housing line comes from the city's own median
//    1 BHK / 1 RK rent when there are 8+ usable listings (lib/data/rentPlaces.js).
// 2. Every other town is priced from its two nearest cities, with its own rent
//    where there is one (lib/locationPricing.js, stored in lib/data/townCosts.js).
//    Costs ignore state borders. Wages always follow the worker's own state.
// 3. "Rural <state>" is a village estimate for the whole state: a typical small
//    town in that state, less 18% (PRICING.VILLAGE_FACTOR). A village has no
//    known location here, so it is never priced from nearby cities.
// 4. Statewide ids are no longer offered in the picker. They keep their earlier
//    figures: the state capital's Numbeo basket with distance decay.
//
// Not Anker, NSS, or tariff line items. Thin Numbeo samples are flagged.

import { EXTRA_RURAL_REGIONS, RURAL_PARENT } from './locations.js';
import { getDynamicRegionBasket } from './dynamicRegions.js';
import { CITY_COORDS } from './cityCoords.js';
import { HUB_CITIES, PRESET_CITIES } from './hubCities.js';
import { placeFromRegionId } from './locations.js';
import {
  PRICING, haversineKm, isReady, placeConfidence, priceHousing, priceOtherCosts, rentToHousing, round50,
} from './locationPricing.js';
import { RENT_PLACES } from './data/rentPlaces.js';
import { getStoredTown, typicalTownCosts } from './townTable.js';

export const COST_CATS = [
  'food', 'energy', 'housing', 'healthcare', 'transport', 'social', 'leisure',
];

export const CITY_TIER_UNITY = Object.fromEntries(COST_CATS.map((c) => [c, 1]));

export const DELHI_BASE = {
  food: 5500,
  energy: 1800,
  housing: 12000,
  healthcare: 3500,
  transport: 3000,
  social: 2000,
  leisure: 2500,
};

export const NUMBEO_AS_OF = '2026-11';
export const RENTS_AS_OF = RENT_PLACES.reduce((m, p) => (p.collected > m ? p.collected : m), '');

function confFromContrib(n) {
  if (n == null) return 'low';
  if (n >= 80) return 'high';
  if (n >= 25) return 'medium';
  return 'low';
}

// Crowd-sourced city prices used only as *ratios vs Delhi*.
export const NUMBEO_NOV_2026 = {
  Delhi: {
    rent1brOut: 15476.92, utilities: 3773.4, monthlyPass: 1250, gasoline: 105.42,
    inexpensiveMeal: 375, fitness: 2663.51, family4ExclRent: 122278.5,
    contributors: 247, confidence: 'reference',
  },
  Mumbai: {
    rent1brOut: 33433.33, utilities: 6594.57, monthlyPass: 425, gasoline: 107.88,
    inexpensiveMeal: 500, fitness: 2920.34, family4ExclRent: 134736.6,
    contributors: 211, confidence: 'high',
  },
  Bangalore: {
    rent1brOut: 16492, utilities: 2827.49, monthlyPass: 1200, gasoline: 108.22,
    inexpensiveMeal: 300, fitness: 2435.41, family4ExclRent: 127869.6,
    contributors: 314, confidence: 'high',
  },
  Kolkata: {
    rent1brOut: 10288.24, utilities: 4935.64, monthlyPass: 300, gasoline: 108.71,
    inexpensiveMeal: 200, fitness: 1381.82, family4ExclRent: 110786.4,
    contributors: 110, confidence: 'high',
  },
  Chennai: {
    rent1brOut: 11820, utilities: 3647.06, monthlyPass: 1000, gasoline: 106.95,
    inexpensiveMeal: 200, fitness: 1491, family4ExclRent: 112594.7,
    contributors: 158, confidence: 'high',
  },
  Hyderabad: {
    rent1brOut: 13789.47, utilities: 3269.41, monthlyPass: 1400, gasoline: 110.17,
    inexpensiveMeal: 250, fitness: 2599.2, family4ExclRent: 121495.4,
    contributors: 174, confidence: 'high',
  },
  Chandigarh: {
    rent1brOut: 12103.33, utilities: 3646.93, monthlyPass: 425, gasoline: 105.67,
    inexpensiveMeal: 300, fitness: 2823.75, family4ExclRent: 115364.6,
    contributors: 41, confidence: 'medium',
  },
  Pune: {
    rent1brOut: 17200, utilities: 3991.11, monthlyPass: 1500, gasoline: 108.10,
    inexpensiveMeal: 400, fitness: 2209.57, family4ExclRent: 127922.3,
    contributors: 181, confidence: 'high',
  },
  Patna: {
    rent1brOut: 5302.22, utilities: 4333.33, monthlyPass: 450, gasoline: 106.65,
    inexpensiveMeal: 200, fitness: 2485.45, family4ExclRent: 104716.2,
    contributors: 25, confidence: 'medium',
  },
  Jaipur: {
    rent1brOut: 10844, utilities: 4480, monthlyPass: 950, gasoline: 106.49,
    inexpensiveMeal: 350, fitness: 2100, family4ExclRent: 107451,
    contributors: 40, confidence: 'medium',
  },
  Kanpur: {
    rent1brOut: 5977.14, utilities: 4012.5, monthlyPass: 600, gasoline: 104.65,
    inexpensiveMeal: 200, fitness: 1918.46, family4ExclRent: 103347.9,
    contributors: 18, confidence: 'low',
  },
  Lucknow: {
    rent1brOut: 8323.64, utilities: 5116.35, monthlyPass: 850, gasoline: 106.25,
    inexpensiveMeal: 175, fitness: 1732.35, family4ExclRent: 97950.1,
    contributors: 40, confidence: 'medium',
  },
  Ahmedabad: {
    rent1brOut: 12000, utilities: 4305.56, monthlyPass: 1000, gasoline: 105.49,
    inexpensiveMeal: 500, fitness: 2274.92, family4ExclRent: 122518.8,
    contributors: 84, confidence: 'high',
  },
  Bhopal: {
    rent1brOut: 6784.29, utilities: 2500, monthlyPass: 500, gasoline: 106.64,
    inexpensiveMeal: 250, fitness: 1858.33, family4ExclRent: 98818.6,
    contributors: 19, confidence: 'low',
  },
  Bhubaneswar: {
    rent1brOut: 8588.57, utilities: 3680.15, monthlyPass: 825, gasoline: 105.93,
    inexpensiveMeal: 200, fitness: 1804.9, family4ExclRent: 104587.7,
    contributors: 41, confidence: 'medium',
  },
  Guwahati: {
    rent1brOut: 8980, utilities: 3325, monthlyPass: 500, gasoline: 105.96,
    inexpensiveMeal: 275, fitness: 1600, family4ExclRent: 103417.6,
    contributors: 23, confidence: 'low',
  },
  Thiruvananthapuram: {
    rent1brOut: 8706.11, utilities: 3325.51, monthlyPass: 287.5, gasoline: 107.56,
    inexpensiveMeal: 250, fitness: 1425, family4ExclRent: 98045.1,
    contributors: 19, confidence: 'low',
  },
  Dehradun: {
    rent1brOut: 15275, utilities: 6108.33, monthlyPass: 1200, gasoline: 105.27,
    inexpensiveMeal: 300, fitness: 1870, family4ExclRent: 107009.1,
    contributors: 20, confidence: 'low',
  },
  Goa: {
    rent1brOut: 18325, utilities: 2459.56, monthlyPass: 925, gasoline: 105.17,
    inexpensiveMeal: 300, fitness: 1916.67, family4ExclRent: 109860.3,
    contributors: 16, confidence: 'low',
  },
  Nagpur: {
    rent1brOut: 14131.11, utilities: 5000, monthlyPass: 600, gasoline: 106.38,
    inexpensiveMeal: 350, fitness: 2004.88, family4ExclRent: 111724.6,
    contributors: 17, confidence: 'low',
  },
  Nashik: {
    rent1brOut: 15000, utilities: 4500, monthlyPass: 800, gasoline: 106.2,
    inexpensiveMeal: 350, fitness: 2100, family4ExclRent: 118500,
    contributors: 12, confidence: 'low',
  },
  Kochi: {
    rent1brOut: 11491.67, utilities: 3110.77, monthlyPass: 600, gasoline: 106.16,
    inexpensiveMeal: 150, fitness: 1755, family4ExclRent: 99884.7,
    contributors: 25, confidence: 'medium',
  },
  Gurgaon: {
    rent1brOut: 17735.29, utilities: 3979.02, monthlyPass: 1000, gasoline: 105.45,
    inexpensiveMeal: 500, fitness: 4902.96, family4ExclRent: 140402.8,
    contributors: 81, confidence: 'high',
  },
  Raipur: {
    rent1brOut: 8200, utilities: 3625, monthlyPass: 500, gasoline: 103.89,
    inexpensiveMeal: 250, fitness: 3160, family4ExclRent: 118704.8,
    contributors: 13, confidence: 'low',
  },
  Ranchi: {
    rent1brOut: 12525, utilities: 6250, monthlyPass: 2000, gasoline: 102.99,
    inexpensiveMeal: 300, fitness: 2333, family4ExclRent: 105414.9,
    contributors: 10, confidence: 'low',
  },
  Srinagar: {
    rent1brOut: 3375, utilities: 4000, monthlyPass: 600, gasoline: 102.16,
    inexpensiveMeal: 250, fitness: 1825, family4ExclRent: 91512.5, // fam4 from Jammu page
    contributors: 7, confidence: 'low',
  },
  Coimbatore: {
    rent1brOut: 11280, utilities: 3818.90, monthlyPass: 650, gasoline: 108.54,
    inexpensiveMeal: 170, fitness: 2166.67, family4ExclRent: 107106.8,
    contributors: 18, confidence: 'low', asOf: '2026-12',
  },
  Surat: {
    rent1brOut: 14050, utilities: 4125.37, monthlyPass: 300, gasoline: 105.99,
    inexpensiveMeal: 300, fitness: 1723.50, family4ExclRent: 111263.1,
    contributors: 16, confidence: 'low', asOf: '2026-12',
  },
  Noida: {
    rent1brOut: 18276.92, utilities: 3538.23, monthlyPass: 800, gasoline: 105.42,
    inexpensiveMeal: 300, fitness: 3352.63, family4ExclRent: 123105.3,
    contributors: 30, confidence: 'medium', asOf: '2026-12',
  },
  Indore: {
    rent1brOut: 12643.08, utilities: 3854.96, monthlyPass: 300, gasoline: 110.26,
    inexpensiveMeal: 200, fitness: 3343.33, family4ExclRent: 117217.5,
    contributors: 18, confidence: 'low', asOf: '2026-12',
  },
  Agra: {
    rent1brOut: 7013.33, utilities: 4707.50, monthlyPass: 600, gasoline: 103.50,
    inexpensiveMeal: 300, fitness: 1733.33, family4ExclRent: 121031.4,
    contributors: 10, confidence: 'low', asOf: '2026-12',
  },
  Vijayawada: {
    rent1brOut: 7203.33, utilities: 4307.40, monthlyPass: 650, gasoline: 109.07,
    inexpensiveMeal: 150, fitness: 2882.86, family4ExclRent: 122609.5,
    contributors: 4, confidence: 'low', asOf: '2026-12',
  },
};

// Parent state/UT for statutory min wage, ASUSE, and coverage lookup.
export const CITY_PARENT = {
  Mumbai: 'Maharashtra',
  Bangalore: 'Karnataka',
  Kolkata: 'West_Bengal',
  Chennai: 'Tamil_Nadu',
  Hyderabad: 'Telangana',
  Chandigarh: 'Chandigarh',
  Pune: 'Maharashtra',
  Patna: 'Bihar',
  Jaipur: 'Rajasthan',
  Kanpur: 'Uttar_Pradesh',
  Lucknow: 'Uttar_Pradesh',
  Ahmedabad: 'Gujarat',
  Bhopal: 'Madhya_Pradesh',
  Bhubaneswar: 'Odisha',
  Guwahati: 'Assam',
  Thiruvananthapuram: 'Kerala',
  Dehradun: 'Uttarakhand',
  Goa: 'Goa',
  Nagpur: 'Maharashtra',
  Nashik: 'Maharashtra',
  Kochi: 'Kerala',
  Gurgaon: 'Haryana',
  Raipur: 'Chhattisgarh',
  Ranchi: 'Jharkhand',
  Srinagar: 'Jammu_Kashmir',
  Coimbatore: 'Tamil_Nadu',
  Surat: 'Gujarat',
  Noida: 'Uttar_Pradesh',
  Indore: 'Madhya_Pradesh',
  Agra: 'Uttar_Pradesh',
  Vijayawada: 'Andhra_Pradesh',
};

// Prevailing-wage scaler (parent state's former costIdx).
export const CITY_WAGE_IDX = {
  Mumbai: 0.97, Bangalore: 0.96, Kolkata: 0.78, Chennai: 0.88, Hyderabad: 0.90,
  Chandigarh: 0.92, Pune: 0.97, Patna: 0.52, Jaipur: 0.72, Kanpur: 0.65,
  Lucknow: 0.65, Ahmedabad: 0.82, Bhopal: 0.70, Bhubaneswar: 0.62, Guwahati: 0.58,
  Thiruvananthapuram: 0.85, Dehradun: 0.70, Goa: 0.88, Nagpur: 0.97, Nashik: 0.92, Kochi: 0.85,
  Gurgaon: 0.83, Raipur: 0.61, Ranchi: 0.60, Srinagar: 0.66,
  Coimbatore: 0.88, Surat: 0.82, Noida: 0.65, Indore: 0.70, Agra: 0.65, Vijayawada: 0.81,
};

// Which observed city is the dignity-basket capital for a state/UT.
export const STATE_CAPITAL = {
  Delhi: 'Delhi',
  Maharashtra: 'Mumbai',
  Karnataka: 'Bangalore',
  Tamil_Nadu: 'Chennai',
  Telangana: 'Hyderabad',
  West_Bengal: 'Kolkata',
  Gujarat: 'Ahmedabad',           // Gandhinagar has no Numbeo; Ahmedabad is 25 km
  Haryana: 'Chandigarh',
  Punjab: 'Chandigarh',
  Chandigarh: 'Chandigarh',
  Kerala: 'Thiruvananthapuram',
  Andhra_Pradesh: 'Hyderabad',    // Amaravati has no Numbeo; 270 km from Hyderabad
  Rajasthan: 'Jaipur',
  Madhya_Pradesh: 'Bhopal',
  Uttar_Pradesh: 'Lucknow',
  Himachal_Pradesh: 'Dehradun',   // Shimla has no Numbeo; 90 km analogue
  Odisha: 'Bhubaneswar',
  Chhattisgarh: 'Raipur',
  Assam: 'Guwahati',
  Jharkhand: 'Ranchi',
  Bihar: 'Patna',
  Uttarakhand: 'Dehradun',
  Goa: 'Goa',
  Tripura: 'Guwahati',
  Meghalaya: 'Guwahati',
  Manipur: 'Guwahati',
  Nagaland: 'Guwahati',
  Mizoram: 'Guwahati',
  Arunachal_Pradesh: 'Guwahati',
  Sikkim: 'Guwahati',
  Jammu_Kashmir: 'Srinagar',
  Ladakh: 'Srinagar',
  Puducherry: 'Chennai',
  Andaman_Nicobar: 'Chennai',
};

// Approximate km from the state capital (or observed hub) to a representative
// point for that region. Capitals / observed cities are omitted (km 0).
// Rural points sit further out; Kutch is an explicit long-haul.
export const REGION_KM = {
  Maharashtra: 280, Rural_Maharashtra: 420,
  Karnataka: 280, Rural_Karnataka: 400,
  Tamil_Nadu: 260, Rural_TN: 380,
  Telangana: 90,
  West_Bengal: 90, Rural_WB: 220,
  Gujarat: 160, Rural_Gujarat: 420, // Kutch
  Haryana: 180,
  Punjab: 140,
  Kerala: 200,
  Andhra_Pradesh: 270, Rural_AP: 420, // Amaravati ← Hyderabad
  Rajasthan: 180, Rural_Rajasthan: 320,
  Madhya_Pradesh: 110, Rural_MP: 280,
  Uttar_Pradesh: 90, Rural_UP: 240,
  Himachal_Pradesh: 160,              // hinterland beyond Shimla analogue
  Odisha: 110, Rural_Odisha: 260,
  Chhattisgarh: 90,
  Assam: 120, Rural_Assam: 260,
  Jharkhand: 90, Rural_Jharkhand: 220,
  Bihar: 80, Rural_Bihar: 220,
  Uttarakhand: 110,
  Tripura: 300,                       // Agartala ← Guwahati
  Meghalaya: 100,                     // Shillong ← Guwahati
  Manipur: 490,                       // Imphal ← Guwahati
  Nagaland: 300,                      // Kohima ← Guwahati
  Mizoram: 460,                       // Aizawl ← Guwahati
  Arunachal_Pradesh: 370,             // Itanagar ← Guwahati
  Sikkim: 530,                        // Gangtok ← Guwahati
  Jammu_Kashmir: 170,
  Ladakh: 250,
  Puducherry: 135,
  Andaman_Nicobar: 0,                 // island: multipliers, not 1400 km decay
};

// Prevailing-wage scaler for derived (non-city) regions — same numbers as
// the historic state costIdx, so P50 does not jump when costs switch source.
export const REGION_WAGE_IDX = {
  Maharashtra: 0.97, Rural_Maharashtra: 0.50,
  Karnataka: 0.96, Rural_Karnataka: 0.48,
  Tamil_Nadu: 0.88, Rural_TN: 0.49,
  Telangana: 0.90,
  West_Bengal: 0.78, Rural_WB: 0.46,
  Gujarat: 0.82, Rural_Gujarat: 0.38,
  Haryana: 0.83, Punjab: 0.80, Kerala: 0.85,
  Andhra_Pradesh: 0.81, Rural_AP: 0.47,
  Rajasthan: 0.72, Rural_Rajasthan: 0.44,
  Madhya_Pradesh: 0.70, Rural_MP: 0.43,
  Uttar_Pradesh: 0.65, Rural_UP: 0.42,
  Himachal_Pradesh: 0.68, Odisha: 0.62, Rural_Odisha: 0.40,
  Chhattisgarh: 0.61, Assam: 0.58, Rural_Assam: 0.40,
  Jharkhand: 0.60, Rural_Jharkhand: 0.41,
  Bihar: 0.52, Rural_Bihar: 0.38,
  Uttarakhand: 0.70, Goa: 0.88,
  Tripura: 0.58, Meghalaya: 0.56, Manipur: 0.54,
  Nagaland: 0.53, Mizoram: 0.57, Arunachal_Pradesh: 0.55,
  Sikkim: 0.62, Jammu_Kashmir: 0.66, Ladakh: 0.60,
  Puducherry: 0.80, Andaman_Nicobar: 0.82,
};

for (const r of EXTRA_RURAL_REGIONS) {
  REGION_KM[r.value] = r.km;
  REGION_WAGE_IDX[r.value] = r.wageIdx;
}

export const REGION_MULTIPLIERS = {
  Andaman_Nicobar: {
    food: 1.08, energy: 1.22, housing: 0.82, healthcare: 0.90,
    transport: 1.18, social: 0.85, leisure: 0.80,
  },
  Ladakh: {
    food: 1.08, energy: 1.30, housing: 0.95, healthcare: 0.92,
    transport: 1.10, social: 0.80, leisure: 0.70,
  },
};

// Housing falls fastest with distance; food/energy hold up (staples don't
// get 60% cheaper two districts over). Floors keep a modest dignified unit
// even in far rural areas — this is a dignity basket, not a kaccha-house rent.
export const DISTANCE_DECAY = {
  housing:    { halfLifeKm: 90,  floor: 0.28 },
  food:       { halfLifeKm: 280, floor: 0.72 },
  energy:     { halfLifeKm: 220, floor: 0.78 },
  healthcare: { halfLifeKm: 160, floor: 0.52 },
  transport:  { halfLifeKm: 140, floor: 0.58 },
  social:     { halfLifeKm: 110, floor: 0.48 },
  leisure:    { halfLifeKm: 90,  floor: 0.32 },
};

export function distanceDecay(km, spec) {
  if (!km || km <= 0) return 1;
  return spec.floor + (1 - spec.floor) * Math.exp(-Math.LN2 * km / spec.halfLifeKm);
}

export function scaleCityBasket(cityKey) {
  const city = NUMBEO_NOV_2026[cityKey];
  const delhi = NUMBEO_NOV_2026.Delhi;
  if (!city || cityKey === 'Delhi') return null;

  const housingR = city.rent1brOut / delhi.rent1brOut;
  const energyR = city.utilities / delhi.utilities;
  const foodR = city.family4ExclRent / delhi.family4ExclRent;
  const passR = city.monthlyPass ? city.monthlyPass / delhi.monthlyPass : 1;
  const gasR = city.gasoline / delhi.gasoline;
  const transR = 0.5 * passR + 0.5 * gasR;
  const socialR = city.inexpensiveMeal / delhi.inexpensiveMeal;
  const leisureR = city.fitness / delhi.fitness;
  const confidence = city.confidence === 'reference' ? 'high' : (city.confidence || confFromContrib(city.contributors));

  return {
    food: round50(DELHI_BASE.food * foodR),
    energy: round50(DELHI_BASE.energy * energyR),
    housing: round50(DELHI_BASE.housing * housingR),
    healthcare: round50(DELHI_BASE.healthcare * foodR),
    transport: round50(DELHI_BASE.transport * transR),
    social: round50(DELHI_BASE.social * socialR),
    leisure: round50(DELHI_BASE.leisure * leisureR),
    wageIdx: CITY_WAGE_IDX[cityKey],
    ancillaryIdx: +foodR.toFixed(3),
    parentState: CITY_PARENT[cityKey],
    confidence,
    asOf: city.asOf || NUMBEO_AS_OF,
    source: 'numbeo_nov_2026_scaled_from_delhi',
    capital: cityKey,
    kmFromCapital: 0,
  };
}

// Numbeo-only baskets. Used for the statewide presets, whose figures
// must not move when a city's rent is updated.
const NUMBEO_CITY_COSTS = Object.fromEntries(
  Object.keys(CITY_PARENT).map((city) => [city, scaleCityBasket(city)]),
);

const RENT_BY_ID = Object.fromEntries(RENT_PLACES.map((p) => [p.id, p]));

// City baskets shown on the site: Numbeo for six lines, own rents for housing.
export const CITY_COSTS = Object.fromEntries(
  Object.entries(NUMBEO_CITY_COSTS).map(([city, basket]) => {
    const rent = RENT_BY_ID[city];
    if (!isReady(rent)) return [city, { ...basket, housingSource: 'numbeo', listings: 0 }];
    return [city, {
      ...basket,
      housing: round50(rentToHousing(rent.medianRent)),
      housingSource: 'own',
      listings: rent.listings,
    }];
  }),
);

function delhiAsCapitalBasket() {
  return {
    ...DELHI_BASE,
    wageIdx: 1,
    ancillaryIdx: 1,
    parentState: 'Delhi',
    confidence: 'reference',
    asOf: NUMBEO_AS_OF,
    source: 'delhi_reference',
    capital: 'Delhi',
    kmFromCapital: 0,
  };
}

function capBasket(capitalKey) {
  if (capitalKey === 'Delhi') return delhiAsCapitalBasket();
  return NUMBEO_CITY_COSTS[capitalKey] || null;
}

function applyMultipliers(basket, mults) {
  if (!mults) return basket;
  const out = { ...basket };
  for (const cat of COST_CATS) {
    if (mults[cat]) out[cat] = round50(basket[cat] * mults[cat]);
  }
  return out;
}

// Cities with prices for all seven lines. Delhi is the reference.
const OTHER_COST_CATS = COST_CATS.filter((c) => c !== 'housing');
const BASE_CITIES = ['Delhi', ...Object.keys(NUMBEO_CITY_COSTS)].map((id) => ({
  id,
  lat: CITY_COORDS[id][0],
  lon: CITY_COORDS[id][1],
  basket: id === 'Delhi' ? delhiAsCapitalBasket() : NUMBEO_CITY_COSTS[id],
}));

/** State or UT whose wages and legal minimum apply to a region id. */
export function parentStateOf(region) {
  return CITY_PARENT[region] || placeFromRegionId(region)?.state || null;
}

/** Prevailing-wage scaler for a state, never for the nearest city. */
export function wageIdxForState(state) {
  if (state === 'Delhi') return 1;
  return REGION_WAGE_IDX[state] ?? CITY_WAGE_IDX[state] ?? null;
}

/** Price any point in India. `state` decides wages only; costs ignore borders. */
export function priceTown({ lat, lon, state }) {
  // Islands and high-altitude Ladakh cannot be priced from mainland neighbours:
  // one reference city, adjusted by fixed local multipliers.
  if (REGION_MULTIPLIERS[state]) {
    const from = STATE_CAPITAL[state];
    const km = Math.round(haversineKm(lat, lon, CITY_COORDS[from][0], CITY_COORDS[from][1]));
    return {
      ...applyMultipliers(CITY_COSTS[from], REGION_MULTIPLIERS[state]),
      wageIdx: wageIdxForState(state),
      parentState: state,
      confidence: 'low',
      asOf: RENTS_AS_OF,
      source: 'adjusted_city',
      pricing: {
        housingSource: 'adjusted',
        listings: 0,
        housingFrom: [{ city: from, km }],
        otherFrom: [{ city: from, km }],
        nearMetro: null,
      },
    };
  }
  const housing = priceHousing({ lat, lon }, RENT_PLACES);
  const other = priceOtherCosts({ lat, lon }, BASE_CITIES, OTHER_COST_CATS);
  return {
    ...other.costs,
    housing: housing.housing,
    wageIdx: wageIdxForState(state),
    ancillaryIdx: other.ancillaryIdx,
    parentState: state,
    confidence: placeConfidence(housing, other),
    asOf: RENTS_AS_OF,
    source: 'two_city',
    pricing: {
      housingSource: housing.source,
      listings: housing.listings,
      housingFrom: housing.neighbours,
      otherFrom: other.neighbours,
      nearMetro: housing.nearMetro,
    },
  };
}

/** Attach the source description the calculator shows under a result. */
export function withTownMeta(basket, region, displayName) {
  return {
    ...basket,
    sourceMeta: {
      type: basket.pricing.housingSource === 'adjusted' ? 'adjusted_city' : 'two_city',
      city: region,
      displayName,
      ...basket.pricing,
      asOf: basket.asOf,
      confidence: basket.confidence,
      note: 'Housing from local rent listings and the nearest cities; other costs from the two nearest cities with full price data. Not Anker/NSS line items.',
    },
  };
}

export function deriveFromCapital(capitalKey, km, extras = {}) {
  const cap = capBasket(capitalKey);
  if (!cap) return null;
  const out = {};
  for (const cat of COST_CATS) {
    out[cat] = round50(cap[cat] * distanceDecay(km, DISTANCE_DECAY[cat]));
  }
  const foodDecay = distanceDecay(km, DISTANCE_DECAY.food);
  let basket = {
    ...out,
    wageIdx: extras.wageIdx ?? cap.wageIdx,
    ancillaryIdx: +(cap.ancillaryIdx * foodDecay).toFixed(3),
    parentState: extras.parentState || CITY_PARENT[capitalKey] || capitalKey,
    confidence: extras.confidence || cap.confidence,
    asOf: NUMBEO_AS_OF,
    source: 'derived_from_capital',
    capital: capitalKey,
    kmFromCapital: km,
  };
  basket = applyMultipliers(basket, extras.multipliers);
  if (km > 400 && basket.confidence === 'high') basket.confidence = 'medium';
  if (km > 350 && basket.confidence !== 'low' && cap.confidence !== 'high') basket.confidence = 'low';
  if (extras.confidence) basket.confidence = extras.confidence;
  return basket;
}

function parentOfRegion(region) {
  if (CITY_PARENT[region]) return CITY_PARENT[region];
  if (RURAL_PARENT[region]) return RURAL_PARENT[region];
  if (STATE_CAPITAL[region]) return region;
  return null;
}

/**
 * Resolve the dignity cost lumps for an India region.
 * Delhi returns null so the caller keeps the historic national-base path.
 */
export function resolveLocationBasket(region) {
  if (!region || region === 'Delhi') return null;

  const dyn = getDynamicRegionBasket(region);
  if (dyn?.sourceMeta) return dyn;

  if (CITY_COSTS[region]) {
    const b = CITY_COSTS[region];
    return {
      ...b,
      sourceMeta: {
        type: 'city_numbeo_scaled',
        city: region,
        capital: b.capital,
        kmFromCapital: 0,
        asOf: b.asOf,
        confidence: b.confidence,
        housingSource: b.housingSource,
        listings: b.listings,
        note: 'Housing from this city’s own rent listings where there are enough; other lines scaled from the Delhi dignity basket using Numbeo crowd prices. Not Anker/NSS line items.',
      },
    };
  }

  const stored = getStoredTown(region);
  if (stored) {
    const state = stored.state;
    return withTownMeta({
      ...stored.costs,
      wageIdx: wageIdxForState(state),
      ancillaryIdx: stored.ancillaryIdx,
      parentState: state,
      confidence: stored.confidence,
      asOf: RENTS_AS_OF,
      source: 'two_city',
      pricing: stored.pricing,
    }, region, stored.name);
  }

  // Picker cities without full price data of their own.
  const place = HUB_CITIES[region] || PRESET_CITIES[region];
  if (place) return withTownMeta(priceTown(place), region);

  return resolveRural(region) || resolvePreset(region);
}

/** "Rural <state>": a typical small town less 18%. Wages keep the rural scaler. */
function resolveRural(region) {
  const state = RURAL_PARENT[region];
  const typical = state && typicalTownCosts(state);
  if (!typical) return null;
  const f = PRICING.VILLAGE_FACTOR;
  return {
    ...Object.fromEntries(COST_CATS.map((c) => [c, round50(typical.costs[c] * f)])),
    wageIdx: REGION_WAGE_IDX[region],
    ancillaryIdx: +(typical.ancillaryIdx * f).toFixed(3),
    parentState: state,
    confidence: 'low',
    asOf: RENTS_AS_OF,
    source: 'village_estimate',
    sourceMeta: {
      type: 'village_estimate',
      city: region,
      towns: typical.towns,
      asOf: RENTS_AS_OF,
      confidence: 'low',
      note: 'Statewide village estimate: the middle cost of this state’s small towns, less 18%. Not Anker/NSS line items.',
    },
  };
}

/** Statewide presets: the state capital's Numbeo basket with distance decay. */
function resolvePreset(region) {
  const parent = parentOfRegion(region);
  const capitalKey = STATE_CAPITAL[parent] || STATE_CAPITAL[region];
  if (!capitalKey) return null;
  const km = REGION_KM[region];
  if (km == null) return null;

  const wageIdx = REGION_WAGE_IDX[region] ?? CITY_WAGE_IDX[capitalKey];
  const derived = deriveFromCapital(capitalKey, km, {
    wageIdx,
    parentState: parent,
    multipliers: REGION_MULTIPLIERS[region],
  });
  if (!derived) return null;
  // Cross-state hub (e.g. Puducherry ← Chennai, Manipur ← Guwahati) is a proxy.
  if (CITY_PARENT[capitalKey] && CITY_PARENT[capitalKey] !== parent && derived.confidence === 'high') {
    derived.confidence = 'medium';
  }

  const proxy = (
    (parent === 'Gujarat' && capitalKey === 'Ahmedabad' && 'Gandhinagar has no Numbeo page; Ahmedabad (25 km) is the capital proxy. ') ||
    (parent === 'Andhra_Pradesh' && 'Statewide preset: Hyderabad decayed by distance. ') ||
    (parent === 'Himachal_Pradesh' && 'Shimla has no Numbeo page; Dehradun is the hill-capital analogue. ') ||
    (['Tripura','Meghalaya','Manipur','Nagaland','Mizoram','Arunachal_Pradesh','Sikkim'].includes(parent) &&
      'No Numbeo page for this capital; derived from Guwahati (nearest observed hub). ') ||
    (region === 'Puducherry' && 'No Numbeo page; derived from Chennai (135 km). ') ||
    (region === 'Andaman_Nicobar' && 'Island adjustment from Chennai — not a 1,400 km decay. ') ||
    (region === 'Ladakh' && 'Highland adjustment from Srinagar. ') ||
    ''
  );

  return {
    ...derived,
    sourceMeta: {
      type: 'derived_from_capital',
      city: region,
      capital: capitalKey,
      kmFromCapital: km,
      asOf: derived.asOf,
      confidence: derived.confidence,
      note: `${proxy}Cost basket derived from ${capitalKey} using ~${km} km distance decay (housing falls faster than food). Not Anker/NSS.`.trim(),
    },
  };
}

export function pickCostCats(basket) {
  const out = {};
  for (const cat of COST_CATS) out[cat] = basket[cat];
  return out;
}

// Keep CITY_PARENT lookups working for derived NE / AP / HP capitals.
CITY_PARENT.Amaravati = 'Andhra_Pradesh';
CITY_PARENT.Shimla = 'Himachal_Pradesh';
CITY_PARENT.Imphal = 'Manipur';
CITY_PARENT.Shillong = 'Meghalaya';
CITY_PARENT.Aizawl = 'Mizoram';
CITY_PARENT.Kohima = 'Nagaland';
CITY_PARENT.Itanagar = 'Arunachal_Pradesh';
CITY_PARENT.Agartala = 'Tripura';
CITY_PARENT.Gangtok = 'Sikkim';
CITY_PARENT.Leh = 'Ladakh';
CITY_PARENT.Puducherry = 'Puducherry';
CITY_PARENT.Andaman_Nicobar = 'Andaman_Nicobar';
CITY_PARENT.Jammu_Kashmir = 'Jammu_Kashmir';
CITY_PARENT.Ladakh = 'Ladakh';
for (const [id, parent] of Object.entries(RURAL_PARENT)) {
  CITY_PARENT[id] = parent;
}
// Hubs are added after CITY_COSTS is built, so they never act as price sources.
for (const [key, h] of Object.entries(HUB_CITIES)) CITY_PARENT[key] = h.state;
