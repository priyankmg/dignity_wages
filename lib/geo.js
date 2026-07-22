// lib/geo.js
// Shared IP + coarse geolocation helpers for audit and feedback APIs.
// Uses ip-api.com (free, no key). City/region is approximate — especially
// for mobile carriers that NAT many devices through a regional gateway.

const GEO_TIMEOUT_MS = 3000;

export function getClientIp(req) {
  // Vercel / proxies put the real client IP first in x-forwarded-for
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return forwarded.split(',')[0].trim();
  // x-real-ip is set by some edge proxies
  const realIp = req.headers['x-real-ip'];
  if (realIp) return String(realIp).trim();
  return req.socket?.remoteAddress || req.connection?.remoteAddress || null;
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
