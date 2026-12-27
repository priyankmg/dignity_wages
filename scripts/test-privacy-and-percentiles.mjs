// scripts/test-privacy-and-percentiles.mjs
// Source-level checks: persisted logs omit IP, Footwear is selectable,
// and self-employed wage percentiles stay on one source.

import fs from 'fs';
import { INDUSTRIES } from '../lib/industries.js';
import { browserLabel, parseBrowser, parseOs } from '../lib/geo.js';
import { normalizeDwiInput } from '../lib/dwiInput.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const audit = fs.readFileSync(new URL('../pages/api/audit.js', import.meta.url), 'utf8');
const feedback = fs.readFileSync(new URL('../pages/api/feedback.js', import.meta.url), 'utf8');
const contact = fs.readFileSync(new URL('../pages/api/contact.js', import.meta.url), 'utf8');
const disclaimer = fs.readFileSync(new URL('../pages/api/disclaimer.js', import.meta.url), 'utf8');
for (const [name, src] of [['audit', audit], ['feedback', feedback], ['contact', contact], ['disclaimer', disclaimer]]) {
  assert(!/ip_address/.test(src), `${name} still writes ip_address`);
  assert(!/\buser_agent\b/.test(src) || /user-agent/.test(src), `${name} still persists raw user_agent`);
}

assert(browserLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36') === 'Chrome on Windows', 'Chrome on Windows');
assert(parseBrowser('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15') === 'Safari', 'Safari');
assert(parseOs('Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0 Mobile Safari/537.36') === 'Android', 'Android');

const leather = INDUSTRIES.find((i) => i.value === 'Footwear_Leather');
assert(leather && leather.available.includes('IN'), 'Footwear_Leather must be selectable in India');
const parsed = normalizeDwiInput({
  country: 'IN',
  industry: 'Footwear_Leather',
  region: 'Ambur',
  familySize: 4,
});
assert(parsed.ok, `Ambur Footwear_Leather rejected: ${parsed.error}`);

const dwi = fs.readFileSync(new URL('../pages/api/dwi.js', import.meta.url), 'utf8');
assert(/wageP25,\s*\n\s*wageP50,\s*\n\s*wageP75,/.test(dwi), 'own-account path must expose wage percentiles');
assert(/realWageP25:\s+wageP25/.test(dwi), 'own-account p25 must come from the wage source');
assert(/realWageP75:\s+wageP75/.test(dwi), 'own-account p75 must come from the wage source');
assert(!/Math\.max\(\s*costWithBuffer/.test(dwi), 'displayed DLC must not be raised to the legal floor');

console.log('privacy, leather, and percentile source checks passed');
