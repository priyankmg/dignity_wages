// Server-side: validate a typed city via Nominatim, map to picker or dynamic basket.

import {
  CITY_PARENT,
  CITY_COSTS,
  NUMBEO_NOV_2026,
  deriveFromObservedCity,
  scaleCityBasket,
} from './cityCosts.js';
import { CITY_COORDS, nearestObservedCity } from './cityCoords.js';
import {
  searchPlacesInIndia,
  pickBestPlace,
  matchNumbeoCityKey,
} from './geocode.js';
import {
  allLocationsInState,
  resolveTypedLocation,
  findLocationAcrossStates,
  STATES_IN,
} from './locations.js';
import { dynamicRegionId, registerDynamicRegion } from './dynamicRegions.js';

const NUMBEO_KEYS = Object.keys(NUMBEO_NOV_2026);
const OBSERVED_COST_CITIES = Object.keys(CITY_PARENT).filter((k) => CITY_COORDS[k]);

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

  const pickerHit = resolveTypedLocation(state, q);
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

  const numbeoKey = matchNumbeoCityKey(place.cityLabel, q, NUMBEO_KEYS);
  const pickerNumbeo = numbeoKey && resolveTypedLocation(state, numbeoKey);
  if (pickerNumbeo) {
    return {
      ok: true,
      region: pickerNumbeo,
      method: 'picker',
      cityLabel: place.cityLabel,
    };
  }

  const nearest = nearestObservedCity(place.lat, place.lon, OBSERVED_COST_CITIES);
  if (!nearest) {
    return {
      ok: false,
      code: 'unmapped',
      error: 'Could not map this location to a cost model. Choose a city from the list.',
      suggestions: pickerSuggestions(state),
    };
  }

  const dynId = dynamicRegionId(state, place.cityLabel);

  if (numbeoKey && CITY_COSTS[numbeoKey] && numbeoKey !== nearest.cityKey) {
    const basket = CITY_COSTS[numbeoKey];
    const meta = {
      type: 'city_numbeo_scaled',
      city: dynId,
      displayName: place.cityLabel,
      capital: numbeoKey,
      kmFromCapital: 0,
      asOf: basket.asOf,
      confidence: basket.confidence,
      note: `${place.cityLabel} matched published cost data (${numbeoKey}). Used for this session.`,
    };
    registerDynamicRegion(dynId, basket, meta);
    return {
      ok: true,
      region: dynId,
      method: 'numbeo_online',
      cityLabel: place.cityLabel,
      nearestCity: numbeoKey,
      distanceKm: 0,
      message: `${place.cityLabel} uses observed cost data for ${numbeoKey}.`,
    };
  }

  if (numbeoKey && !CITY_COSTS[numbeoKey]) {
    const scaled = scaleCityBasket(numbeoKey);
    if (scaled) {
      const meta = {
        type: 'city_numbeo_scaled',
        city: dynId,
        displayName: place.cityLabel,
        capital: numbeoKey,
        kmFromCapital: 0,
        asOf: scaled.asOf,
        confidence: scaled.confidence,
        note: `${place.cityLabel} matched Numbeo ratios for ${numbeoKey} (session only).`,
      };
      registerDynamicRegion(dynId, scaled, meta);
      return {
        ok: true,
        region: dynId,
        method: 'numbeo_online',
        cityLabel: place.cityLabel,
        nearestCity: numbeoKey,
        distanceKm: 0,
        message: `${place.cityLabel} mapped to cost data for ${numbeoKey}.`,
      };
    }
  }

  const derived = deriveFromObservedCity(nearest.cityKey, nearest.km, {
    parentState: state,
    confidence: nearest.km > 150 ? 'low' : nearest.km > 80 ? 'medium' : 'medium',
  });

  if (!derived) {
    return {
      ok: false,
      code: 'cost_unavailable',
      error: 'Could not estimate costs for this place. Choose a city from the list.',
      suggestions: pickerSuggestions(state),
    };
  }

  const meta = {
    type: 'derived_from_observed_city',
    city: dynId,
    displayName: place.cityLabel,
    capital: nearest.cityKey,
    kmFromCapital: nearest.km,
    asOf: derived.asOf,
    confidence: derived.confidence,
    note: `${place.cityLabel} validated online. Costs derived from ${nearest.cityKey} with ~${nearest.km} km distance decay (housing falls faster than food).`,
  };
  registerDynamicRegion(dynId, derived, meta);

  return {
    ok: true,
    region: dynId,
    method: 'decay',
    cityLabel: place.cityLabel,
    nearestCity: nearest.cityKey,
    distanceKm: nearest.km,
    message: `${place.cityLabel} is ~${nearest.km} km from ${nearest.cityKey}. Costs use distance decay from that city.`,
  };
}