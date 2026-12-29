// lib/locationPricing.js
// Two-city pricing for any point in India (spec v2.2).
//
// Pure functions: every table is passed in, so the stored town table, the
// picker cities and geocoded places are all priced by exactly the same code.
//
// Housing      own median rent → blend → estimate from the two nearest cities.
// Other costs  the two nearest base cities (the ones with prices for all seven).
// There is no distance discount: it made the other six costs about 21% too low
// when each base city was hidden and predicted from its neighbours.

export const PRICING = {
  READY_LISTINGS: 8,        // a place with this many usable listings uses its own rent
  NEIGHBOUR_LISTINGS: 5,    // fewest listings a city needs to price the towns around it
  BLEND_PRIOR: 2,           // own share of a blend = n / (n + 2)
  SMOOTH_KM: 10,            // weight = 1 / (km + 10)^2
  SAME_PLACE_KM: 6,         // closer than this counts as the same place
  NEAR_METRO_KM: 40,        // inside this, average the estimate with and without the metro
  TOWN_HOUSING_FACTOR: 0.85, // neighbour rents run high for smaller towns
  VILLAGE_FACTOR: 0.82,     // village cost as a share of a typical small town in the state
  DELHI_MEDIAN_RENT: 15750, // Delhi median 1 BHK / 1 RK rent, December 2026
  DELHI_HOUSING: 12000,     // Delhi housing line the model is anchored to
  FAR_KM: 150,              // beyond this, a neighbour figure is low confidence
  SPARSE_KM: 150,           // no such city this close: also use thinner ones
  THIN_LISTINGS: 3,         // fewest listings a thin neighbour may have
};

export function round50(n) {
  return Math.round(n / 50) * 50;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Median monthly rent → the model's housing line (before rounding). */
export function rentToHousing(medianRent) {
  return (PRICING.DELHI_HOUSING * medianRent) / PRICING.DELHI_MEDIAN_RENT;
}

export function isReady(place) {
  return Boolean(place) && !place.hold && place.listings >= PRICING.READY_LISTINGS;
}

// `neighbour` lets a big city with few usable listings price the towns around it.
function canPriceOthers(place) {
  return !place.hold && place.listings > 0
    && (place.neighbour || place.listings >= PRICING.NEIGHBOUR_LISTINGS);
}

function twoNearest(lat, lon, places, skipId) {
  const out = [];
  for (const p of places) {
    if (p.id === skipId) continue;
    out.push({ id: p.id, km: haversineKm(lat, lon, p.lat, p.lon), place: p });
  }
  return out.sort((a, b) => a.km - b.km).slice(0, 2);
}

function weightedMean(pair, valueOf) {
  let sum = 0;
  let total = 0;
  for (const p of pair) {
    const w = 1 / (p.km + PRICING.SMOOTH_KM) ** 2;
    sum += w * valueOf(p.place);
    total += w;
  }
  return sum / total;
}

const publicPair = (pair) => pair.map((p) => ({ city: p.id, km: Math.round(p.km) }));

/** Housing line for a point, with the evidence behind it. */
export function priceHousing({ lat, lon }, rentPlaces) {
  const nearest = twoNearest(lat, lon, rentPlaces)[0];
  const here = nearest && nearest.km <= PRICING.SAME_PLACE_KM ? nearest.place : null;
  // A place searched without finding any rent must not hide one next door that has some.
  const withRent = twoNearest(lat, lon, rentPlaces.filter((p) => !p.hold && p.listings > 0))[0];
  const own = withRent && withRent.km <= PRICING.SAME_PLACE_KM ? withRent.place : here;
  const listings = own && !own.hold ? own.listings : 0;

  if (own && isReady(own)) {
    return {
      housing: round50(rentToHousing(own.medianRent)),
      source: 'own',
      listings,
      neighbours: [],
      nearMetro: null,
    };
  }

  const rentOf = (p) => rentToHousing(p.medianRent);
  const ready = rentPlaces.filter(canPriceOthers);
  // Metro rents spill into smaller towns, and a satellite's rent mostly
  // describes its metro, so neither is used as a neighbour elsewhere.
  let pair = twoNearest(lat, lon, ready.filter((p) => !p.metro && !p.satellite), own?.id);
  if (pair[0].km > PRICING.SPARSE_KM) {
    const thin = rentPlaces.filter((p) => !p.hold && !p.metro && !p.satellite && p.listings >= PRICING.THIN_LISTINGS);
    pair = twoNearest(lat, lon, thin, own?.id);
  }
  let estimate = weightedMean(pair, rentOf);
  let used = pair;

  const metro = twoNearest(lat, lon, rentPlaces.filter((p) => p.metro))[0];
  const nearMetro = metro && metro.km <= PRICING.NEAR_METRO_KM ? metro : null;
  if (nearMetro) {
    const withMetro = twoNearest(lat, lon, ready.filter((p) => p.metro || !p.satellite), own?.id);
    estimate = (estimate + weightedMean(withMetro, rentOf)) / 2;
    used = [...new Map([...withMetro, ...pair].map((p) => [p.id, p])).values()].slice(0, 2);
  } else if (!here?.core) {
    // The 97 listed cities are large enough that neighbour rents do not run high.
    estimate *= PRICING.TOWN_HOUSING_FACTOR;
  }

  if (listings > 0) {
    const n = listings;
    const k = PRICING.BLEND_PRIOR;
    estimate = (n * rentToHousing(own.medianRent) + k * estimate) / (n + k);
  }

  return {
    housing: round50(estimate),
    source: listings > 0 ? 'blend' : 'estimate',
    listings,
    neighbours: publicPair(used),
    nearMetro: nearMetro ? { city: nearMetro.id, km: Math.round(nearMetro.km) } : null,
  };
}

/** The other six cost lines for a point, plus the food index used for mobile and childcare. */
export function priceOtherCosts({ lat, lon }, baseCities, cats) {
  let pair = twoNearest(lat, lon, baseCities);
  if (pair[0].km <= PRICING.SAME_PLACE_KM) pair = pair.slice(0, 1);
  const costs = {};
  for (const cat of cats) costs[cat] = round50(weightedMean(pair, (p) => p.basket[cat]));
  const ancillaryIdx = +weightedMean(pair, (p) => p.basket.ancillaryIdx).toFixed(3);
  return { costs, ancillaryIdx, neighbours: publicPair(pair) };
}

/** How far a figure can be trusted. Never better than "medium" away from a base city. */
export function placeConfidence(housing, other) {
  if (housing.source === 'estimate') return 'low';
  if ((other.neighbours[0]?.km ?? 0) > PRICING.FAR_KM) return 'low';
  if (housing.source === 'blend' && housing.listings < 3) return 'low';
  return 'medium';
}
