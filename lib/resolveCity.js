// Server-side: turn a typed place into a region id the DWI API understands.
// Order: picker city → stored town table → picker city in another state → geocoder.

import { priceTown, withTownMeta } from './cityCosts.js';
import { haversineKm } from './locationPricing.js';
import { searchPlacesInIndia, pickBestPlace } from './geocode.js';
import {
  allLocationsInState,
  resolveTypedLocation,
  findLocationAcrossStates,
  isExactLocationName,
  STATES_IN,
} from './locations.js';
import { dynamicRegionId, registerDynamicRegion } from './dynamicRegions.js';
import { findStoredTown, nearestStoredTown } from './townTable.js';
import { upDistrictOf } from './upMinWage.js';

// The geocoder and the table may disagree by a few km on a town's centre.
const SAME_TOWN_KM = 25;

export function pickerSuggestions(state) {
  return allLocationsInState(state).map((c) => ({
    value: c.value,
    label: c.label,
    kind: c.kind,
  }));
}

export async function resolveCityOnline({ state, query }) {
  const q = String(query || '').trim();
  if (!state || !q) {
    return { ok: false, code: 'missing_input', error: 'State and city name required' };
  }

  const stateLabel = STATES_IN.find((s) => s.value === state)?.label ?? state;

  const townResult = (town, label) => ({
    ok: true,
    region: town.id,
    method: 'town',
    cityLabel: label || town.name,
    pricing: town.pricing,
  });

  // An exact town name beats a partial match on a picker city.
  const pickerHit = resolveTypedLocation(state, q);
  const stored = state === 'Delhi' ? null : findStoredTown(state, q);
  if (stored && !(pickerHit && isExactLocationName(state, pickerHit, q))) return townResult(stored);
  if (pickerHit) {
    return {
      ok: true,
      region: pickerHit,
      method: 'picker',
      cityLabel: allLocationsInState(state).find((c) => c.value === pickerHit)?.label ?? q,
    };
  }

  // A listed city from another state: use that state instead of asking the
  // geocoder, which can return a place in the selected state under a wrong name
  // (e.g. "Mumbai" with Tamil Nadu selected came back as Chennai).
  for (const st of STATES_IN) {
    if (st.value === state) continue;
    const region = resolveTypedLocation(st.value, q);
    if (!region) continue;
    return {
      ok: true,
      region,
      state: st.value,
      stateLabel: st.label,
      method: 'picker_other_state',
      cityLabel: allLocationsInState(st.value).find((c) => c.value === region)?.label ?? q,
    };
  }

  let places;
  try {
    places = await searchPlacesInIndia(q, state);
  } catch {
    return {
      ok: false,
      code: 'geocode_unavailable',
      error: 'Could not verify the city name online. Try again in a moment.',
      suggestions: pickerSuggestions(state),
    };
  }

  if (!places.length) {
    const cross = findLocationAcrossStates(q);
    return {
      ok: false,
      code: 'not_found',
      error: 'City name not found. Check spelling, pick a nearby listed city, or choose from the options below.',
      suggestions: pickerSuggestions(state),
      maybeOtherState: cross
        ? { state: cross.state, stateLabel: cross.stateLabel, cityLabel: cross.cityLabel, region: cross.region }
        : null,
    };
  }

  const place = pickBestPlace(places, state, q);
  if (!place) {
    return {
      ok: false,
      code: 'not_found',
      error: 'City name not found. Check spelling or choose from the available options.',
      suggestions: pickerSuggestions(state),
    };
  }

  if (place.stateInferred && place.stateInferred !== state) {
    const cross = findLocationAcrossStates(q) || {
      state: place.stateInferred,
      stateLabel: STATES_IN.find((s) => s.value === place.stateInferred)?.label,
      cityLabel: place.cityLabel,
      region: null,
    };
    return {
      ok: false,
      code: 'wrong_state',
      error: `${place.cityLabel} is in ${cross.stateLabel || place.stateInferred}, not ${stateLabel}.`,
      suggestions: pickerSuggestions(state),
      maybeOtherState: cross,
    };
  }

  // The geocoder may return a listed city's name for a query in another script.
  // Use the listed entry so the same city always gives the same figure.
  const placeName = String(place.cityLabel || '').trim().toLowerCase();
  const listed = allLocationsInState(state).find(
    (c) => c.label.toLowerCase() === placeName || (c.aliases || []).includes(placeName),
  );
  if (listed) {
    return { ok: true, region: listed.value, method: 'picker', cityLabel: listed.label };
  }

  // Delhi (NCT) is one market with one figure.
  if (state === 'Delhi') {
    return { ok: true, region: 'Delhi', method: 'picker', cityLabel: place.cityLabel };
  }

  const known = findStoredTown(state, place.cityLabel);
  if (known && haversineKm(place.lat, place.lon, known.lat, known.lon) <= SAME_TOWN_KM) {
    return townResult(known);
  }

  // A village or small town that is not in the table: same formula, live, from
  // its coordinates. No rent is looked up online.
  const dynId = dynamicRegionId(state, place.cityLabel);
  const basket = priceTown({ lat: place.lat, lon: place.lon, state });
  if (state === 'Uttar_Pradesh') {
    // The legal minimum depends on the district: take the closest known town's.
    basket.upDistrict = upDistrictOf(nearestStoredTown(state, place.lat, place.lon)?.id);
  }
  registerDynamicRegion(dynId, withTownMeta(basket, dynId, place.cityLabel));
  return {
    ok: true,
    region: dynId,
    method: 'town',
    cityLabel: place.cityLabel,
    pricing: basket.pricing,
  };
}
