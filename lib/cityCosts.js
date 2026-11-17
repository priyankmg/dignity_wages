// lib/cityCosts.js
// City-level dignity cost baskets for India.
//
// Method: keep Delhi's existing "modest dignified" lumps as the reference
// basket, then scale each category by a Numbeo price ratio for that city.
// This is a relative cost-of-living scaler — not Anker, NSS, or rent/tariff
// line items. Housing stays ~77% of Numbeo 1BR outside centre (Delhi 12000
// vs 15477), not a full market 1BR.
//
// Transport blends monthly pass and gasoline so a cheap city bus pass
// (Mumbai ₹425) does not collapse the whole transport lump.
//
// Numbeo observations: crowd prices in INR, November 2026.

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

// Crowd-sourced city prices used only as *ratios vs Delhi*.
export const NUMBEO_NOV_2026 = {
  Delhi: {
    rent1brOut: 15477,
    utilities: 3773,
    monthlyPass: 1250,
    gasoline: 105.42,
    inexpensiveMeal: 375,
    fitness: 2664,
    family4ExclRent: 122279,
    confidence: 'reference',
  },
  Mumbai: {
    rent1brOut: 33433,
    utilities: 6595,
    monthlyPass: 425,
    gasoline: 107.88,
    inexpensiveMeal: 500,
    fitness: 2920,
    family4ExclRent: 134737,
    confidence: 'high',
  },
  Bangalore: {
    rent1brOut: 16492,
    utilities: 2827,
    monthlyPass: 1200,
    gasoline: 108.22,
    inexpensiveMeal: 300,
    fitness: 2435,
    family4ExclRent: 127870,
    confidence: 'high',
  },
  Kolkata: {
    rent1brOut: 10288,
    utilities: 4936,
    monthlyPass: 300,
    gasoline: 108.71,
    inexpensiveMeal: 200,
    fitness: 1382,
    family4ExclRent: 110786,
    confidence: 'medium',
  },
  Chennai: {
    rent1brOut: 11820,
    utilities: 3647,
    monthlyPass: 1000,
    gasoline: 106.95,
    inexpensiveMeal: 200,
    fitness: 1491,
    family4ExclRent: 112595,
    confidence: 'high',
  },
  Chandigarh: {
    rent1brOut: 12103,
    utilities: 3647,
    monthlyPass: 425,
    gasoline: 105.67,
    inexpensiveMeal: 300,
    fitness: 2824,
    family4ExclRent: 115365,
    confidence: 'medium',
  },
  Pune: {
    rent1brOut: 17200,
    utilities: 3991,
    monthlyPass: 1500,
    gasoline: 108.10,
    inexpensiveMeal: 400,
    fitness: 2210,
    family4ExclRent: 127922,
    confidence: 'high',
  },
  Patna: {
    rent1brOut: 5302,
    utilities: 4333,
    monthlyPass: 450,
    gasoline: 106.65,
    inexpensiveMeal: 200,
    fitness: 2485,
    family4ExclRent: 104716,
    confidence: 'low', // ~25 Numbeo contributors
  },
  Hyderabad: {
    rent1brOut: 13789,
    utilities: 3269,
    monthlyPass: 1400,
    gasoline: 110.17,
    inexpensiveMeal: 250,
    fitness: 2599,
    family4ExclRent: 121495,
    confidence: 'high',
  },
  Kanpur: {
    rent1brOut: 5977,
    utilities: 4013,
    monthlyPass: 600,
    gasoline: 104.65,
    inexpensiveMeal: 200,
    fitness: 1918,
    family4ExclRent: 103348,
    confidence: 'low', // ~18 Numbeo contributors
  },
  Jaipur: {
    rent1brOut: 10844,
    utilities: 4480,
    monthlyPass: 950,
    gasoline: 106.49,
    inexpensiveMeal: 350,
    fitness: 2100,
    family4ExclRent: 107451,
    confidence: 'medium',
  },
};

// Parent state/UT for statutory min wage, ASUSE, and coverage lookup.
export const CITY_PARENT = {
  Mumbai: 'Maharashtra',
  Bangalore: 'Karnataka',
  Kolkata: 'West_Bengal',
  Chennai: 'Tamil_Nadu',
  Chandigarh: 'Chandigarh',
  Pune: 'Maharashtra',
  Patna: 'Bihar',
  Hyderabad: 'Telangana',
  Kanpur: 'Uttar_Pradesh',
  Jaipur: 'Rajasthan',
};

// Prevailing-wage scaler: keep the parent state's costIdx so city baskets
// do not also inflate/deflate the P25/P50/P75 wage signal.
export const CITY_WAGE_IDX = {
  Mumbai: 0.97,
  Bangalore: 0.96,
  Kolkata: 0.78,
  Chennai: 0.88,
  Chandigarh: 0.92,
  Pune: 0.97,
  Patna: 0.52,
  Hyderabad: 0.90,
  Kanpur: 0.65,
  Jaipur: 0.72,
};

function round50(n) {
  return Math.round(n / 50) * 50;
}

export function scaleCityBasket(cityKey) {
  const city = NUMBEO_NOV_2026[cityKey];
  const delhi = NUMBEO_NOV_2026.Delhi;
  if (!city || cityKey === 'Delhi') return null;

  const housingR = city.rent1brOut / delhi.rent1brOut;
  const energyR = city.utilities / delhi.utilities;
  const foodR = city.family4ExclRent / delhi.family4ExclRent;
  const transR =
    0.5 * (city.monthlyPass / delhi.monthlyPass) +
    0.5 * (city.gasoline / delhi.gasoline);
  const socialR = city.inexpensiveMeal / delhi.inexpensiveMeal;
  const leisureR = city.fitness / delhi.fitness;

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
    confidence: city.confidence,
    asOf: NUMBEO_AS_OF,
    source: 'numbeo_nov_2026_scaled_from_delhi',
  };
}

export const CITY_COSTS = Object.fromEntries(
  Object.keys(CITY_PARENT).map((city) => [city, scaleCityBasket(city)]),
);

export function pickCostCats(basket) {
  const out = {};
  for (const cat of COST_CATS) out[cat] = basket[cat];
  return out;
}
