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
    (out[r.country] ??= {})[r.region_id] = {
      minWage: r.min_wage, tier: r.tier, costIdx: r.cost_idx, currency: r.currency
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
    (out[r.country] ??= {})[r.industry_id] = {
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
    out[r.country] = {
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
    out[r.tier] = {
      food: r.food, energy: r.energy, housing: r.housing,
      healthcare: r.healthcare, transport: r.transport,
      social: r.social, leisure: r.leisure
    };
  }
  return store('tierMults', out);
}

// ── Hardcoded fallback data ───────────────────────────────────────────────────
// Used when DATABASE_URL is not set or DB is unreachable.
// Keep in sync with the seed data in db/schema.sql.

const FB_BASE_COSTS = {
  IN: { food:5500,    energy:1800,   housing:12000,   healthcare:3500,    transport:3000,    social:2000,   leisure:2500    },
  BD: { food:7000,    energy:1200,   housing:12000,   healthcare:3000,    transport:2500,    social:1800,   leisure:2000    },
  VN: { food:3200000, energy:800000, housing:6000000, healthcare:1500000, transport:1200000, social:900000, leisure:1100000 },
};

const FB_TIERS = {
  metro: { food:1.00, energy:0.95, housing:1.00, healthcare:1.00, transport:1.00, social:1.00, leisure:1.00 },
  tier1: { food:0.82, energy:0.90, housing:0.65, healthcare:0.80, transport:0.85, social:0.80, leisure:0.75 },
  tier2: { food:0.68, energy:0.85, housing:0.48, healthcare:0.65, transport:0.75, social:0.65, leisure:0.55 },
  tier3: { food:0.55, energy:0.80, housing:0.35, healthcare:0.52, transport:0.65, social:0.55, leisure:0.38 },
};

const FB_REGIONS = {
  IN: {
    Delhi:            { minWage:17494, tier:'metro', costIdx:1.00, currency:'INR' },
    Maharashtra:      { minWage:16000, tier:'metro', costIdx:0.97, currency:'INR' },
    Karnataka:        { minWage:16000, tier:'metro', costIdx:0.96, currency:'INR' },
    Tamil_Nadu:       { minWage:13000, tier:'metro', costIdx:0.88, currency:'INR' },
    Telangana:        { minWage:14000, tier:'metro', costIdx:0.90, currency:'INR' },
    Gujarat:          { minWage:12000, tier:'tier1', costIdx:0.82, currency:'INR' },
    Haryana:          { minWage:12500, tier:'tier1', costIdx:0.83, currency:'INR' },
    Punjab:           { minWage:11000, tier:'tier1', costIdx:0.80, currency:'INR' },
    Kerala:           { minWage:13500, tier:'tier1', costIdx:0.85, currency:'INR' },
    Andhra_Pradesh:   { minWage:11500, tier:'tier1', costIdx:0.81, currency:'INR' },
    West_Bengal:      { minWage:10000, tier:'tier1', costIdx:0.78, currency:'INR' },
    Rajasthan:        { minWage:9500,  tier:'tier1', costIdx:0.72, currency:'INR' },
    Madhya_Pradesh:   { minWage:9000,  tier:'tier1', costIdx:0.70, currency:'INR' },
    Uttar_Pradesh:    { minWage:8500,  tier:'tier2', costIdx:0.65, currency:'INR' },
    Himachal_Pradesh: { minWage:9000,  tier:'tier2', costIdx:0.68, currency:'INR' },
    Odisha:           { minWage:8000,  tier:'tier2', costIdx:0.62, currency:'INR' },
    Chhattisgarh:     { minWage:8000,  tier:'tier2', costIdx:0.61, currency:'INR' },
    Assam:            { minWage:7500,  tier:'tier2', costIdx:0.58, currency:'INR' },
    Jharkhand:        { minWage:7500,  tier:'tier2', costIdx:0.60, currency:'INR' },
    Bihar:            { minWage:6900,  tier:'tier3', costIdx:0.52, currency:'INR' },
    // Additional states
    Uttarakhand:      { minWage:9200,  tier:'tier2', costIdx:0.70, currency:'INR' },
    Goa:              { minWage:13000, tier:'tier1', costIdx:0.88, currency:'INR' },
    Tripura:          { minWage:7500,  tier:'tier2', costIdx:0.58, currency:'INR' },
    Meghalaya:        { minWage:7000,  tier:'tier2', costIdx:0.56, currency:'INR' },
    Manipur:          { minWage:6800,  tier:'tier2', costIdx:0.54, currency:'INR' },
    Nagaland:         { minWage:6800,  tier:'tier2', costIdx:0.53, currency:'INR' },
    Mizoram:          { minWage:7200,  tier:'tier2', costIdx:0.57, currency:'INR' },
    Arunachal_Pradesh:{ minWage:7100,  tier:'tier2', costIdx:0.55, currency:'INR' },
    Sikkim:           { minWage:8000,  tier:'tier2', costIdx:0.62, currency:'INR' },
    Jammu_Kashmir:    { minWage:9000,  tier:'tier2', costIdx:0.66, currency:'INR' },
    Ladakh:           { minWage:8500,  tier:'tier3', costIdx:0.60, currency:'INR' },
    Puducherry:       { minWage:11000, tier:'tier1', costIdx:0.80, currency:'INR' },
    Chandigarh:       { minWage:14000, tier:'metro', costIdx:0.92, currency:'INR' },
    Andaman_Nicobar:  { minWage:11000, tier:'tier1', costIdx:0.82, currency:'INR' },
    // Rural sub-tiers for high-population agricultural states
    // costIdx reflects rural cost levels — approx 0.55-0.70 of metro Delhi
    // Lifestyle scores are unaffected (set by industry, not location)
    Rural_UP:         { minWage:8500,  tier:'tier3', costIdx:0.42, currency:'INR' },
    Rural_Bihar:      { minWage:6900,  tier:'tier3', costIdx:0.38, currency:'INR' },
    Rural_Rajasthan:  { minWage:9500,  tier:'tier3', costIdx:0.44, currency:'INR' },
    Rural_MP:         { minWage:9000,  tier:'tier3', costIdx:0.43, currency:'INR' },
    Rural_Odisha:     { minWage:8000,  tier:'tier3', costIdx:0.40, currency:'INR' },
    Rural_Jharkhand:  { minWage:7500,  tier:'tier3', costIdx:0.41, currency:'INR' },
    Rural_Assam:      { minWage:7500,  tier:'tier3', costIdx:0.40, currency:'INR' },
    Rural_WB:         { minWage:10000, tier:'tier3', costIdx:0.46, currency:'INR' },
    Rural_Maharashtra:{ minWage:16000, tier:'tier3', costIdx:0.50, currency:'INR' },
    Rural_Karnataka:  { minWage:16000, tier:'tier3', costIdx:0.48, currency:'INR' },
    Rural_AP:         { minWage:11500, tier:'tier3', costIdx:0.47, currency:'INR' },
    Rural_TN:         { minWage:13000, tier:'tier3', costIdx:0.49, currency:'INR' },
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

const FB_INDUSTRIES = {
  IN: {
    IT_Software:          { lifestyle:9.2, p25:45000,  p50:75000,  p75:130000, minDay:954  },
    Finance_Banking:      { lifestyle:8.8, p25:32000,  p50:60000,  p75:100000, minDay:954  },
    Legal_Consulting:     { lifestyle:8.0, p25:30000,  p50:60000,  p75:120000, minDay:954  },
    Ecommerce:            { lifestyle:8.5, p25:30000,  p50:55000,  p75:100000, minDay:954  },
    Media_Entertainment:  { lifestyle:7.0, p25:20000,  p50:40000,  p75:80000,  minDay:868  },
    Pharmaceuticals:      { lifestyle:7.5, p25:25000,  p50:45000,  p75:80000,  minDay:868  },
    Healthcare_Private:   { lifestyle:7.8, p25:22000,  p50:45000,  p75:90000,  minDay:868  },
    Government_PSU:       { lifestyle:6.5, p25:20000,  p50:35000,  p75:60000,  minDay:954  },
    Education_Private:    { lifestyle:5.8, p25:12000,  p50:22000,  p75:40000,  minDay:868  },
    Manufacturing_Heavy:  { lifestyle:5.2, p25:15000,  p50:25000,  p75:45000,  minDay:868  },
    Mining:               { lifestyle:4.5, p25:14000,  p50:24000,  p75:40000,  minDay:868  },
    Retail_Trade:         { lifestyle:4.5, p25:10000,  p50:18000,  p75:28000,  minDay:783  },
    Transport_Logistics:  { lifestyle:4.2, p25:12000,  p50:20000,  p75:35000,  minDay:783  },
    Hospitality:          { lifestyle:4.0, p25:9000,   p50:16000,  p75:28000,  minDay:783  },
    Manufacturing_Light:  { lifestyle:4.8, p25:12000,  p50:20000,  p75:35000,  minDay:783  },
    Construction:         { lifestyle:3.5, p25:10000,  p50:18000,  p75:30000,  minDay:783  },
    Textiles_Garment:     { lifestyle:3.8, p25:8000,   p50:14000,  p75:22000,  minDay:783  },
    Pottery_Handicraft:   { lifestyle:2.5, p25:6500,   p50:11000,  p75:16000,  minDay:783  },
    Plantations:          { lifestyle:2.2, p25:6000,   p50:10000,  p75:15000,  minDay:783  },
    Agriculture:          { lifestyle:2.0, p25:5500,   p50:9000,   p75:14000,  minDay:783  },
    Aquaculture_Seafood:  { lifestyle:2.1, p25:5500,   p50:9500,   p75:15000,  minDay:783  },
    Brick_Kiln:           { lifestyle:1.8, p25:5000,   p50:8000,   p75:13000,  minDay:783  },
    Domestic_Workers:     { lifestyle:1.7, p25:4500,   p50:7500,   p75:12000,  minDay:783  },
    Security_Services:    { lifestyle:3.2, p25:8000,   p50:13000,  p75:20000,  minDay:783  },
    Auto_Components:      { lifestyle:5.0, p25:13000,  p50:22000,  p75:38000,  minDay:868  },
    Gems_Jewellery:       { lifestyle:3.0, p25:7000,   p50:12000,  p75:20000,  minDay:783  },
    Salt_Farming:         { lifestyle:1.6, p25:4000,   p50:7000,   p75:11000,  minDay:783  },
    Beedi_Manufacturing:  { lifestyle:2.0, p25:5000,   p50:8500,   p75:13000,  minDay:783  },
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

function computeDWI({ country, industry, region, familySize, indData, regData, baseCosts, tierMults }) {
  const ind  = indData?.[country]?.[industry];
  const reg  = regData?.[country]?.[region];
  const base = baseCosts?.[country];
  if (!ind || !reg || !base) return null;

  const { lifestyle:ls, p25, p50, p75, minDay } = ind;
  const { minWage:regionMin, tier, costIdx } = reg;
  const effectiveMin = Math.max(regionMin, minDay * 26);
  const realWage     = p50 * costIdx;
  const tierM        = tierMults[tier] ?? tierMults.tier1;
  const familyAdj    = 0.6 + 0.25 * Math.min(familySize, 5);

  let totalRaw = 0;
  const costs = {};
  for (const [cat, baseVal] of Object.entries(base)) {
    let v = baseVal * costIdx * (tierM[cat] ?? 0.8) * lsMult(ls, cat);
    if (cat === 'food' || cat === 'social') v *= familyAdj;
    if (cat === 'housing') v *= (0.7 + 0.15 * Math.min(familySize, 3));
    costs[cat] = Math.round(v);
    totalRaw  += v;
  }

  const costWithBuffer = Math.round(totalRaw * 1.15);
  const ratio          = realWage / costWithBuffer;
  const { verdict, scale } = assignVerdict(ratio, ls);
  const informality    = realWage < effectiveMin * 0.75;
  const finalDWI       = Math.max(costWithBuffer * scale, effectiveMin);
  const gap            = Math.max(0, Math.round(finalDWI - effectiveMin));
  const surplus        = Math.max(0, Math.round(effectiveMin - finalDWI));

  // ── Spending share vector: share_k(L) = cost_k / Σ cost_k ────────────────
  // Expresses the Maslow pyramid shape as explicit proportions.
  // Each value is the % of total basket (pre-buffer) spent on that category.
  // As lifestyle score rises: food share falls, leisure share rises —
  // the pyramid grows taller AND changes shape. This is a first-class output.
  const MASLOW_TIER = {
    food:'Physiological', energy:'Physiological',
    housing:'Safety', healthcare:'Safety', transport:'Safety',
    social:'Belonging', leisure:'Esteem',
  };
  const spendingShares = {};
  const maslowTierShares = { Physiological:0, Safety:0, Belonging:0, Esteem:0 };
  for (const [cat, val] of Object.entries(costs)) {
    const share = totalRaw > 0 ? +(val / totalRaw * 100).toFixed(1) : 0;
    spendingShares[cat] = share;
    const tier = MASLOW_TIER[cat];
    if (tier) maslowTierShares[tier] = +(maslowTierShares[tier] + share).toFixed(1);
  }

  const CONF    = { dignity_crisis:informality?0.80:0.92, cost_accurate:0.90, false_negative_risk:0.82, cost_adjusted_down:ratio<0.5?0.55:0.65 };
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
    costBasket: { ...costs, totalWithBuffer:costWithBuffer },
    spendingShares,        // category % of total pre-buffer basket
    maslowTierShares,      // tier % of total (Physiological, Safety, Belonging, Esteem)
    wages: {
      effectiveMinWage: effectiveMin,
      realWageP25:      Math.round(p25 * costIdx),
      realWageP50:      Math.round(realWage),
      realWageP75:      Math.round(p75 * costIdx),
      ratio:            +ratio.toFixed(3),
      informality,
      wagesBelowLegal:  realWage < effectiveMin,
    },
    dwi: { monthly:Math.round(finalDWI), hourly:+(finalDWI/208).toFixed(2), annual:Math.round(finalDWI*12), gap, surplus, meetsMinimum:gap===0 },
    verdict: { assessment:verdict, confidence:CONF[verdict]??0.75, policy:POLICY[verdict]??'', severity:SEVERITY[verdict]??'unknown' },
  };
}

// ── Handler ───────────────────────────────────────────────────────────────────

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error:'Method not allowed' });

  const { country, industry, region, familySize = 3 } = req.body;
  if (!country || !industry || !region)
    return res.status(400).json({ error:'country, industry, and region are required' });

  let indData, regData, baseCosts, tierMults, dataSource = 'fallback';

  if (process.env.DATABASE_URL) {
    try {
      const { neon } = await import('@neondatabase/serverless');
      const sql = neon(process.env.DATABASE_URL);
      const [r, i, b, t] = await Promise.all([
        loadRegions(sql), loadIndustries(sql), loadBaseCosts(sql), loadTierMults(sql)
      ]);
      regData = r; indData = i; baseCosts = b; tierMults = t;
      dataSource = 'live_db';
    } catch (err) {
      console.error('DB error, using fallback:', err.message);
    }
  }

  if (dataSource === 'fallback') {
    indData = FB_INDUSTRIES; regData = FB_REGIONS;
    baseCosts = FB_BASE_COSTS; tierMults = FB_TIERS;
  }

  const result = computeDWI({ country, industry, region, familySize:parseInt(familySize), indData, regData, baseCosts, tierMults });
  if (!result) return res.status(400).json({ error:'Unknown combination — check country, industry, and region values' });

  result.meta = { dataSource, computedAt: new Date().toISOString() };

  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
  return res.status(200).json(result);
}

export default handler;
