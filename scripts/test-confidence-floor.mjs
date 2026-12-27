// scripts/test-confidence-floor.mjs
// Unit + synthetic summary checks for the confidence-tiered wage floor.

import {
  overallConfidence,
  generateSummary,
  generateSummaryHi,
} from '../lib/confidenceSummary.js';
import { resolveWageFloor } from '../lib/wageFloor.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// ── overallConfidence rules ──────────────────────────────────────────────────
assert(
  overallConfidence({
    dataCoverageLevel: 'high',
    verdictConfidence: 0.9,
    wageFloorConfidence: 'verified',
    verdict: 'dignity_crisis',
  }) === 'high',
  'high path failed'
);
assert(
  overallConfidence({
    dataCoverageLevel: 'medium',
    verdictConfidence: 0.8,
    wageFloorConfidence: 'unverified_generic',
    verdict: 'cost_adjusted_down',
  }) === 'low',
  'cost_adjusted_down + unverified must be low'
);
assert(
  overallConfidence({
    dataCoverageLevel: 'none',
    verdictConfidence: 0.9,
    wageFloorConfidence: 'verified',
    verdict: 'cost_accurate',
  }) === 'low',
  'none coverage must be low'
);
assert(
  overallConfidence({
    dataCoverageLevel: 'medium',
    verdictConfidence: 0.5,
    wageFloorConfidence: 'verified',
    verdict: 'cost_accurate',
  }) === 'low',
  'low verdictConfidence must be low'
);

// ── wage floor trust model ───────────────────────────────────────────────────
const assamFloor = resolveWageFloor({
  country: 'IN',
  industry: 'Plantations',
  region: 'Assam',
  regionMin: 10354,
});
assert(assamFloor.wageFloorConfidence === 'verified', 'Assam verified');
assert(
  assamFloor.effectiveMin === Math.round(Math.max(10354, 280 * 26)),
  `Assam floor=${assamFloor.effectiveMin}`
);

const patnaFloor = resolveWageFloor({
  country: 'IN',
  industry: 'Construction',
  region: 'Patna',
  regionMin: 11336,
});
assert(patnaFloor.wageFloorConfidence === 'verified', 'Patna inherits Bihar Construction');
assert(
  patnaFloor.effectiveMin === Math.round(Math.max(11336, 436 * 26)),
  `Patna floor=${patnaFloor.effectiveMin}`
);

const karnatakaFloor = resolveWageFloor({
  country: 'IN',
  industry: 'Construction',
  region: 'Karnataka',
  regionMin: 16000,
});
assert(karnatakaFloor.wageFloorConfidence === 'unverified_generic', 'Karnataka unverified');
assert(karnatakaFloor.effectiveMin === 16000, 'Karnataka must equal regionMin');

const upFloor = resolveWageFloor({
  country: 'IN',
  industry: 'Construction',
  region: 'Uttar_Pradesh',
  regionMin: 11314,
});
assert(upFloor.wageFloorConfidence === 'verified', 'UP Construction verified');
assert(
  upFloor.effectiveMin === Math.round(Math.max(11314, 435.14 * 26)),
  `UP floor=${upFloor.effectiveMin}`
);

// When verified day-rate monthly is BELOW regionMin, regionMin wins
const keralaFloor = resolveWageFloor({
  country: 'IN',
  industry: 'Plantations',
  region: 'Kerala',
  regionMin: 13500,
});
assert(
  keralaFloor.effectiveMin === Math.round(Math.max(13500, 349.21 * 26)),
  'Kerala Plantations max(regionMin, verified*26)'
);

// ── summary plain language ───────────────────────────────────────────────────
const sample = {
  input: { industry: 'Textiles_Garment', region: 'Tamil_Nadu' },
  dwi: { hourly: 52, monthly: 10800, gap: 1200, surplus: 0 },
  wages: { effectiveMinWage: 9600 },
  verdict: { assessment: 'cost_accurate', confidence: 0.9 },
  confidence: {
    overall: 'medium',
    wageFloorSource: { type: 'unverified_generic', note: 'x' },
  },
  dataCoverage: { level: 'high' },
};
const en = generateSummary(sample);
assert(!/lifestyle score|Maslow|Model B|\bverdict\b|buffer/i.test(en), `jargon: ${en}`);
assert(en.includes('₹52/hour'), en);
assert(en.includes('10,800'), en);
assert(/general reference/.test(en), en);
console.log('EN sample summary:\n', en);

const hi = generateSummaryHi(sample);
assert(hi.includes('मध्यम'), hi);
assert(hi.includes('₹52/घंटा'), hi);
console.log('\nHI sample summary:\n', hi);

const assamSample = {
  input: { industry: 'Plantations', region: 'Assam' },
  dwi: {
    hourly: +(assamFloor.effectiveMin / 208).toFixed(2),
    monthly: assamFloor.effectiveMin,
    gap: 0,
    surplus: 0,
  },
  wages: { effectiveMinWage: assamFloor.effectiveMin },
  verdict: { assessment: 'dignity_crisis', confidence: 0.9 },
  confidence: {
    overall: 'high',
    wageFloorSource: { type: 'verified', rate: 280 },
  },
};
const assamSummary = generateSummary(assamSample);
assert(!/We rate this estimate/.test(assamSummary), 'high conf should omit reason sentence');
console.log('\nAssam-style high-conf summary:\n', assamSummary);

const belowLegal = {
  input: { industry: 'Textiles_Garment', region: 'Tiruppur' },
  dwi: { hourly: 53.1, monthly: 11044, gap: 0, surplus: 2456, belowLegalMin: true },
  wages: { effectiveMinWage: 13500 },
  verdict: { assessment: 'cost_accurate', confidence: 0.9 },
  confidence: {
    overall: 'medium',
    wageFloorSource: { type: 'unverified_generic', note: 'x' },
  },
  dataCoverage: { level: 'high' },
};
const belowEn = generateSummary(belowLegal);
assert(belowEn.includes('11,044'), belowEn);
assert(belowEn.includes('13,500'), belowEn);
assert(/model's own estimate/.test(belowEn), belowEn);
assert(/shown beside it/.test(belowEn), belowEn);
assert(!/This is ₹/.test(belowEn) || !/less than the government/.test(belowEn), belowEn);
console.log('\nBelow-legal summary:\n', belowEn);

const belowHi = generateSummaryHi(belowLegal);
assert(belowHi.includes('11,044'), belowHi);
assert(/मॉडल का अपना अनुमान/.test(belowHi), belowHi);

console.log('\nAll unit checks passed.');
