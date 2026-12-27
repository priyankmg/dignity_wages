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
const GEO_CACHE_TTL_MS = 10 * 60 * 1000;
/** @type {Map<string, { t: number, data: object }>} */
const ipGeoCache = new Map();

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
  const cached = ipGeoCache.get(clean);
  if (cached && Date.now() - cached.t < GEO_CACHE_TTL_MS) return cached.data;
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(clean)}?fields=status,country,regionName,city`,
      { signal: AbortSignal.timeout(GEO_TIMEOUT_MS) }
    );
    if (!res.ok) return {};
    const data = await res.json();
    if (data.status !== 'success') return {};
    const result = {
      ip_country: data.country || null,
      ip_region:  data.regionName || null,
      ip_city:    data.city || null,
    };
    ipGeoCache.set(clean, { t: Date.now(), data: result });
    return result;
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

/**
 * Parse a friendly browser name from the User-Agent header.
 * Note: every modern browser UA starts with "Mozilla/5.0" for legacy
 * compatibility — that does NOT mean the user is on Firefox/Mozilla.
 * Safari looks like: Mozilla/5.0 … AppleWebKit/… Version/x Safari/x
 */
export function parseOs(ua) {
  if (!ua) return null;
  const s = String(ua);
  if (/Windows/i.test(s)) return 'Windows';
  if (/Android/i.test(s)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(s)) return 'iOS';
  if (/Mac OS X|Macintosh/i.test(s)) return 'macOS';
  if (/Linux/i.test(s)) return 'Linux';
  return 'Other';
}

/** Short visitor label such as "Chrome on Windows". */
export function browserLabel(ua) {
  const browser = parseBrowser(ua);
  const os = parseOs(ua);
  if (browser && os) return `${browser} on ${os}`;
  return browser || os || null;
}

export function parseBrowser(ua) {
  if (!ua) return null;
  const s = String(ua);
  if (/Edg\//.test(s)) return 'Edge';
  if (/OPR\/|Opera\//.test(s)) return 'Opera';
  if (/SamsungBrowser\//.test(s)) return 'Samsung Internet';
  if (/Firefox\//.test(s)) return 'Firefox';
  if (/Chrome\//.test(s) || /CriOS\//.test(s)) return 'Chrome';
  // Real Safari: has Safari/ + Version/, and is not Chrome/Chromium
  if (/Safari\//.test(s) && /Version\//.test(s) && !/Chrome\//.test(s) && !/Chromium\//.test(s)) {
    return 'Safari';
  }
  if (/Safari\//.test(s) && !/Chrome\//.test(s)) return 'Safari';
  if (/MSIE |Trident\//.test(s)) return 'Internet Explorer';
  return 'Other';
}

export function isMobileUserAgent(ua) {
  if (!ua) return false;
  return /Mobile|Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(String(ua));
}
