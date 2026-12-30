// pages/api/dwi.js
// Dignity Wage Index — serverless API route
// Queries Neon Postgres (via Vercel Marketplace) for all wage and cost data.
// Falls back to hardcoded constants if DB is unreachable.
//
// Environment variable required (set automatically by Vercel Neon integration):
//   DATABASE_URL
//
// Install the Neon serverless driver first:
//   npm install @neondatabase/serverless

// @neondatabase/serverless is loaded via dynamic import inside the handler.
// This avoids any CJS/ESM conflict and works in all Next.js configurations.

import { resolveWageFloor } from '../../lib/wageFloor';
import { upMinWage } from '../../lib/upMinWage.js';
import { buildConfidence } from '../../lib/confidenceSummary';
import { computeSpendingShares, computeTierCoverage, buildSavingsAdvice } from '../../lib/maslowTiers';
import {
  CITY_COSTS, CITY_TIER_UNITY, COST_CATS, parentStateOf, pickCostCats,
  resolveLocationBasket,
} from '../../lib/cityCosts';
import { EXTRA_RURAL_REGIONS } from '../../lib/locations';
import { getDynamicRegionBasket } from '../../lib/dynamicRegions.js';
import { resolveCityOnline } from '../../lib/resolveCity.js';

// ── In-memory cache ───────────────────────────────────────────────────────────
// Reduces DB calls on warm serverless instances. TTL: 1 hour.
const CACHE_TTL = 60 * 60 * 1000;
const _cache = {
  regions:    { data: null, expiry: 0 },
  industries: { data: null, expiry: 0 },
  baseCosts:  { data: null, expiry: 0 },
  tierMults:  { data: null, expiry: 0 },
};
const fresh = (k) => _cache[k].data !== null && Date.now() < _cache[k].expiry;
const store = (k, data) => { _cache[k] = { data, expiry: Date.now() + CACHE_TTL }; return data; };

// ── DB loaders ────────────────────────────────────────────────────────────────

// CHAR(n) columns are space-padded by Postgres; always trim keys before use.
const trim = (v) => (typeof v === 'string' ? v.trim() : v);

async function loadRegions(sql) {
  if (fresh('regions')) return _cache.regions.data;
  const rows = await sql`
    SELECT DISTINCT ON (country, region_id)
      country, region_id, tier,
      min_wage_monthly::float AS min_wage,
      cost_index::float       AS cost_idx,
      currency
    FROM dwi_regions
    WHERE effective_date <= CURRENT_DATE
    ORDER BY country, region_id, effective_date DESC`;
  const out = {};
  for (const r of rows) {
    const c = trim(r.country);
    const id = trim(r.region_id);
    (out[c] ??= {})[id] = {
      minWage: r.min_wage, tier: trim(r.tier), costIdx: r.cost_idx, currency: trim(r.currency)
    };
  }
  return store('regions', out);
}

async function loadIndustries(sql) {
  if (fresh('industries')) return _cache.industries.data;
  const rows = await sql`
    SELECT DISTINCT ON (country, industry_id)
      country, industry_id,
      lifestyle_score::float AS lifestyle,
      wage_p25::float        AS p25,
      wage_p50::float        AS p50,
      wage_p75::float        AS p75,
      min_day_wage::float    AS min_day
    FROM dwi_industries
    WHERE effective_date <= CURRENT_DATE
    ORDER BY country, industry_id, effective_date DESC`;
  const out = {};
  for (const r of rows) {
    const c = trim(r.country);
    const id = trim(r.industry_id);
    (out[c] ??= {})[id] = {
      lifestyle: r.lifestyle, p25: r.p25, p50: r.p50, p75: r.p75, minDay: r.min_day
    };
  }
  return store('industries', out);
}

async function loadBaseCosts(sql) {
  if (fresh('baseCosts')) return _cache.baseCosts.data;
  const rows = await sql`
    SELECT DISTINCT ON (country)
      country,
      food::float, energy::float, housing::float,
      healthcare::float, transport::float, social::float, leisure::float
    FROM dwi_base_costs
    WHERE effective_date <= CURRENT_DATE
    ORDER BY country, effective_date DESC`;
  const out = {};
  for (const r of rows) {
    // Critical: dwi_base_costs.country was historically CHAR(3), so 'IN' → 'IN '.
    out[trim(r.country)] = {
      food: r.food, energy: r.energy, housing: r.housing,
      healthcare: r.healthcare, transport: r.transport,
      social: r.social, leisure: r.leisure
    };
  }
  return store('baseCosts', out);
}

async function loadTierMults(sql) {
  if (fresh('tierMults')) return _cache.tierMults.data;
  const rows = await sql`
    SELECT DISTINCT ON (tier)
      tier,
      food::float, energy::float, housing::float,
      healthcare::float, transport::float, social::float, leisure::float
    FROM dwi_tier_multipliers
    WHERE effective_date <= CURRENT_DATE
    ORDER BY tier, effective_date DESC`;
  const out = {};
  for (const r of rows) {
    out[trim(r.tier)] = {
      food: r.food, energy: r.energy, housing: r.housing,
      healthcare: r.healthcare, transport: r.transport,
      social: r.social, leisure: r.leisure
    };
  }
  return store('tierMults', out);
}

// Loads ASUSE household enterprise income: { nicCode: { national, states:{} } }
// Falls through to FB_ASUSE when DB is absent.
async function loadAsuse(sql) {
  try {
    const rows = await sql`
      SELECT nic_code, state,
             gva_per_worker_monthly::float    AS gva,
             avg_workers_per_enterprise::float AS workers,
             source_round
      FROM household_enterprise_income
      ORDER BY nic_code, state`;
    const out = {};
    for (const r of rows) {
      const nic = trim(r.nic_code);
      const state = trim(r.state);
      if (!out[nic]) out[nic] = { national: null, states: {} };
      if (state === 'NATIONAL') out[nic].national = { gva: r.gva, workers: r.workers, source: r.source_round };
      else                      out[nic].states[state] = { gva: r.gva, workers: r.workers };
    }
    return out;
  } catch {
    return null;  // caller falls back to FB_ASUSE
  }
}

// Resolve ASUSE data for a given NIC code + state, returning
// { gva, workers, coverage_tier, data_source } or null if unavailable.
function resolveAsuse(nicCode, state, asuseData) {
  const src = asuseData ?? FB_ASUSE;
  const entry = src[nicCode];
  if (!entry) return null;
  const parent = parentStateOf(state) || state;
  const stateRow = entry.states?.[state] || entry.states?.[parent];
  if (stateRow) {
    return { gva: stateRow.gva, workers: Math.max(1, stateRow.workers), coverage_tier: 'asuse_state_match', data_source: 'ASUSE 2023-24' };
  }
  if (entry.national) {
    return { gva: entry.national.gva, workers: Math.max(1, entry.national.workers), coverage_tier: 'asuse_national_fallback', data_source: entry.national.source || 'ASUSE 2023-24' };
  }
  return null;
}

// ── Hardcoded fallback data ───────────────────────────────────────────────────
// Used when DATABASE_URL is not set or DB is unreachable.
// Keep in sync with the seed data in db/schema.sql.

const FB_BASE_COSTS = {
  IN: { food:5500,    energy:1800,   housing:12000,   healthcare:3500,    transport:3000,    social:2000,   leisure:2500    },
  BD: { food:7000,    energy:1200,   housing:12000,   healthcare:3000,    transport:2500,    social:1800,   leisure:2000    },
  VN: { food:3200000, energy:800000, housing:6000000, healthcare:1500000, transport:1200000, social:900000, leisure:1100000 },
};

// ── ASUSE 2023-24 fallback: household enterprise income by NIC code ───────────
// key: NIC 2008 (4-digit string)
// value: { national: {gva, workers}, states: { stateName: {gva, workers} } }
//   gva     = GVA per enterprise worker per month (INR), from ASUSE 2023-24 (MoSPI)
//   workers = avg workers per enterprise incl. unpaid family helpers
// Bangladesh/Vietnam own-account integration: out of scope for this pass.
const FB_ASUSE = {
  '0111': { national: { gva:  4800, workers: 2.20 }, states: {} },                              // Agriculture
  '0130': { national: { gva:  5500, workers: 2.00 }, states: {} },                              // Plantations
  '0321': { national: { gva:  6800, workers: 2.10 }, states: { Andhra_Pradesh:{gva:7600,workers:2.20}, West_Bengal:{gva:6500,workers:2.10}, Kerala:{gva:7200,workers:2.00} } }, // Aquaculture
  '0892': { national: { gva:  5100, workers: 1.80 }, states: { Gujarat:{gva:5400,workers:1.80} } },  // Salt farming
  '1200': { national: { gva:  5800, workers: 1.70 }, states: { Madhya_Pradesh:{gva:5400,workers:1.60}, West_Bengal:{gva:5700,workers:1.70}, Telangana:{gva:5900,workers:1.70} } }, // Beedi
  '1312': { national: { gva:  6100, workers: 2.20 }, states: { Assam:{gva:5600,workers:2.30}, West_Bengal:{gva:5900,workers:2.20}, Uttar_Pradesh:{gva:5700,workers:2.40}, Tamil_Nadu:{gva:6500,workers:2.10} } }, // Handloom
  '2393': { national: { gva:  7200, workers: 1.90 }, states: { Uttar_Pradesh:{gva:6400,workers:1.80}, Rajasthan:{gva:7800,workers:2.00}, West_Bengal:{gva:6900,workers:1.90} } }, // Pottery
  '2394': { national: { gva:  8200, workers: 2.50 }, states: {} },                              // Brick kiln
  '3211': { national: { gva: 10500, workers: 2.00 }, states: { Gujarat:{gva:11500,workers:2.10}, Rajasthan:{gva:9800,workers:1.90}, Maharashtra:{gva:11200,workers:2.20} } }, // Gems & jewellery
};

// Map industry_id → asuse_nic_code (mirrors lib/industries.js)
const IND_NIC = {
  Agriculture:      '0111',
  Plantations:      '0130',
  Aquaculture_Seafood: '0321',
  Salt_Farming:     '0892',
  Beedi_Manufacturing: '1200',
  Textiles_Garment: '1312',
  Pottery_Handicraft: '2393',
  Brick_Kiln:       '2394',
  Gems_Jewellery:   '3211',
};

const FB_TIERS = {
  metro: { food:1.00, energy:0.95, housing:1.00, healthcare:1.00, transport:1.00, social:1.00, leisure:1.00 },
  city:  { food:1.00, energy:1.00, housing:1.00, healthcare:1.00, transport:1.00, social:1.00, leisure:1.00 },
  tier1: { food:0.82, energy:0.90, housing:0.65, healthcare:0.80, transport:0.85, social:0.80, leisure:0.75 },
  tier2: { food:0.68, energy:0.85, housing:0.48, healthcare:0.65, transport:0.75, social:0.65, leisure:0.55 },
  tier3: { food:0.55, energy:0.80, housing:0.35, healthcare:0.52, transport:0.65, social:0.55, leisure:0.38 },
};

const FB_REGIONS = {
  // India state minimum wages — unskilled Zone A/metro rates, 2025–2026 notifications.
  // Sources: India Briefing/Simpliance compilation; hrsoftwaredelhi.com (Oct 2025 Delhi);
  //          Omnivoo state wage tracker (Apr 2026); state Labour Dept gazettes.
  // Karnataka (May 2026) now holds the highest unskilled minimum at ₹23,376/mo.
  IN: {
    Delhi:            { minWage:19846, tier:'metro', costIdx:1.00, currency:'INR' }, // Oct 2025
    // City baskets (lib/cityCosts.js): costIdx 1.00 — basket is already city-priced.
    Mumbai:           { minWage:13921, tier:'city',  costIdx:1.00, currency:'INR' }, // MH Zone I
    Bangalore:        { minWage:23376, tier:'city',  costIdx:1.00, currency:'INR' }, // KA Zone I
    Kolkata:          { minWage:10383, tier:'city',  costIdx:1.00, currency:'INR' }, // WB Zone A
    Chennai:          { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN
    Chandigarh:       { minWage:14562, tier:'city',  costIdx:1.00, currency:'INR' }, // UT Oct 2025
    Pune:             { minWage:13921, tier:'city',  costIdx:1.00, currency:'INR' }, // MH Zone I
    Patna:            { minWage:11336, tier:'city',  costIdx:1.00, currency:'INR' }, // BR
    Hyderabad:        { minWage:16000, tier:'city',  costIdx:1.00, currency:'INR' }, // TS Zone I
    Kanpur:           { minWage:13190, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Jaipur:           { minWage:12350, tier:'city',  costIdx:1.00, currency:'INR' }, // RJ
    Lucknow:          { minWage:13190, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Ahmedabad:        { minWage:13076, tier:'city',  costIdx:1.00, currency:'INR' }, // GJ proxy for Gandhinagar
    Bhopal:           { minWage:12425, tier:'city',  costIdx:1.00, currency:'INR' }, // MP
    Bhubaneswar:      { minWage:12272, tier:'city',  costIdx:1.00, currency:'INR' }, // OD
    Guwahati:         { minWage:10354, tier:'city',  costIdx:1.00, currency:'INR' }, // AS
    Thiruvananthapuram:{ minWage:14500, tier:'city',  costIdx:1.00, currency:'INR' }, // KL
    Dehradun:         { minWage:13057, tier:'city',  costIdx:1.00, currency:'INR' }, // UK
    Raipur:           { minWage:11176, tier:'city',  costIdx:1.00, currency:'INR' }, // CG
    Ranchi:           { minWage:13050, tier:'city',  costIdx:1.00, currency:'INR' }, // JH
    Srinagar:         { minWage:8086,  tier:'city',  costIdx:1.00, currency:'INR' }, // JK
    Nagpur:           { minWage:13921, tier:'city',  costIdx:1.00, currency:'INR' }, // MH
    Nashik:           { minWage:13921, tier:'city',  costIdx:1.00, currency:'INR' }, // MH Zone II proxy
    Kochi:            { minWage:14500, tier:'city',  costIdx:1.00, currency:'INR' }, // KL
    Gurgaon:          { minWage:14000, tier:'city',  costIdx:1.00, currency:'INR' }, // HR / NCR
    Coimbatore:      { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Surat:           { minWage:13076, tier:'city',  costIdx:1.00, currency:'INR' }, // GJ state rate
    Noida:           { minWage:13884, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Indore:          { minWage:12425, tier:'city',  costIdx:1.00, currency:'INR' }, // MP state rate
    Agra:            { minWage:13190, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Vijayawada:      { minWage:13650, tier:'city',  costIdx:1.00, currency:'INR' }, // AP state rate
    Tiruppur:        { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Erode:           { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Karur:           { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Madurai:         { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Ambur:           { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Sivakasi:        { minWage:13500, tier:'city',  costIdx:1.00, currency:'INR' }, // TN state rate
    Bhadohi:         { minWage:12530, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Varanasi:        { minWage:13190, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Moradabad:       { minWage:13190, tier:'city',  costIdx:1.00, currency:'INR' }, // UP Oct 2026, by district
    Ludhiana:        { minWage:11726, tier:'city',  costIdx:1.00, currency:'INR' }, // PB state rate
    Panipat:         { minWage:14000, tier:'city',  costIdx:1.00, currency:'INR' }, // HR state rate
    Vapi:            { minWage:13076, tier:'city',  costIdx:1.00, currency:'INR' }, // GJ state rate
    Ichalkaranji:    { minWage:13921, tier:'city',  costIdx:1.00, currency:'INR' }, // MH state rate
    Maharashtra:      { minWage:13921, tier:'metro', costIdx:0.97, currency:'INR' }, // Jan 2026 Zone I
    Karnataka:        { minWage:23376, tier:'metro', costIdx:0.96, currency:'INR' }, // May 2026 Zone I
    Tamil_Nadu:       { minWage:13500, tier:'metro', costIdx:0.88, currency:'INR' }, // Apr 2026
    Telangana:        { minWage:16000, tier:'metro', costIdx:0.90, currency:'INR' }, // Jun 2026 Zone I
    Gujarat:          { minWage:13076, tier:'tier1', costIdx:0.82, currency:'INR' }, // Apr 2026
    Haryana:          { minWage:14000, tier:'tier1', costIdx:0.83, currency:'INR' }, // Apr 2026
    Punjab:           { minWage:11726, tier:'tier1', costIdx:0.80, currency:'INR' }, // Sep 2025
    Kerala:           { minWage:14500, tier:'tier1', costIdx:0.85, currency:'INR' }, // Apr 2026
    Andhra_Pradesh:   { minWage:13650, tier:'tier1', costIdx:0.81, currency:'INR' }, // Apr 2026
    West_Bengal:      { minWage:10383, tier:'tier1', costIdx:0.78, currency:'INR' }, // Jan 2026 Zone A
    Rajasthan:        { minWage:12350, tier:'tier1', costIdx:0.72, currency:'INR' }, // Apr 2026
    Madhya_Pradesh:   { minWage:12425, tier:'tier1', costIdx:0.70, currency:'INR' }, // Apr 2026
    Uttar_Pradesh:    { minWage:12530, tier:'tier2', costIdx:0.65, currency:'INR' }, // Oct 2026, most districts (lib/upMinWage.js)
    Himachal_Pradesh: { minWage:12750, tier:'tier2', costIdx:0.68, currency:'INR' }, // Apr 2025
    Odisha:           { minWage:12272, tier:'tier2', costIdx:0.62, currency:'INR' }, // Apr 2026
    Chhattisgarh:     { minWage:11176, tier:'tier2', costIdx:0.61, currency:'INR' }, // Oct 2025 Zone A
    Assam:            { minWage:10354, tier:'tier2', costIdx:0.58, currency:'INR' }, // Jun 2025
    Jharkhand:        { minWage:13050, tier:'tier2', costIdx:0.60, currency:'INR' }, // Oct 2025
    Bihar:            { minWage:11336, tier:'tier3', costIdx:0.52, currency:'INR' }, // Apr 2026
    // Additional states
    Uttarakhand:      { minWage:13057, tier:'tier2', costIdx:0.70, currency:'INR' }, // Apr 2024
    Goa:              { minWage:14274, tier:'tier1', costIdx:0.88, currency:'INR' }, // Apr 2025 Zone A
    Tripura:          { minWage:8010,  tier:'tier2', costIdx:0.58, currency:'INR' }, // Oct 2025
    Meghalaya:        { minWage:13650, tier:'tier2', costIdx:0.56, currency:'INR' }, // Jan 2025
    Manipur:          { minWage:6800,  tier:'tier2', costIdx:0.54, currency:'INR' }, // unchanged
    Nagaland:         { minWage:5280,  tier:'tier2', costIdx:0.53, currency:'INR' }, // unchanged (2019)
    Mizoram:          { minWage:7200,  tier:'tier2', costIdx:0.57, currency:'INR' }, // unchanged
    Arunachal_Pradesh:{ minWage:6600,  tier:'tier2', costIdx:0.55, currency:'INR' }, // Apr 2023
    Sikkim:           { minWage:8000,  tier:'tier2', costIdx:0.62, currency:'INR' }, // unchanged
    Jammu_Kashmir:    { minWage:8086,  tier:'tier2', costIdx:0.66, currency:'INR' }, // Oct 2022
    Ladakh:           { minWage:8086,  tier:'tier3', costIdx:0.60, currency:'INR' }, // Oct 2022
    Puducherry:       { minWage:11000, tier:'tier1', costIdx:0.80, currency:'INR' }, // unchanged
    Andaman_Nicobar:  { minWage:16952, tier:'tier1', costIdx:0.82, currency:'INR' }, // Jan 2026
    // Rural sub-tiers for high-population agricultural states
    // costIdx reflects rural cost levels — approx 0.38–0.50 of metro Delhi
    Rural_UP:         { minWage:12530, tier:'tier3', costIdx:0.42, currency:'INR' }, // same as UP state floor
    Rural_Bihar:      { minWage:11336, tier:'tier3', costIdx:0.38, currency:'INR' }, // same as Bihar state floor
    Rural_Rajasthan:  { minWage:12350, tier:'tier3', costIdx:0.44, currency:'INR' },
    Rural_MP:         { minWage:12425, tier:'tier3', costIdx:0.43, currency:'INR' },
    Rural_Odisha:     { minWage:12272, tier:'tier3', costIdx:0.40, currency:'INR' },
    Rural_Jharkhand:  { minWage:13050, tier:'tier3', costIdx:0.41, currency:'INR' },
    Rural_Assam:      { minWage:10354, tier:'tier3', costIdx:0.40, currency:'INR' },
    Rural_WB:         { minWage:10383, tier:'tier3', costIdx:0.46, currency:'INR' },
    Rural_Maharashtra:{ minWage:13921, tier:'tier3', costIdx:0.50, currency:'INR' },
    Rural_Karnataka:  { minWage:23376, tier:'tier3', costIdx:0.48, currency:'INR' },
    Rural_AP:         { minWage:13650, tier:'tier3', costIdx:0.47, currency:'INR' },
    Rural_TN:         { minWage:13500, tier:'tier3', costIdx:0.49, currency:'INR' },
    Rural_Gujarat:    { minWage:13076, tier:'tier3', costIdx:0.38, currency:'INR' },
  },
  BD: {
    Dhaka:      { minWage:13625, tier:'metro', costIdx:1.00, currency:'BDT' },
    Chittagong: { minWage:13625, tier:'tier1', costIdx:0.88, currency:'BDT' },
    Sylhet:     { minWage:12000, tier:'tier1', costIdx:0.80, currency:'BDT' },
    Rajshahi:   { minWage:11000, tier:'tier2', costIdx:0.72, currency:'BDT' },
    Khulna:     { minWage:11000, tier:'tier2', costIdx:0.70, currency:'BDT' },
    Barisal:    { minWage:10000, tier:'tier2', costIdx:0.65, currency:'BDT' },
    Rangpur:    { minWage:9500,  tier:'tier3', costIdx:0.58, currency:'BDT' },
    Mymensingh: { minWage:9500,  tier:'tier3', costIdx:0.56, currency:'BDT' },
  },
  VN: {
    Ho_Chi_Minh: { minWage:5310000, tier:'metro', costIdx:1.00, currency:'VND' },
    Hanoi:       { minWage:5310000, tier:'metro', costIdx:0.97, currency:'VND' },
    Hai_Phong:   { minWage:5310000, tier:'metro', costIdx:0.93, currency:'VND' },
    Binh_Duong:  { minWage:5310000, tier:'metro', costIdx:0.91, currency:'VND' },
    Dong_Nai:    { minWage:5310000, tier:'metro', costIdx:0.90, currency:'VND' },
    Da_Nang:     { minWage:4730000, tier:'tier1', costIdx:0.85, currency:'VND' },
    Can_Tho:     { minWage:4730000, tier:'tier1', costIdx:0.80, currency:'VND' },
    Nha_Trang:   { minWage:4730000, tier:'tier1', costIdx:0.78, currency:'VND' },
    Hue:         { minWage:4730000, tier:'tier1', costIdx:0.76, currency:'VND' },
    Bac_Ninh:    { minWage:4140000, tier:'tier2', costIdx:0.70, currency:'VND' },
    Hai_Duong:   { minWage:4140000, tier:'tier2', costIdx:0.68, currency:'VND' },
    Long_An:     { minWage:4140000, tier:'tier2', costIdx:0.67, currency:'VND' },
    Vung_Tau:    { minWage:4140000, tier:'tier2', costIdx:0.72, currency:'VND' },
    Thai_Nguyen: { minWage:3700000, tier:'tier3', costIdx:0.60, currency:'VND' },
    Nghe_An:     { minWage:3700000, tier:'tier3', costIdx:0.58, currency:'VND' },
    Thanh_Hoa:   { minWage:3700000, tier:'tier3', costIdx:0.56, currency:'VND' },
    Dak_Lak:     { minWage:3700000, tier:'tier3', costIdx:0.55, currency:'VND' },
  },
};

for (const r of EXTRA_RURAL_REGIONS) {
  FB_REGIONS.IN[r.value] = {
    minWage: r.minWage, tier: 'tier3', costIdx: r.costIdx, currency: 'INR',
  };
}

// India industry minDay: Central Sphere VDA Order April 2026, Area A rates
// Construction/General: Unskilled=821, Semi-skilled=918, Skilled=1008, Highly-skilled=1094
// Agriculture unskilled Area A: ~530 (CPI-IW estimated adjustment from Oct-2025 rate ₹514)
// Watch & Ward (Security, without arms) Area A: 1008 (same as skilled construction)
// Source: Chief Labour Commissioner, https://clc.gov.in/clc/min-wages, 02/04/2026
const FB_INDUSTRIES = {
  IN: {
    IT_Software:          { lifestyle:9.2, p25:45000,  p50:75000,  p75:130000, minDay:1008 },
    Finance_Banking:      { lifestyle:8.8, p25:32000,  p50:60000,  p75:100000, minDay:1008 },
    Legal_Consulting:     { lifestyle:8.0, p25:30000,  p50:60000,  p75:120000, minDay:1008 },
    Ecommerce:            { lifestyle:8.5, p25:30000,  p50:55000,  p75:100000, minDay:1008 },
    Media_Entertainment:  { lifestyle:7.0, p25:20000,  p50:40000,  p75:80000,  minDay:918  },
    Pharmaceuticals:      { lifestyle:7.5, p25:25000,  p50:45000,  p75:80000,  minDay:918  },
    Healthcare_Private:   { lifestyle:7.8, p25:22000,  p50:45000,  p75:90000,  minDay:918  },
    Government_PSU:       { lifestyle:6.5, p25:20000,  p50:35000,  p75:60000,  minDay:1008 },
    Education_Private:    { lifestyle:5.8, p25:12000,  p50:22000,  p75:40000,  minDay:918  },
    Manufacturing_Heavy:  { lifestyle:5.2, p25:15000,  p50:25000,  p75:45000,  minDay:918  },
    Mining:               { lifestyle:4.5, p25:14000,  p50:24000,  p75:40000,  minDay:918  },
    Retail_Trade:         { lifestyle:4.5, p25:10000,  p50:18000,  p75:28000,  minDay:821  },
    Transport_Logistics:  { lifestyle:4.2, p25:12000,  p50:20000,  p75:35000,  minDay:821  },
    Hospitality:          { lifestyle:4.0, p25:9000,   p50:16000,  p75:28000,  minDay:821  },
    Manufacturing_Light:  { lifestyle:4.8, p25:12000,  p50:20000,  p75:35000,  minDay:821  },
    Construction:         { lifestyle:3.5, p25:10000,  p50:18000,  p75:30000,  minDay:821  },
    Textiles_Garment:     { lifestyle:3.8, p25:8000,   p50:14000,  p75:22000,  minDay:821  },
    Pottery_Handicraft:   { lifestyle:2.5, p25:6500,   p50:11000,  p75:16000,  minDay:821  },
    Plantations:          { lifestyle:2.2, p25:6000,   p50:10000,  p75:15000,  minDay:530  },
    Agriculture:          { lifestyle:2.0, p25:5500,   p50:9000,   p75:14000,  minDay:530  },
    Aquaculture_Seafood:  { lifestyle:2.1, p25:5500,   p50:9500,   p75:15000,  minDay:530  },
    Brick_Kiln:           { lifestyle:1.8, p25:5000,   p50:8000,   p75:13000,  minDay:821  },
    Domestic_Workers:     { lifestyle:1.7, p25:4500,   p50:7500,   p75:12000,  minDay:821  },
    Security_Services:    { lifestyle:3.2, p25:8000,   p50:13000,  p75:20000,  minDay:1008 },
    Auto_Components:      { lifestyle:5.0, p25:13000,  p50:22000,  p75:38000,  minDay:918  },
    Gems_Jewellery:       { lifestyle:3.0, p25:7000,   p50:12000,  p75:20000,  minDay:821  },
    Salt_Farming:         { lifestyle:1.6, p25:4000,   p50:7000,   p75:11000,  minDay:530  },
    Beedi_Manufacturing:  { lifestyle:2.0, p25:5000,   p50:8500,   p75:13000,  minDay:530  },
    // India leather/footwear wage band: informal manufacturing, CLC unskilled floor.
    // Coverage for Tamil Nadu / Ambur is already in COVERAGE_MATRIX.
    Footwear_Leather:     { lifestyle:3.2, p25:7000,   p50:12000,  p75:20000,  minDay:821  },
  },
  BD: {
    IT_Software:          { lifestyle:9.2, p25:45000,  p50:75000,  p75:140000, minDay:650  },
    Finance_Banking:      { lifestyle:8.8, p25:35000,  p50:60000,  p75:110000, minDay:650  },
    Legal_Consulting:     { lifestyle:8.0, p25:30000,  p50:55000,  p75:100000, minDay:600  },
    Ecommerce:            { lifestyle:8.5, p25:28000,  p50:50000,  p75:90000,  minDay:600  },
    Media_Entertainment:  { lifestyle:7.0, p25:18000,  p50:35000,  p75:65000,  minDay:520  },
    Pharmaceuticals:      { lifestyle:7.5, p25:20000,  p50:38000,  p75:70000,  minDay:520  },
    Healthcare_Private:   { lifestyle:7.8, p25:18000,  p50:35000,  p75:75000,  minDay:520  },
    Government_PSU:       { lifestyle:6.5, p25:15000,  p50:28000,  p75:50000,  minDay:560  },
    Education_Private:    { lifestyle:5.8, p25:12000,  p50:20000,  p75:38000,  minDay:480  },
    Manufacturing_Heavy:  { lifestyle:5.2, p25:14000,  p50:22000,  p75:38000,  minDay:480  },
    Electronics_Assembly: { lifestyle:4.8, p25:12000,  p50:18000,  p75:30000,  minDay:440  },
    Retail_Trade:         { lifestyle:4.5, p25:10000,  p50:16000,  p75:26000,  minDay:400  },
    Transport_Logistics:  { lifestyle:4.2, p25:11000,  p50:18000,  p75:30000,  minDay:400  },
    Hospitality:          { lifestyle:4.0, p25:9000,   p50:15000,  p75:25000,  minDay:380  },
    Manufacturing_Light:  { lifestyle:4.8, p25:11000,  p50:18000,  p75:30000,  minDay:420  },
    Construction:         { lifestyle:3.5, p25:9000,   p50:15000,  p75:25000,  minDay:380  },
    Textiles_Garment:     { lifestyle:3.8, p25:12500,  p50:16000,  p75:22000,  minDay:524  },
    Footwear_Leather:     { lifestyle:3.2, p25:7100,   p50:11000,  p75:18000,  minDay:273  },
    Pottery_Handicraft:   { lifestyle:2.5, p25:6000,   p50:9500,   p75:14000,  minDay:280  },
    Plantations:          { lifestyle:2.2, p25:6500,   p50:9000,   p75:13000,  minDay:260  },
    Agriculture:          { lifestyle:2.0, p25:5500,   p50:8500,   p75:13000,  minDay:250  },
    Aquaculture_Seafood:  { lifestyle:2.1, p25:6000,   p50:9500,   p75:16000,  minDay:260  },
    Domestic_Workers:     { lifestyle:1.7, p25:4500,   p50:7000,   p75:11000,  minDay:240  },
    Security_Services:    { lifestyle:3.2, p25:8000,   p50:13000,  p75:20000,  minDay:380  },
    Brick_Kiln:           { lifestyle:1.8, p25:5000,   p50:8500,   p75:14000,  minDay:260  },
    Fisheries:            { lifestyle:2.3, p25:6000,   p50:9500,   p75:15000,  minDay:260  },
  },
  VN: {
    IT_Software:          { lifestyle:9.2, p25:12000000, p50:18000000, p75:30000000, minDay:204231 },
    Finance_Banking:      { lifestyle:8.8, p25:10000000, p50:16000000, p75:28000000, minDay:204231 },
    Legal_Consulting:     { lifestyle:8.0, p25:9000000,  p50:15000000, p75:25000000, minDay:180000 },
    Ecommerce:            { lifestyle:8.5, p25:9000000,  p50:15000000, p75:26000000, minDay:204231 },
    Media_Entertainment:  { lifestyle:7.0, p25:7000000,  p50:12000000, p75:20000000, minDay:180000 },
    Pharmaceuticals:      { lifestyle:7.5, p25:8000000,  p50:13000000, p75:22000000, minDay:180000 },
    Healthcare_Private:   { lifestyle:7.8, p25:7000000,  p50:13000000, p75:23000000, minDay:180000 },
    Government_PSU:       { lifestyle:6.5, p25:6000000,  p50:9000000,  p75:15000000, minDay:180000 },
    Education_Private:    { lifestyle:5.8, p25:5000000,  p50:8000000,  p75:14000000, minDay:160000 },
    Manufacturing_Heavy:  { lifestyle:5.2, p25:6000000,  p50:10000000, p75:17000000, minDay:160000 },
    Electronics_Assembly: { lifestyle:4.8, p25:5500000,  p50:8500000,  p75:14000000, minDay:160000 },
    Mining:               { lifestyle:4.5, p25:5500000,  p50:9000000,  p75:15000000, minDay:160000 },
    Retail_Trade:         { lifestyle:4.5, p25:4500000,  p50:7000000,  p75:12000000, minDay:143077 },
    Transport_Logistics:  { lifestyle:4.2, p25:5000000,  p50:8000000,  p75:13000000, minDay:143077 },
    Hospitality:          { lifestyle:4.0, p25:4500000,  p50:7000000,  p75:12000000, minDay:143077 },
    Manufacturing_Light:  { lifestyle:4.8, p25:5000000,  p50:8000000,  p75:13000000, minDay:143077 },
    Construction:         { lifestyle:3.5, p25:4500000,  p50:7000000,  p75:12000000, minDay:143077 },
    Textiles_Garment:     { lifestyle:3.8, p25:5000000,  p50:7500000,  p75:12000000, minDay:143077 },
    Footwear_Leather:     { lifestyle:3.2, p25:4500000,  p50:7000000,  p75:11000000, minDay:132692 },
    Plantations:          { lifestyle:2.2, p25:3500000,  p50:5500000,  p75:9000000,  minDay:125000 },
    Agriculture:          { lifestyle:2.0, p25:3000000,  p50:5000000,  p75:8000000,  minDay:125000 },
    Aquaculture_Seafood:  { lifestyle:2.1, p25:3200000,  p50:5500000,  p75:9000000,  minDay:125000 },
    Domestic_Workers:     { lifestyle:1.7, p25:2800000,  p50:4500000,  p75:7000000,  minDay:120000 },
    Security_Services:    { lifestyle:3.2, p25:4500000,  p50:7500000,  p75:12000000, minDay:143077 },
    Auto_Components:      { lifestyle:5.0, p25:6500000,  p50:10000000, p75:16000000, minDay:160000 },
    Fisheries:            { lifestyle:2.3, p25:3200000,  p50:5500000,  p75:9000000,  minDay:125000 },
  },
};

// ── Data coverage matrix ─────────────────────────────────────────────────────
// industry × region → 'high' | 'medium' | 'low' | 'none'
// Confidence multiplier: high=1.0, medium=0.75, low=0.35, none=0.15
const COVERAGE_MATRIX = {
  Agriculture: {
    Uttar_Pradesh: 'high',
    Rural_UP: 'high',
    Maharashtra: 'high',
    Rural_Maharashtra: 'high',
    Andhra_Pradesh: 'high',
    Rural_AP: 'high',
    Madhya_Pradesh: 'high',
    Rural_MP: 'high',
    Rajasthan: 'high',
    Rural_Rajasthan: 'high',
    Karnataka: 'high',
    Rural_Karnataka: 'high',
    Gujarat: 'high',
    Rural_Gujarat: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Bihar: 'high',
    Rural_Bihar: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    Assam: 'high',
    Rural_Assam: 'high',
    Jharkhand: 'high',
    Rural_Jharkhand: 'high',
    Chhattisgarh: 'high',
    Telangana: 'high',
    Kerala: 'high',
    Himachal_Pradesh: 'high',
    Uttarakhand: 'high',
    Jammu_Kashmir: 'high',
    Delhi: 'none',
    Chandigarh: 'none',
    default: 'medium',
  },
  Aquaculture_Seafood: {
    Andhra_Pradesh: 'high',
    Rural_AP: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Kerala: 'high',
    Gujarat: 'high',
    Rural_Gujarat: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    Karnataka: 'high',
    Rural_Karnataka: 'high',
    Maharashtra: 'high',
    Rural_Maharashtra: 'high',
    Goa: 'high',
    Andaman_Nicobar: 'high',
    Bihar: 'medium',
    Rural_Bihar: 'medium',
    Uttar_Pradesh: 'medium',
    Rural_UP: 'medium',
    Assam: 'medium',
    Rural_Assam: 'medium',
    Rajasthan: 'low',
    Rural_Rajasthan: 'low',
    Madhya_Pradesh: 'low',
    Rural_MP: 'low',
    Chhattisgarh: 'low',
    Ladakh: 'none',
    Chandigarh: 'none',
    default: 'medium',
  },
  Auto_Components: {
    Tamil_Nadu: 'high',
    Maharashtra: 'high',
    Gujarat: 'high',
    Haryana: 'high',
    Karnataka: 'high',
    Rajasthan: 'high',
    Uttarakhand: 'high',
    Andhra_Pradesh: 'medium',
    Telangana: 'medium',
    West_Bengal: 'medium',
    Uttar_Pradesh: 'medium',
    Delhi: 'medium',
    Punjab: 'medium',
    Madhya_Pradesh: 'medium',
    Jharkhand: 'medium',
    Rural_UP: 'low',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'low',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'low',
    Rural_Assam: 'low',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'low',
    Assam: 'low',
    Odisha: 'low',
    Bihar: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Arunachal_Pradesh: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    default: 'low',
  },
  Beedi_Manufacturing: {
    Madhya_Pradesh: 'high',
    Rural_MP: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Telangana: 'high',
    Bihar: 'high',
    Rural_Bihar: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    Uttar_Pradesh: 'high',
    Rural_UP: 'high',
    Karnataka: 'medium',
    Andhra_Pradesh: 'medium',
    Assam: 'medium',
    Rural_Assam: 'medium',
    Punjab: 'low',
    Haryana: 'low',
    Rajasthan: 'low',
    Gujarat: 'low',
    Delhi: 'low',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Sikkim: 'none',
    default: 'low',
  },
  Brick_Kiln: {
    Uttar_Pradesh: 'high',
    Rural_UP: 'high',
    Bihar: 'high',
    Rural_Bihar: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Rajasthan: 'high',
    Rural_Rajasthan: 'high',
    Madhya_Pradesh: 'high',
    Rural_MP: 'high',
    Maharashtra: 'high',
    Rural_Maharashtra: 'high',
    Gujarat: 'high',
    Rural_Gujarat: 'high',
    Karnataka: 'high',
    Rural_Karnataka: 'high',
    Andhra_Pradesh: 'high',
    Rural_AP: 'high',
    Telangana: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    Jharkhand: 'high',
    Rural_Jharkhand: 'high',
    Assam: 'high',
    Rural_Assam: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    Chhattisgarh: 'high',
    Himachal_Pradesh: 'medium',
    Uttarakhand: 'medium',
    Jammu_Kashmir: 'medium',
    Sikkim: 'medium',
    Meghalaya: 'medium',
    Manipur: 'medium',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Goa: 'low',
    Puducherry: 'medium',
    Andaman_Nicobar: 'low',
    Ladakh: 'none',
    Chandigarh: 'low',
    default: 'medium',
  },
  Construction: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Rajasthan: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Uttar_Pradesh: 'high',
    Madhya_Pradesh: 'high',
    Bihar: 'high',
    Odisha: 'high',
    Jharkhand: 'high',
    Chhattisgarh: 'high',
    Assam: 'high',
    Kerala: 'high',
    Chandigarh: 'high',
    Goa: 'medium',
    Puducherry: 'medium',
    Uttarakhand: 'high',
    Himachal_Pradesh: 'high',
    Jammu_Kashmir: 'high',
    Tripura: 'medium',
    Meghalaya: 'medium',
    Manipur: 'medium',
    Nagaland: 'medium',
    Mizoram: 'medium',
    Arunachal_Pradesh: 'medium',
    Sikkim: 'medium',
    Ladakh: 'medium',
    Andaman_Nicobar: 'medium',
    Rural_UP: 'high',
    Rural_Bihar: 'high',
    Rural_Rajasthan: 'high',
    Rural_MP: 'high',
    Rural_Odisha: 'high',
    Rural_Jharkhand: 'high',
    Rural_Assam: 'high',
    Rural_WB: 'high',
    Rural_Maharashtra: 'high',
    Rural_Karnataka: 'high',
    Rural_AP: 'high',
    Rural_TN: 'high',
    Rural_Gujarat: 'high',
    default: 'high',
  },
  Domestic_Workers: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Telangana: 'high',
    Gujarat: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Chandigarh: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Rural_UP: 'low',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'low',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'low',
    Rural_Assam: 'low',
    Rural_WB: 'medium',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'medium',
    Rural_AP: 'medium',
    Rural_TN: 'medium',
    Rural_Gujarat: 'low',
    Andaman_Nicobar: 'low',
    Ladakh: 'low',
    default: 'medium',
  },
  Ecommerce: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Punjab: 'medium',
    Haryana: 'high',
    Rajasthan: 'medium',
    Chandigarh: 'medium',
    Uttar_Pradesh: 'medium',
    Madhya_Pradesh: 'medium',
    Bihar: 'low',
    Odisha: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'low',
    Rural_UP: 'low',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'none',
    Rural_MP: 'none',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    default: 'low',
  },
  Education_Private: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Punjab: 'medium',
    Haryana: 'medium',
    Rajasthan: 'medium',
    Uttar_Pradesh: 'medium',
    Madhya_Pradesh: 'medium',
    Bihar: 'low',
    Odisha: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'medium',
    Chandigarh: 'high',
    Goa: 'medium',
    Puducherry: 'medium',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'medium',
    Jammu_Kashmir: 'medium',
    Tripura: 'low',
    Meghalaya: 'medium',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Sikkim: 'low',
    Ladakh: 'low',
    Andaman_Nicobar: 'low',
    Rural_UP: 'low',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'low',
    Rural_MP: 'low',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'low',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    default: 'medium',
  },
  Electronics_Assembly: {
    Tamil_Nadu: 'high',
    Karnataka: 'high',
    Maharashtra: 'high',
    Gujarat: 'high',
    Andhra_Pradesh: 'high',
    Uttar_Pradesh: 'high',
    Uttarakhand: 'high',
    Himachal_Pradesh: 'high',
    Delhi: 'medium',
    Haryana: 'medium',
    West_Bengal: 'medium',
    Telangana: 'medium',
    Rajasthan: 'medium',
    Madhya_Pradesh: 'low',
    Punjab: 'low',
    Kerala: 'low',
    Bihar: 'none',
    Odisha: 'low',
    Jharkhand: 'none',
    Chhattisgarh: 'none',
    Assam: 'none',
    Rural_UP: 'none',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'none',
    Rural_MP: 'none',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'none',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Sikkim: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Goa: 'low',
    Puducherry: 'low',
    Chandigarh: 'low',
    default: 'low',
  },
  Finance_Banking: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'medium',
    Kerala: 'medium',
    Punjab: 'medium',
    Haryana: 'medium',
    Rajasthan: 'medium',
    Chandigarh: 'high',
    Goa: 'medium',
    Uttar_Pradesh: 'medium',
    Madhya_Pradesh: 'low',
    Bihar: 'low',
    Odisha: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'low',
    Uttarakhand: 'low',
    Himachal_Pradesh: 'low',
    Jammu_Kashmir: 'low',
    Tripura: 'low',
    Meghalaya: 'low',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Sikkim: 'low',
    Ladakh: 'none',
    Puducherry: 'low',
    Andaman_Nicobar: 'none',
    Rural_UP: 'none',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'none',
    Rural_MP: 'none',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    default: 'medium',
  },
  Fisheries: {
    Kerala: 'high',
    Tamil_Nadu: 'high',
    Andhra_Pradesh: 'high',
    Karnataka: 'high',
    Goa: 'high',
    Maharashtra: 'high',
    Gujarat: 'high',
    Rural_Gujarat: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    Andaman_Nicobar: 'high',
    Assam: 'high',
    Rural_Assam: 'high',
    Bihar: 'medium',
    Rural_Bihar: 'medium',
    Uttar_Pradesh: 'medium',
    Rural_UP: 'medium',
    Jharkhand: 'medium',
    Rural_Jharkhand: 'medium',
    Tripura: 'medium',
    Meghalaya: 'medium',
    Manipur: 'medium',
    Mizoram: 'medium',
    Arunachal_Pradesh: 'medium',
    Nagaland: 'medium',
    Sikkim: 'low',
    Madhya_Pradesh: 'medium',
    Rural_MP: 'medium',
    Chhattisgarh: 'medium',
    Punjab: 'medium',
    Haryana: 'medium',
    Rajasthan: 'low',
    Rural_Rajasthan: 'low',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'high',
    Rural_AP: 'high',
    Rural_TN: 'high',
    Delhi: 'none',
    Chandigarh: 'none',
    Ladakh: 'low',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'low',
    Jammu_Kashmir: 'low',
    Puducherry: 'high',
    default: 'medium',
  },
  Footwear_Leather: {
    Uttar_Pradesh: 'high',
    Tamil_Nadu: 'high',
    Maharashtra: 'high',
    West_Bengal: 'high',
    Punjab: 'high',
    Andhra_Pradesh: 'high',
    Karnataka: 'medium',
    Rajasthan: 'medium',
    Delhi: 'high',
    Haryana: 'medium',
    Gujarat: 'medium',
    Rural_UP: 'medium',
    Rural_TN: 'medium',
    Rural_WB: 'medium',
    Rural_AP: 'medium',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Bihar: 'low',
    Rural_Bihar: 'low',
    Madhya_Pradesh: 'low',
    Rural_MP: 'low',
    Odisha: 'low',
    Assam: 'none',
    Rural_Assam: 'none',
    Rural_Rajasthan: 'low',
    Rural_Gujarat: 'none',
    Rural_Jharkhand: 'none',
    Jharkhand: 'low',
    Chhattisgarh: 'none',
    Telangana: 'medium',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Sikkim: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Meghalaya: 'none',
    Tripura: 'none',
    Kerala: 'low',
    Himachal_Pradesh: 'none',
    Uttarakhand: 'low',
    Chandigarh: 'low',
    Goa: 'none',
    Puducherry: 'low',
    Jammu_Kashmir: 'low',
    default: 'low',
  },
  Gems_Jewellery: {
    Gujarat: 'high',
    Rural_Gujarat: 'medium',
    Rajasthan: 'high',
    Rural_Rajasthan: 'medium',
    Maharashtra: 'high',
    Kerala: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'medium',
    Delhi: 'high',
    West_Bengal: 'medium',
    Andhra_Pradesh: 'medium',
    Karnataka: 'medium',
    Punjab: 'medium',
    default: 'low',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
  },
  Government_PSU: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Rajasthan: 'high',
    Uttar_Pradesh: 'high',
    Madhya_Pradesh: 'high',
    Bihar: 'high',
    Odisha: 'high',
    Jharkhand: 'high',
    Chhattisgarh: 'high',
    Assam: 'high',
    Chandigarh: 'high',
    Goa: 'high',
    Puducherry: 'high',
    Uttarakhand: 'high',
    Himachal_Pradesh: 'high',
    Jammu_Kashmir: 'high',
    Tripura: 'high',
    Meghalaya: 'high',
    Manipur: 'high',
    Nagaland: 'high',
    Mizoram: 'high',
    Arunachal_Pradesh: 'high',
    Sikkim: 'high',
    Ladakh: 'high',
    Andaman_Nicobar: 'high',
    Rural_UP: 'medium',
    Rural_Bihar: 'medium',
    Rural_Rajasthan: 'medium',
    Rural_MP: 'medium',
    Rural_Odisha: 'medium',
    Rural_Jharkhand: 'medium',
    Rural_Assam: 'medium',
    Rural_WB: 'medium',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'medium',
    Rural_AP: 'medium',
    Rural_TN: 'medium',
    Rural_Gujarat: 'medium',
    default: 'high',
  },
  Healthcare_Private: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Rajasthan: 'medium',
    Uttar_Pradesh: 'medium',
    Madhya_Pradesh: 'medium',
    Bihar: 'medium',
    Odisha: 'medium',
    Jharkhand: 'medium',
    Chhattisgarh: 'medium',
    Assam: 'medium',
    Chandigarh: 'high',
    Goa: 'high',
    Puducherry: 'high',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'medium',
    Jammu_Kashmir: 'medium',
    Tripura: 'low',
    Meghalaya: 'low',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Sikkim: 'low',
    Ladakh: 'low',
    Andaman_Nicobar: 'low',
    Rural_UP: 'low',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'low',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'low',
    Rural_Assam: 'low',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'low',
    default: 'medium',
  },
  Hospitality: {
    Delhi: 'high',
    Maharashtra: 'high',
    Goa: 'high',
    Rajasthan: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Kerala: 'high',
    Gujarat: 'high',
    Uttarakhand: 'high',
    Himachal_Pradesh: 'high',
    Jammu_Kashmir: 'high',
    Sikkim: 'high',
    West_Bengal: 'high',
    Telangana: 'high',
    Andhra_Pradesh: 'medium',
    Punjab: 'medium',
    Haryana: 'medium',
    Uttar_Pradesh: 'medium',
    Puducherry: 'high',
    Chandigarh: 'medium',
    Andaman_Nicobar: 'high',
    Madhya_Pradesh: 'medium',
    Bihar: 'low',
    Odisha: 'medium',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'medium',
    Tripura: 'low',
    Meghalaya: 'medium',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Ladakh: 'high',
    Rural_UP: 'low',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'medium',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'low',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'low',
    default: 'medium',
  },
  IT_Software: {
    Karnataka: 'high',
    Maharashtra: 'high',
    Telangana: 'high',
    Tamil_Nadu: 'high',
    Delhi: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Gujarat: 'high',
    West_Bengal: 'high',
    Punjab: 'medium',
    Haryana: 'medium',
    Rajasthan: 'medium',
    Odisha: 'medium',
    Madhya_Pradesh: 'medium',
    Uttar_Pradesh: 'medium',
    Chandigarh: 'high',
    Rural_UP: 'none',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'none',
    Rural_MP: 'none',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    Bihar: 'low',
    Chhattisgarh: 'low',
    Jharkhand: 'low',
    Assam: 'low',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Arunachal_Pradesh: 'none',
    Nagaland: 'none',
    Manipur: 'none',
    Mizoram: 'none',
    Meghalaya: 'low',
    Sikkim: 'none',
    Tripura: 'none',
    default: 'medium',
  },
  Legal_Consulting: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'medium',
    Kerala: 'medium',
    Punjab: 'medium',
    Haryana: 'medium',
    Rajasthan: 'medium',
    Chandigarh: 'medium',
    Goa: 'medium',
    Uttar_Pradesh: 'medium',
    Madhya_Pradesh: 'low',
    Bihar: 'low',
    Odisha: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'low',
    Rural_UP: 'none',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'none',
    Rural_MP: 'none',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'none',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'none',
    Rural_TN: 'none',
    Rural_Gujarat: 'none',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    default: 'low',
  },
  Manufacturing_Heavy: {
    Jharkhand: 'high',
    Odisha: 'high',
    West_Bengal: 'high',
    Rural_Jharkhand: 'high',
    Rural_Odisha: 'high',
    Rural_WB: 'medium',
    Gujarat: 'high',
    Maharashtra: 'high',
    Tamil_Nadu: 'high',
    Karnataka: 'high',
    Andhra_Pradesh: 'high',
    Telangana: 'high',
    Madhya_Pradesh: 'high',
    Chhattisgarh: 'high',
    Uttarakhand: 'medium',
    Rajasthan: 'medium',
    Uttar_Pradesh: 'medium',
    Punjab: 'medium',
    Haryana: 'medium',
    Kerala: 'medium',
    Bihar: 'low',
    Assam: 'low',
    Rural_Assam: 'low',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'low',
    Rural_MP: 'medium',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'medium',
    Rural_AP: 'medium',
    Rural_TN: 'medium',
    Rural_Gujarat: 'low',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Sikkim: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Delhi: 'low',
    Chandigarh: 'none',
    Puducherry: 'low',
    Goa: 'medium',
    default: 'medium',
  },
  Manufacturing_Light: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Rajasthan: 'high',
    Haryana: 'high',
    Punjab: 'high',
    Uttar_Pradesh: 'high',
    Madhya_Pradesh: 'medium',
    Odisha: 'medium',
    Jharkhand: 'medium',
    Chhattisgarh: 'medium',
    Assam: 'medium',
    Bihar: 'medium',
    Kerala: 'medium',
    Chandigarh: 'medium',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'medium',
    Goa: 'medium',
    Puducherry: 'medium',
    Jammu_Kashmir: 'medium',
    Tripura: 'low',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Meghalaya: 'low',
    Arunachal_Pradesh: 'low',
    Sikkim: 'low',
    Ladakh: 'none',
    Andaman_Nicobar: 'low',
    Rural_UP: 'medium',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'medium',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'low',
    Rural_Assam: 'low',
    Rural_WB: 'medium',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'medium',
    Rural_AP: 'medium',
    Rural_TN: 'medium',
    Rural_Gujarat: 'low',
    default: 'medium',
  },
  Media_Entertainment: {
    Maharashtra: 'high',
    Tamil_Nadu: 'high',
    Telangana: 'high',
    Delhi: 'high',
    Karnataka: 'high',
    West_Bengal: 'high',
    Kerala: 'medium',
    Andhra_Pradesh: 'medium',
    Gujarat: 'medium',
    Rajasthan: 'medium',
    Punjab: 'medium',
    Uttar_Pradesh: 'medium',
    Assam: 'medium',
    Chandigarh: 'medium',
    Goa: 'low',
    Puducherry: 'low',
    Bihar: 'low',
    Odisha: 'low',
    Madhya_Pradesh: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Rural_UP: 'none',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'none',
    Rural_MP: 'none',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'none',
    Rural_AP: 'none',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    Manipur: 'low',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Sikkim: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Himachal_Pradesh: 'low',
    Uttarakhand: 'low',
    Jammu_Kashmir: 'low',
    Meghalaya: 'low',
    Tripura: 'low',
    default: 'low',
  },
  Mining: {
    Jharkhand: 'high',
    Rural_Jharkhand: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    Chhattisgarh: 'high',
    Madhya_Pradesh: 'high',
    Rural_MP: 'high',
    West_Bengal: 'high',
    Rural_WB: 'medium',
    Rajasthan: 'high',
    Rural_Rajasthan: 'high',
    Karnataka: 'high',
    Gujarat: 'high',
    Andhra_Pradesh: 'high',
    Goa: 'high',
    Assam: 'medium',
    Meghalaya: 'high',
    Nagaland: 'medium',
    Arunachal_Pradesh: 'medium',
    Delhi: 'none',
    Chandigarh: 'none',
    Puducherry: 'none',
    Andaman_Nicobar: 'low',
    Rural_UP: 'low',
    Rural_Bihar: 'low',
    Rural_Assam: 'low',
    Rural_TN: 'low',
    default: 'medium',
  },
  Pharmaceuticals: {
    Gujarat: 'high',
    Maharashtra: 'high',
    Andhra_Pradesh: 'high',
    Telangana: 'high',
    Karnataka: 'high',
    Himachal_Pradesh: 'high',
    Uttarakhand: 'high',
    Tamil_Nadu: 'medium',
    Delhi: 'medium',
    West_Bengal: 'medium',
    Madhya_Pradesh: 'medium',
    Rajasthan: 'medium',
    Punjab: 'medium',
    Haryana: 'medium',
    Uttar_Pradesh: 'medium',
    Kerala: 'medium',
    Goa: 'medium',
    Bihar: 'low',
    Odisha: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'low',
    Jammu_Kashmir: 'low',
    Chandigarh: 'low',
    Rural_UP: 'none',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'low',
    Rural_MP: 'low',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'none',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'low',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Manipur: 'none',
    Nagaland: 'none',
    Mizoram: 'none',
    Arunachal_Pradesh: 'none',
    Sikkim: 'none',
    default: 'low',
  },
  Plantations: {
    Assam: 'high',
    Rural_Assam: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Kerala: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    Karnataka: 'high',
    Rural_Karnataka: 'high',
    Himachal_Pradesh: 'high',
    Uttarakhand: 'high',
    Sikkim: 'high',
    Tripura: 'high',
    Arunachal_Pradesh: 'high',
    Manipur: 'medium',
    Nagaland: 'medium',
    Mizoram: 'medium',
    Meghalaya: 'medium',
    Rajasthan: 'none',
    Rural_Rajasthan: 'none',
    Gujarat: 'none',
    Rural_Gujarat: 'none',
    Bihar: 'low',
    Rural_Bihar: 'low',
    Uttar_Pradesh: 'low',
    Rural_UP: 'low',
    Punjab: 'none',
    Haryana: 'none',
    Delhi: 'none',
    Madhya_Pradesh: 'none',
    Rural_MP: 'none',
    Maharashtra: 'low',
    Rural_Maharashtra: 'low',
    Ladakh: 'none',
    Chandigarh: 'none',
    Andaman_Nicobar: 'low',
    default: 'low',
  },
  Pottery_Handicraft: {
    Uttar_Pradesh: 'high',
    Rural_UP: 'high',
    Rajasthan: 'high',
    Rural_Rajasthan: 'high',
    West_Bengal: 'high',
    Rural_WB: 'high',
    Gujarat: 'high',
    Rural_Gujarat: 'high',
    Andhra_Pradesh: 'high',
    Rural_AP: 'high',
    Karnataka: 'high',
    Rural_Karnataka: 'high',
    Maharashtra: 'high',
    Rural_Maharashtra: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    Odisha: 'high',
    Rural_Odisha: 'high',
    Madhya_Pradesh: 'high',
    Rural_MP: 'high',
    Assam: 'medium',
    Rural_Assam: 'medium',
    Bihar: 'medium',
    Rural_Bihar: 'medium',
    Manipur: 'medium',
    Nagaland: 'medium',
    Mizoram: 'medium',
    Meghalaya: 'medium',
    Tripura: 'medium',
    Arunachal_Pradesh: 'medium',
    Sikkim: 'medium',
    Kerala: 'medium',
    Himachal_Pradesh: 'medium',
    Uttarakhand: 'medium',
    Jammu_Kashmir: 'high',
    Punjab: 'medium',
    Haryana: 'medium',
    Jharkhand: 'medium',
    Rural_Jharkhand: 'medium',
    Telangana: 'high',
    Delhi: 'low',
    Chandigarh: 'none',
    Ladakh: 'medium',
    Andaman_Nicobar: 'low',
    Chhattisgarh: 'medium',
    Puducherry: 'medium',
    Goa: 'low',
    default: 'medium',
  },
  Retail_Trade: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Rajasthan: 'high',
    Uttar_Pradesh: 'high',
    Madhya_Pradesh: 'medium',
    Bihar: 'medium',
    Odisha: 'medium',
    Jharkhand: 'medium',
    Chhattisgarh: 'medium',
    Assam: 'medium',
    Chandigarh: 'high',
    Goa: 'high',
    Puducherry: 'medium',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'medium',
    Jammu_Kashmir: 'medium',
    Tripura: 'medium',
    Meghalaya: 'medium',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Sikkim: 'low',
    Ladakh: 'low',
    Andaman_Nicobar: 'low',
    Rural_UP: 'medium',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'medium',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'low',
    Rural_Assam: 'low',
    Rural_WB: 'medium',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'medium',
    Rural_AP: 'medium',
    Rural_TN: 'medium',
    Rural_Gujarat: 'low',
    default: 'medium',
  },
  Salt_Farming: {
    Gujarat: 'high',
    Rural_Gujarat: 'high',
    Rajasthan: 'high',
    Rural_Rajasthan: 'high',
    Tamil_Nadu: 'high',
    Rural_TN: 'high',
    Andhra_Pradesh: 'high',
    Rural_AP: 'high',
    Maharashtra: 'medium',
    default: 'none',
    Odisha: 'low',
    West_Bengal: 'low',
    Goa: 'low',
  },
  Security_Services: {
    Delhi: 'high',
    Maharashtra: 'high',
    Karnataka: 'high',
    Tamil_Nadu: 'high',
    Gujarat: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Kerala: 'medium',
    Punjab: 'high',
    Haryana: 'high',
    Rajasthan: 'medium',
    Uttar_Pradesh: 'medium',
    Madhya_Pradesh: 'medium',
    Bihar: 'low',
    Odisha: 'low',
    Jharkhand: 'low',
    Chhattisgarh: 'low',
    Assam: 'low',
    Chandigarh: 'high',
    Goa: 'medium',
    Puducherry: 'medium',
    Rural_UP: 'low',
    Rural_Bihar: 'none',
    Rural_Rajasthan: 'low',
    Rural_MP: 'low',
    Rural_Odisha: 'none',
    Rural_Jharkhand: 'none',
    Rural_Assam: 'none',
    Rural_WB: 'low',
    Rural_Maharashtra: 'low',
    Rural_Karnataka: 'low',
    Rural_AP: 'low',
    Rural_TN: 'low',
    Rural_Gujarat: 'none',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Sikkim: 'low',
    Ladakh: 'low',
    Andaman_Nicobar: 'low',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'low',
    Jammu_Kashmir: 'medium',
    Tripura: 'low',
    Meghalaya: 'low',
    default: 'medium',
  },
  Textiles_Garment: {
    Gujarat: 'high',
    Maharashtra: 'high',
    Tamil_Nadu: 'high',
    Telangana: 'high',
    Andhra_Pradesh: 'high',
    Rajasthan: 'high',
    Madhya_Pradesh: 'high',
    Karnataka: 'high',
    West_Bengal: 'high',
    Uttar_Pradesh: 'high',
    Rural_UP: 'high',
    Rural_WB: 'high',
    Rural_TN: 'high',
    Rural_Karnataka: 'high',
    Rural_AP: 'high',
    Rural_Rajasthan: 'high',
    Rural_MP: 'high',
    Rural_Gujarat: 'medium',
    Rural_Maharashtra: 'medium',
    Assam: 'high',
    Rural_Assam: 'high',
    Manipur: 'high',
    Nagaland: 'medium',
    Mizoram: 'medium',
    Meghalaya: 'medium',
    Tripura: 'medium',
    Arunachal_Pradesh: 'low',
    Punjab: 'medium',
    Haryana: 'medium',
    Bihar: 'medium',
    Rural_Bihar: 'medium',
    Odisha: 'medium',
    Rural_Odisha: 'medium',
    Kerala: 'medium',
    Himachal_Pradesh: 'low',
    Uttarakhand: 'low',
    Delhi: 'low',
    Chandigarh: 'none',
    Ladakh: 'none',
    Andaman_Nicobar: 'none',
    Goa: 'low',
    Puducherry: 'medium',
    Sikkim: 'low',
    Rural_Jharkhand: 'low',
    default: 'medium',
  },
  Transport_Logistics: {
    Delhi: 'high',
    Maharashtra: 'high',
    Gujarat: 'high',
    Tamil_Nadu: 'high',
    Karnataka: 'high',
    Telangana: 'high',
    West_Bengal: 'high',
    Andhra_Pradesh: 'high',
    Rajasthan: 'high',
    Punjab: 'high',
    Haryana: 'high',
    Uttar_Pradesh: 'high',
    Madhya_Pradesh: 'medium',
    Bihar: 'medium',
    Odisha: 'medium',
    Jharkhand: 'medium',
    Chhattisgarh: 'medium',
    Assam: 'medium',
    Kerala: 'medium',
    Chandigarh: 'high',
    Goa: 'medium',
    Uttarakhand: 'medium',
    Himachal_Pradesh: 'medium',
    Jammu_Kashmir: 'medium',
    Tripura: 'low',
    Meghalaya: 'low',
    Manipur: 'low',
    Nagaland: 'low',
    Mizoram: 'low',
    Arunachal_Pradesh: 'low',
    Sikkim: 'low',
    Ladakh: 'low',
    Andaman_Nicobar: 'low',
    Puducherry: 'medium',
    Rural_UP: 'medium',
    Rural_Bihar: 'low',
    Rural_Rajasthan: 'medium',
    Rural_MP: 'low',
    Rural_Odisha: 'low',
    Rural_Jharkhand: 'low',
    Rural_Assam: 'low',
    Rural_WB: 'medium',
    Rural_Maharashtra: 'medium',
    Rural_Karnataka: 'medium',
    Rural_AP: 'medium',
    Rural_TN: 'medium',
    Rural_Gujarat: 'low',
    default: 'medium',
  },
};

const COVERAGE_FACTOR = { high:1.0, medium:0.75, low:0.35, none:0.15 };

function capCoverageByCityConfidence(level, region) {
  const conf = resolveLocationBasket(region)?.confidence || CITY_COSTS[region]?.confidence;
  if (conf === 'low' && (level === 'high' || level === 'medium')) return 'low';
  if (conf === 'medium' && level === 'high') return 'medium';
  return level;
}

function getDataCoverage(industry, region) {
  const ind = COVERAGE_MATRIX[industry];
  if (!ind) return capCoverageByCityConfidence('medium', region);
  let level;
  if (ind[region] !== undefined) level = ind[region];
  else {
    const parent = parentStateOf(region);
    if (parent && ind[parent] !== undefined) level = ind[parent];
    else level = ind.default ?? 'medium';
  }
  return capCoverageByCityConfidence(level, region);
}

// ── Industry classification flags ────────────────────────────────────────────
// Piece-rate: industries where workers are paid per unit, not per day/hour.
// The Code on Wages S.12 mandates they receive AT LEAST the time-rate minimum,
// but enforcement is weak. Prevailing wages in these sectors often reflect
// piece-rate earnings that may fall below the daily legal minimum.
const PIECE_RATE_INDUSTRIES = new Set([
  'Salt_Farming', 'Beedi_Manufacturing', 'Pottery_Handicraft',
  'Gems_Jewellery', 'Footwear_Leather', 'Aquaculture_Seafood',
  'Plantations',  // tea plucking is weight-based piece rate
]);

// CTC-distortion: formal industries where gross salary surveys include
// allowances that may not form part of statutory "wages" under Code on Wages S.2.
// Basic + DA can legally be as low as 50% of CTC, meaning the effective
// purchasing wage is lower than the gross figure suggests.
const CTC_DISTORTION_INDUSTRIES = new Set([
  'IT_Software', 'Finance_Banking', 'Legal_Consulting', 'Ecommerce',
  'Pharmaceuticals', 'Healthcare_Private', 'Media_Entertainment',
  'Government_PSU', // PSU uses Pay Matrix — no distortion; exclude
]);
// Remove PSU from distortion set since Pay Commission wages are fully statutory
CTC_DISTORTION_INDUSTRIES.delete('Government_PSU');

// Overtime-endemic: industries where unpaid or underpaid overtime is documented.
// Code on Wages S.14 mandates 2× rate for overtime.
// These industries routinely see 10-12 hour days in formal sector too.
const OVERTIME_RISK_INDUSTRIES = new Set([
  'Construction', 'Manufacturing_Heavy', 'Manufacturing_Light',
  'Textiles_Garment', 'Auto_Components', 'Electronics_Assembly',
  'Transport_Logistics', 'Brick_Kiln', 'Mining',
  'Hospitality', // hotel staff routinely work split shifts >8hrs
]);

// ── DWI computation ───────────────────────────────────────────────────────────

function lsMult(score, cat) {
  const n = (score - 1) / 9;
  return { food:0.70+0.55*n, energy:0.80+0.30*n, housing:0.60+0.90*n,
           healthcare:0.65+0.70*n, transport:0.60+0.80*n,
           social:0.50+1.00*n, leisure:0.30+1.80*n }[cat] ?? 1.0;
}

function assignVerdict(ratio, lifestyle) {
  if (ratio < 0.85) {
    if (lifestyle < 4.0)  return { verdict:'dignity_crisis',     scale:1.00 };
    if (lifestyle >= 6.0) return { verdict:'cost_adjusted_down', scale:0.90 };
    return                       { verdict:'cost_accurate',       scale:1.00 };
  }
  if (ratio > 1.5 && lifestyle >= 6.0) return { verdict:'false_negative_risk', scale:1.10 };
  return { verdict:'cost_accurate', scale:1.00 };
}

function computeDWI({ country, industry, region, familySize, employmentType = 'wage_employed', indData, regData, baseCosts, tierMults, asuseData }) {
  const ind  = indData?.[country]?.[industry];
  let reg  = regData?.[country]?.[region];
  const cityBasket = country === 'IN' ? resolveLocationBasket(region) : null;
  // A looked-up town has no wage row of its own: use the worker's state,
  // whichever state its costs came from.
  if (!reg && cityBasket) reg = regData?.[country]?.[parentStateOf(region)];
  const base = cityBasket ? pickCostCats(cityBasket) : baseCosts?.[country];
  if (!ind || !reg || !base) return null;

  const isOwnAccount = employmentType === 'own_account_household';

  const { lifestyle:ls, p25, p50, p75 } = ind;
  const { tier, costIdx } = reg;
  // Uttar Pradesh sets its minimum by district; other states use one figure.
  const regionMin = country === 'IN' && (parentStateOf(region) || region) === 'Uttar_Pradesh'
    ? upMinWage(region, cityBasket?.upDistrict)
    : reg.minWage;
  // Two-tier wage floor: only verified industry×region day-rates may raise
  // the statutory floor. Unverified generic minDay must not override regionMin.
  const {
    verified,
    wageFloorConfidence,
    effectiveMin,
    wageFloorSource,
  } = resolveWageFloor({ country, industry, region, regionMin });
  // Location baskets are already priced — do not re-apply state costIdx or
  // metro/tier multipliers (that would double-scale). Prevailing wages still
  // use the parent-state wageIdx so P50 does not jump to the Delhi baseline.
  const locIdx       = cityBasket ? 1 : costIdx;
  const wageIdx      = cityBasket?.wageIdx ?? costIdx;
  const ancillaryIdx = cityBasket?.ancillaryIdx ?? costIdx;
  const tierM        = cityBasket ? CITY_TIER_UNITY : (tierMults[tier] ?? tierMults.tier1);
  const costBasketSource = cityBasket
    ? (cityBasket.sourceMeta || {
        type: cityBasket.source,
        city: region,
        capital: cityBasket.capital,
        kmFromCapital: cityBasket.kmFromCapital,
        asOf: cityBasket.asOf,
        confidence: cityBasket.confidence,
        note: 'Location-priced dignity basket. Not Anker/NSS line items.',
      })
    : { type: 'national_base', country };

  // ── Family size adjustments (shared by both employment paths) ─────────────
  const fs = Math.min(familySize, 6);
  const foodAdj    = 0.55 + 0.18 * fs;
  const socialAdj  = 0.50 + 0.15 * fs;
  const housingAdj = 0.65 + 0.12 * Math.min(fs, 4);

  const hasChildren = fs >= 3;
  const childcareMonthly = (ls >= 6 && hasChildren)
    ? Math.round(2500 * ancillaryIdx * (ls - 4) / 6)
    : (ls >= 4 && hasChildren)
    ? Math.round(800 * ancillaryIdx)
    : 0;
  const mobileMonthly = Math.round(250 * ancillaryIdx * (0.8 + 0.04 * fs));

  let totalRaw = 0;
  const costs = {};
  const cats = country === 'IN' ? COST_CATS : Object.keys(base);
  for (const cat of cats) {
    const baseVal = base[cat];
    if (baseVal == null) continue;
    let v = baseVal * locIdx * (tierM[cat] ?? 0.8) * lsMult(ls, cat);
    if (cat === 'food')    v *= foodAdj;
    if (cat === 'social')  v *= socialAdj;
    if (cat === 'housing') v *= housingAdj;
    costs[cat] = Math.round(v);
    totalRaw  += v;
  }
  if (childcareMonthly > 0) { costs['childcare'] = childcareMonthly; totalRaw += childcareMonthly; }
  if (mobileMonthly > 0)    { costs['mobile']    = mobileMonthly;    totalRaw += mobileMonthly; }

  // ── Own-account household producer path ───────────────────────────────────
  // Income grounded in ASUSE 2023-24 (MoSPI) enterprise GVA per worker.
  // Normalization: basket divided by avg_workers_per_enterprise (from ASUSE)
  // instead of the lifestyle-based workersPerHousehold used for wage workers.
  // This avoids double-counting since ASUSE GVA is already per enterprise worker
  // (including unpaid family helpers). informality_flag is not applicable.
  if (isOwnAccount) {
    const nicCode = IND_NIC[industry];
    const asuse   = nicCode ? resolveAsuse(nicCode, region, asuseData) : null;

    if (!asuse) {
      // No ASUSE data available — signal caller to disable the toggle
      return { __asuse_unavailable: true };
    }

    const { gva: asuseGva, workers: asuseWorkers, coverage_tier, data_source } = asuse;
    // Per-worker cost: divide household basket by ASUSE avg enterprise workers
    const costWithBuffer   = Math.round((totalRaw * 1.15) / asuseWorkers);
    const realWage         = asuseGva;                     // per enterprise worker
    const ratio            = realWage / costWithBuffer;
    const { verdict, scale } = assignVerdict(ratio, ls);
    // Show the model's own dignity-cost estimate. The legal minimum stays a
    // separate comparison figure and is not used to raise the displayed cost.
    const modelMonthly     = Math.round(costWithBuffer * scale);
    const finalDWI         = modelMonthly;
    const gap              = Math.max(0, Math.round(finalDWI - effectiveMin));
    const surplus          = Math.max(0, Math.round(effectiveMin - finalDWI));
    const wageP25          = Math.round(p25 * wageIdx);
    const wageP50          = Math.round(p50 * wageIdx);
    const wageP75          = Math.round(p75 * wageIdx);

    const { spendingShares, maslowTierShares } = computeSpendingShares(costs, totalRaw);
    const savingsAdvice = buildSavingsAdvice({
      lifestyleScore: ls,
      costs,
      dwiMonthly: finalDWI,
      prevailingWage: realWage,
      workersPerHousehold: asuseWorkers,
    });

    // Which tiers does actual enterprise income fund, walked bottom-up?
    // Normalised by ASUSE enterprise workers, matching costWithBuffer above.
    const maslowCoverage = computeTierCoverage({
      costs,
      totalRaw,
      workersPerHousehold: asuseWorkers,
      availableIncome: realWage,
      deductions: 0, // TODO: monthly debt servicing once AIDIS rate tables are sourced
    });

    const dataCoverage   = getDataCoverage(industry, region);
    const coverageFactor = COVERAGE_FACTOR[dataCoverage] ?? 0.75;
    const CONF_RAW = { dignity_crisis:0.88, cost_accurate:0.85, false_negative_risk:0.78, cost_adjusted_down:ratio<0.5?0.52:0.62 };
    const CONF     = Object.fromEntries(Object.entries(CONF_RAW).map(([k,v]) => [k, +(v * coverageFactor).toFixed(2)]));
    const verdictConfidence = CONF[verdict] ?? 0.75;
    const POLICY   = {
      dignity_crisis:      'Household enterprise income is below the dignity basket. This household cannot meet basic needs from enterprise activity alone.',
      cost_accurate:       'Household enterprise income is broadly consistent with the cost basket. This is a reasonable dignity benchmark.',
      false_negative_risk: 'Enterprise income substantially exceeds the cost basket — the dignity benchmark may be conservative for this sector.',
      cost_adjusted_down:  'Enterprise income is well below expected for this industry type. Verify region-industry combination or check for data coverage gaps.',
    };
    const SEVERITY = { dignity_crisis:'critical', cost_accurate:gap>0?'gap':surplus>0?'surplus':'match', false_negative_risk:'underestimate', cost_adjusted_down:'anomaly' };

    return {
      country,
      input:          { industry, region, familySize, employmentType: 'own_account_household' },
      employmentType: 'own_account_household',
      incomeBasis:    'mixed_income_per_enterprise_worker',
      asuseContext:   { dataSource: data_source, avgEnterpriseWorkers: asuseWorkers, coverageTier: coverage_tier, nicCode,
                        note: 'GVA per enterprise worker from ASUSE (MoSPI survey of unincorporated enterprises). Includes unpaid family labor. Not comparable to a wage rate.' },
      lifestyle:      { score:ls, tier:ls>=8?'Luxury':ls>=6?'Upper-Middle':ls>=4?'Middle':'Basic' },
      householdNorm:  { workersPerHousehold: asuseWorkers, familySize, note: `Total household basket divided by ${asuseWorkers} average enterprise workers (ASUSE). Earner normalization for wage workers not applied.` },
      costBasket:     { ...costs, totalWithBuffer: costWithBuffer },
      costBasketSource,
      spendingShares,
      maslowTierShares,
      maslowCoverage,
      savingsAdvice,
      wages: {
        effectiveMinWage:   effectiveMin,
        // Wage percentiles stay on one wage-worker source so p25 ≤ p50 ≤ p75.
        wageP25,
        wageP50,
        wageP75,
        realWageP25:        wageP25,
        realWageP50:        Math.round(realWage),        // household GVA per worker
        realWageP75:        wageP75,
        enterpriseIncome:   Math.round(realWage),
        ratio:              +ratio.toFixed(3),
        informality:        null,                        // not applicable for self-employed
        informality_note:   'not_applicable_self_employed',
        wagesBelowLegal:    realWage < effectiveMin,
        isPieceRate:        false,
        ctcDistortionRisk:  false,
        overtimeRisk:       false,
        wageFloorConfidence,
        verifiedDayRate:    verified?.rate ?? null,
      },
      dwi:     { monthly:Math.round(finalDWI), hourly:+(finalDWI/208).toFixed(2), annual:Math.round(finalDWI*12), gap, surplus, meetsMinimum:finalDWI>=effectiveMin, modelMonthly, belowLegalMin:finalDWI<effectiveMin },
      verdict: { assessment:verdict, confidence:verdictConfidence, policy:POLICY[verdict]??'', severity:SEVERITY[verdict]??'unknown' },
      dataCoverage: { level:dataCoverage, factor:coverageFactor, note: dataCoverage==='none'?'This industry does not typically operate in this region.':dataCoverage==='low'?'Limited data — treat with caution.':dataCoverage==='high'?'Good data coverage.':'Moderate data coverage.' },
      confidence: buildConfidence({
        dataCoverageLevel: dataCoverage,
        verdictConfidence,
        wageFloorConfidence,
        wageFloorSource,
        verdict,
      }),
    };
  }

  // ── Standard wage-employed path (unchanged) ───────────────────────────────
  const workersPerHousehold = ls >= 6 ? 1.5 : ls >= 4 ? 1.2 : 1.0;
  const realWage     = p50 * wageIdx;
  const costWithBuffer = Math.round((totalRaw * 1.15) / workersPerHousehold);
  const ratio          = realWage / costWithBuffer;
  const { verdict, scale } = assignVerdict(ratio, ls);
  const informality    = realWage < effectiveMin * 0.75;
  // Show the model's own dignity-cost estimate. The legal minimum stays a
  // separate comparison figure and is not used to raise the displayed cost.
  const modelMonthly   = Math.round(costWithBuffer * scale);
  const finalDWI       = modelMonthly;
  const gap            = Math.max(0, Math.round(finalDWI - effectiveMin));
  const surplus        = Math.max(0, Math.round(effectiveMin - finalDWI));

  // ── Spending share vector: share_k(L) = cost_k / Σ cost_k ────────────────
  // Expresses the Maslow pyramid shape as explicit proportions.
  // Each value is the % of total basket (pre-buffer) spent on that category.
  // As lifestyle score rises: food share falls, leisure share rises —
  // the pyramid grows taller AND changes shape. This is a first-class output.
  const { spendingShares, maslowTierShares } = computeSpendingShares(costs, totalRaw);
  const savingsAdvice = buildSavingsAdvice({
    lifestyleScore: ls,
    costs,
    dwiMonthly: finalDWI,
    prevailingWage: realWage,
    workersPerHousehold,
  });

  // ── Tier coverage: which tiers does the prevailing wage actually fund? ────
  // Shares describe the shape of the basket; coverage describes what the
  // worker can afford. Walked bottom-up against realWage (P50), normalised by
  // earners per household so it is comparable to costWithBuffer.
  const maslowCoverage = computeTierCoverage({
    costs,
    totalRaw,
    workersPerHousehold,
    availableIncome: realWage,
    deductions: 0, // TODO: monthly debt servicing once AIDIS rate tables are sourced
  });

  const dataCoverage = getDataCoverage(industry, region);
  const coverageFactor = COVERAGE_FACTOR[dataCoverage] ?? 0.75;
  const CONF_RAW = { dignity_crisis:informality?0.80:0.92, cost_accurate:0.90, false_negative_risk:0.82, cost_adjusted_down:ratio<0.5?0.55:0.65 };
  const CONF = Object.fromEntries(Object.entries(CONF_RAW).map(([k,v]) => [k, +(v * coverageFactor).toFixed(2)]));
  const verdictConfidence = CONF[verdict] ?? 0.75;
  const POLICY  = {
    dignity_crisis:      'Workers cannot meet their basic needs at prevailing wages. Structural wage reform and enforcement action are urgently required.',
    cost_accurate:       'The estimated dignity wage is well-grounded against local cost of living. This is a reliable benchmark.',
    false_negative_risk: 'Prevailing market wages substantially exceed the estimated cost basket, suggesting the lifestyle benchmark may be conservative for this sector.',
    cost_adjusted_down:  'Anomalous pairing — market wages are well below expected for this industry tier. Verify location-industry combination.',
  };
  const SEVERITY = { dignity_crisis:'critical', cost_accurate:gap>0?'gap':surplus>0?'surplus':'match', false_negative_risk:'underestimate', cost_adjusted_down:'anomaly' };

  return {
    country,
    input: { industry, region, familySize },
    lifestyle: { score:ls, tier:ls>=8?'Luxury':ls>=6?'Upper-Middle':ls>=4?'Middle':'Basic' },
    householdNorm: { workersPerHousehold, familySize, note: `Total household basket divided by ${workersPerHousehold} estimated earner${workersPerHousehold!==1?'s':''} per household` },
    costBasket: { ...costs, totalWithBuffer:costWithBuffer },
    costBasketSource,
    spendingShares,        // category % of total pre-buffer basket
    maslowTierShares,      // tier % of total (Physiological, Safety, Belonging, Esteem)
    maslowCoverage,        // which tiers the prevailing wage actually funds
    savingsAdvice,
    wages: {
      effectiveMinWage: effectiveMin,
      realWageP25:      Math.round(p25 * wageIdx),
      realWageP50:      Math.round(realWage),
      realWageP75:      Math.round(p75 * wageIdx),
      wageP25:          Math.round(p25 * wageIdx),
      wageP50:          Math.round(p50 * wageIdx),
      wageP75:          Math.round(p75 * wageIdx),
      ratio:            +ratio.toFixed(3),
      informality,
      wagesBelowLegal:  realWage < effectiveMin,
      // Code on Wages 2019 compliance flags
      isPieceRate:      PIECE_RATE_INDUSTRIES.has(industry),
      ctcDistortionRisk: CTC_DISTORTION_INDUSTRIES.has(industry),
      overtimeRisk:     OVERTIME_RISK_INDUSTRIES.has(industry),
      wageFloorConfidence,
      verifiedDayRate:    verified?.rate ?? null,
      // Effective statutory wage = realWageP50. For CTC-distortion industries,
      // actual take-home purchasing wage may be closer to 50-70% of this figure
      // if the employer structures compensation with high allowances.
      effectiveStatutoryWageNote: CTC_DISTORTION_INDUSTRIES.has(industry)
        ? 'Gross market wage shown. Under Code on Wages 2019 S.2, statutory wages (basic+DA) may be 50-70% of gross CTC in formally structured compensation packages.'
        : PIECE_RATE_INDUSTRIES.has(industry)
        ? 'Piece-rate industry. Prevailing wages reflect unit-based earnings. Code on Wages S.12 mandates time-rate minimum as floor, but enforcement varies.'
        : null,
    },
    dwi: { monthly:Math.round(finalDWI), hourly:+(finalDWI/208).toFixed(2), annual:Math.round(finalDWI*12), gap, surplus, meetsMinimum:finalDWI>=effectiveMin, modelMonthly, belowLegalMin:finalDWI<effectiveMin },
    verdict: { assessment:verdict, confidence:verdictConfidence, policy:POLICY[verdict]??'', severity:SEVERITY[verdict]??'unknown' },
    dataCoverage: { level:dataCoverage, factor:coverageFactor, note: dataCoverage==='none' ? 'This industry does not typically operate in this region — results are estimates only.' : dataCoverage==='low' ? 'Limited data available for this industry-region combination — treat with caution.' : dataCoverage==='medium' ? 'Moderate data coverage — estimate derived from regional analogues.' : 'Good data coverage for this industry-region combination.' },
    confidence: buildConfidence({
      dataCoverageLevel: dataCoverage,
      verdictConfidence,
      wageFloorConfidence,
      wageFloorSource,
      verdict,
    }),
  };
}

// ── Handler ───────────────────────────────────────────────────────────────────

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error:'Method not allowed' });

  const { guardDwiRequest } = await import('../../lib/abuseGuard.js');
  const { normalizeDwiInput } = await import('../../lib/dwiInput.js');

  const body = req.body || {};
  const { state: pickerState, locationQuery } = body;

  if (typeof body.region === 'string' && body.region.startsWith('Dyn_') && locationQuery && pickerState) {
  try {
    await resolveCityOnline({ state: pickerState, query: String(locationQuery).trim() });
  } catch {
    /* rehydrate best-effort */
  }
  }

  const parsed = normalizeDwiInput(body);
  if (!parsed.ok) {
    return res.status(parsed.status).json({ error: parsed.error });
  }

  const guard = guardDwiRequest(req, {
    industry: parsed.industry,
    region: parsed.region,
  });
  if (!guard.ok) {
    res.setHeader('Retry-After', String(guard.retryAfterSec));
    return res.status(guard.status).json({
      error: guard.error,
      message: 'Too many requests. Please wait before trying again.',
      retryAfterSec: guard.retryAfterSec,
    });
  }

  const { country, industry, region, familySize, employment_type } = parsed;

  let indData, regData, baseCosts, tierMults, asuseData = null, dataSource = 'fallback';

  // Deep-merge country→id maps so DB rows win, but hardcoded fallbacks fill gaps
  // (e.g. industries added to the UI before they were seeded into Neon).
  const mergeMaps = (primary, fallback) => {
    const out = {};
    for (const src of [fallback, primary]) {
      for (const [c, map] of Object.entries(src || {})) {
        out[c] = { ...(out[c] || {}), ...(map || {}) };
      }
    }
    return out;
  };

  if (process.env.DATABASE_URL) {
    try {
      const { neon } = await import('@neondatabase/serverless');
      const sql = neon(process.env.DATABASE_URL);
      const [r, i, b, t, a] = await Promise.all([
        loadRegions(sql), loadIndustries(sql), loadBaseCosts(sql), loadTierMults(sql), loadAsuse(sql)
      ]);
      // Only use DB data if the core tables are actually populated.
      // If DB is connected but schema hasn't been run yet (empty tables),
      // fall through to the hardcoded fallback constants below.
      const dbHasData = Object.keys(r || {}).length > 0
                     && Object.keys(i || {}).length > 0
                     && Object.keys(b || {}).length > 0
                     && Object.keys(t || {}).length > 0;
      if (dbHasData) {
        regData    = mergeMaps(r, FB_REGIONS);
        indData    = mergeMaps(i, FB_INDUSTRIES);
        baseCosts  = { ...FB_BASE_COSTS, ...b };
        tierMults  = { ...FB_TIERS, ...t };
        asuseData  = a;
        dataSource = 'live_db';
      } else {
        console.warn('DB connected but tables appear empty — using hardcoded fallback data.');
      }
    } catch (err) {
      console.error('DB error, using fallback:', err.message);
    }
  }

  if (dataSource === 'fallback') {
    indData = FB_INDUSTRIES; regData = FB_REGIONS;
    baseCosts = FB_BASE_COSTS; tierMults = FB_TIERS;
    // asuseData stays null → resolveAsuse falls back to FB_ASUSE
  }

  const result = computeDWI({ country, industry, region, familySize, employmentType: employment_type, indData, regData, baseCosts, tierMults, asuseData });
  if (!result) {
    return res.status(400).json({
      error: 'Unknown combination — check country, industry, and region values',
      detail: {
        hasIndustry: Boolean(indData?.[country]?.[industry]),
        hasRegion:   Boolean(regData?.[country]?.[region]),
        hasBaseCost: Boolean(baseCosts?.[country]),
      },
    });
  }

  // Signal when own-account is requested but ASUSE data unavailable for this combo
  if (result.__asuse_unavailable) {
    return res.status(422).json({ error:'own_account_unavailable', message:'No ASUSE data available for this industry. The self-employed option cannot be shown.' });
  }

  result.meta = { dataSource, computedAt: new Date().toISOString() };

  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
  return res.status(200).json(result);
}

export default handler;
