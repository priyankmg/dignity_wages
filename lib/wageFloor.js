// Verified statutory day-rates, sourced from primary government notifications.
// Only add entries here after confirming a primary source (state gazette /
// labour department notification) — do not estimate or infer.

import { parentStateOf } from './cityCosts.js';

export const VERIFIED_MIN_DAY = {
  IN: {
    Plantations: {
      Assam: {
        rate: 280,
        source:
          'Assam Minimum Wages Advisory Board — Tea Plantation Workers (Brahmaputra Valley)',
        effectiveDate: '2026-04-01',
        verifiedDate: '2026-07-22',
      },
      Rural_Assam: {
        rate: 280,
        source: 'same as Assam — no separate rural tea garden schedule',
        effectiveDate: '2026-04-01',
        verifiedDate: '2026-07-22',
      },
      Kerala: {
        rate: 349.21,
        source:
          'Kerala Gazette G.O.(P)No. 74/2025/LBR, S.R.O. No. 929/2025 — Tea Plantations, Field Workers (basic; DA additional, CPI-indexed quarterly)',
        effectiveDate: '2023-01-01',
        verifiedDate: '2026-07-22',
      },
    },
    Construction: {
      Uttar_Pradesh: {
        rate: 435.14,
        source: 'UP Labour Dept notification, via SGCMS regulatory update',
        effectiveDate: '2026-04-01',
        verifiedDate: '2026-07-22',
      },
      Bihar: {
        rate: 436,
        source: 'Bihar Labour Resources Dept notification, via TeamLease RegTech',
        effectiveDate: '2026-04-01',
        verifiedDate: '2026-07-22',
      },
      Odisha: {
        rate: 472,
        source: 'Odisha Labour & ESI Dept notification, via SGCMS regulatory update',
        effectiveDate: '2026-04-01',
        verifiedDate: '2026-07-22',
      },
    },
  },
};

const UNVERIFIED_NOTE =
  'Statutory reference uses the state general minimum wage schedule; no industry-specific sectoral rate has been verified yet for this combination.';

/**
 * Two-tier trust model for the statutory wage floor.
 * Verified industry×region cells may raise the floor via day-rate × 26.
 * Unverified minDay must NOT override the state general-schedule regionMin.
 */
export function resolveWageFloor({ country, industry, region, regionMin }) {
  const parent = parentStateOf(region);
  const verified =
    VERIFIED_MIN_DAY[country]?.[industry]?.[region] ||
    (parent ? VERIFIED_MIN_DAY[country]?.[industry]?.[parent] : null) ||
    null;
  const wageFloorConfidence = verified ? 'verified' : 'unverified_generic';
  const effectiveMin =
    wageFloorConfidence === 'verified'
      ? Math.max(regionMin, verified.rate * 26)
      : regionMin;

  return {
    verified,
    wageFloorConfidence,
    effectiveMin: Math.round(effectiveMin),
    wageFloorSource: verified
      ? { type: 'verified', ...verified }
      : { type: 'unverified_generic', note: UNVERIFIED_NOTE },
  };
}
