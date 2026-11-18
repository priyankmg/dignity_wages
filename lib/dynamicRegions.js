// Ephemeral region baskets for geocode-validated cities (not persisted to disk).

const TTL_MS = 48 * 60 * 60 * 1000;

/** @type {Map<string, { basket: object, meta: object, expires: number }>} */
const store = new Map();

function slugPart(s) {
  return String(s || '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);
}

export function dynamicRegionId(stateValue, placeName) {
  return `Dyn_${slugPart(stateValue)}_${slugPart(placeName)}`;
}

export function registerDynamicRegion(id, basket, meta) {
  const full = {
    ...basket,
    sourceMeta: meta,
  };
  store.set(id, {
    basket: full,
    meta,
    expires: Date.now() + TTL_MS,
  });
  return id;
}

export function getDynamicRegionBasket(id) {
  const row = store.get(id);
  if (!row) return null;
  if (row.expires < Date.now()) {
    store.delete(id);
    return null;
  }
  return row.basket;
}

export function isValidDynamicRegion(region) {
  return Boolean(getDynamicRegionBasket(region));
}