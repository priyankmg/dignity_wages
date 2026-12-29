// lib/dwiInput.js — shared validation for /api/dwi

import { INDUSTRIES } from './industries.js';
import { allPickerRegionIds } from './locations.js';
import { isValidDynamicRegion } from './dynamicRegions.js';
import { getStoredTown } from './townTable.js';

const INDUSTRY_IN = new Set(
  INDUSTRIES.filter((i) => i.available.includes('IN')).map((i) => i.value),
);
const REGION_IDS = allPickerRegionIds();
const EMP_TYPES = new Set(['wage_employed', 'own_account_household']);

export function normalizeDwiInput(body) {
  const country = body?.country;
  const industry = body?.industry;
  const region = body?.region;
  let familySize = parseInt(body?.familySize, 10);
  const employment_type = body?.employment_type ?? 'wage_employed';

  if (!country || country !== 'IN') {
    return { ok: false, status: 400, error: 'Only country IN is supported' };
  }
  if (!industry || !INDUSTRY_IN.has(industry)) {
    return { ok: false, status: 400, error: 'Invalid or missing industry' };
  }
  if (!region || (!REGION_IDS.has(region) && !getStoredTown(region) && !isValidDynamicRegion(region))) {
    return { ok: false, status: 400, error: 'Invalid or missing region' };
  }
  if (!EMP_TYPES.has(employment_type)) {
    return { ok: false, status: 400, error: 'Invalid employment_type' };
  }
  if (!Number.isFinite(familySize)) familySize = 3;
  familySize = Math.min(6, Math.max(1, familySize));

  return {
    ok: true,
    country,
    industry,
    region,
    familySize,
    employment_type,
  };
}