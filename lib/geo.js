// lib/geo.js
// Shared IP + coarse geolocation helpers for audit and feedback APIs.
//
// Preference order:
//   1. Vercel geo headers (x-vercel-ip-*) — no outbound call, works on mobile
//   2. ip-api.com lookup as fallback (local/dev or non-Vercel hosts)
//
// City/region is approximate — mobile carrier NATs often resolve to a
// regional gateway, not GPS precision.

const GEO_TIMEOUT_MS = 3000;

function header(req, name) {
  const v = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  if (v == null || v === '') return null;
  const s = Array.isArray(v) ? v[0] : String(v);
  try { return decodeURIComponent(s); } catch { return s; }
}

export function getClientIp(req) {
  // Vercel / proxies put the real client IP first in x-forwarded-for
  const forwarded = header(req, 'x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  const realIp = header(req, 'x-real-ip');
  if (realIp) return realIp.trim();
  return req.socket?.remoteAddress || req.connection?.remoteAddress || null;
}

/** Prefer Vercel edge geo headers; no network required. */
export function getGeoFromVercelHeaders(req) {
  const country = header(req, 'x-vercel-ip-country');
  const region  = header(req, 'x-vercel-ip-country-region');
  const city    = header(req, 'x-vercel-ip-city');
  if (!country && !region && !city) return {};
  return {
    ip_country: country || null,
    ip_region:  region || null,
    ip_city:    city || null,
  };
}

export async function getGeoFromIp(ip) {
  if (!ip || ip === '::1' || ip === '127.0.0.1') return {};
  // Strip IPv6-mapped IPv4 prefix if present (::ffff:1.2.3.4)
  const clean = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(clean)}?fields=status,country,regionName,city`,
      { signal: AbortSignal.timeout(GEO_TIMEOUT_MS) }
    );
    if (!res.ok) return {};
    const data = await res.json();
    if (data.status !== 'success') return {};
    return {
      ip_country: data.country || null,
      ip_region:  data.regionName || null,
      ip_city:    data.city || null,
    };
  } catch {
    return {};
  }
}

/** Resolve geo for a request: Vercel headers first, then IP lookup. */
export async function resolveRequestGeo(req) {
  const fromHeaders = getGeoFromVercelHeaders(req);
  if (fromHeaders.ip_country || fromHeaders.ip_city) return fromHeaders;
  return getGeoFromIp(getClientIp(req));
}
