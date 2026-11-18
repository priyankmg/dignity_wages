// lib/abuseGuard.js
// In-memory guards against bulk DWI scraping (per serverless instance).
// Tuned to allow family-slider repeats and manual exploration; block rapid
// enumeration across many industry×region pairs.

import { getClientIp } from './geo.js';

const WINDOW_MS = 5 * 60 * 1000;
const HISTORY_MS = 10 * 60 * 1000;
const MAX_REQUESTS_10M = parseInt(process.env.DI_ABUSE_MAX_REQ_10M || '180', 10);
const ENUM_UNIQUE_PAIRS = parseInt(process.env.DI_ABUSE_ENUM_PAIRS || '22', 10);
const ENUM_HARD_UNIQUE = parseInt(process.env.DI_ABUSE_ENUM_HARD || '40', 10);
const FAST_AVG_MS = parseInt(process.env.DI_ABUSE_FAST_MS || '2200', 10);
const BLOCK_MS = parseInt(process.env.DI_ABUSE_BLOCK_MS || String(30 * 60 * 1000), 10);
const SESSION_BURST_MAX = parseInt(process.env.DI_ABUSE_SESSION_BURST || '90', 10);

/** @type {Map<string, { blockedUntil: number, hits: { t: number, pair: string, sessionId: string|null }[] }>} */
const byIp = new Map();

function prune(hits, now) {
  return hits.filter((h) => now - h.t < HISTORY_MS);
}

function sessionIdFromReq(req) {
  const raw = req.headers['x-dwi-session'];
  if (!raw) return null;
  const s = Array.isArray(raw) ? raw[0] : String(raw);
  return s.slice(0, 64) || null;
}

/**
 * @returns {{ ok: true } | { ok: false, status: number, error: string, retryAfterSec: number }}
 */
export function guardDwiRequest(req, { industry, region }) {
  const ip = getClientIp(req) || 'unknown';
  const now = Date.now();
  const sessionId = sessionIdFromReq(req);
  const pair = `${industry}|${region}`;

  let bucket = byIp.get(ip);
  if (!bucket) {
    bucket = { blockedUntil: 0, hits: [] };
    byIp.set(ip, bucket);
  }

  if (bucket.blockedUntil > now) {
    const retryAfterSec = Math.ceil((bucket.blockedUntil - now) / 1000);
    return {
      ok: false,
      status: 429,
      error: 'rate_limited',
      retryAfterSec,
    };
  }

  bucket.hits = prune(bucket.hits, now);

  if (bucket.hits.length >= MAX_REQUESTS_10M) {
    bucket.blockedUntil = now + BLOCK_MS;
    return { ok: false, status: 429, error: 'rate_limited', retryAfterSec: Math.ceil(BLOCK_MS / 1000) };
  }

  if (sessionId) {
    const sessionHits = bucket.hits.filter((h) => h.sessionId === sessionId);
    if (sessionHits.length >= SESSION_BURST_MAX) {
      bucket.blockedUntil = now + BLOCK_MS;
      return { ok: false, status: 429, error: 'rate_limited', retryAfterSec: Math.ceil(BLOCK_MS / 1000) };
    }
  }

  const inWindow = bucket.hits.filter((h) => now - h.t < WINDOW_MS);
  const uniquePairs = new Set(inWindow.map((h) => h.pair));
  uniquePairs.add(pair);

  if (uniquePairs.size >= ENUM_HARD_UNIQUE) {
    bucket.blockedUntil = now + BLOCK_MS;
    return { ok: false, status: 429, error: 'enumeration', retryAfterSec: Math.ceil(BLOCK_MS / 1000) };
  }

  if (uniquePairs.size >= ENUM_UNIQUE_PAIRS && inWindow.length >= ENUM_UNIQUE_PAIRS) {
    const times = inWindow.map((h) => h.t).sort((a, b) => a - b);
    let sum = 0;
    for (let i = 1; i < times.length; i += 1) sum += times[i] - times[i - 1];
    const avg = times.length > 1 ? sum / (times.length - 1) : Infinity;
    if (avg < FAST_AVG_MS) {
      bucket.blockedUntil = now + BLOCK_MS;
      return { ok: false, status: 429, error: 'enumeration', retryAfterSec: Math.ceil(BLOCK_MS / 1000) };
    }
  }

  bucket.hits.push({ t: now, pair, sessionId });
  return { ok: true };
}