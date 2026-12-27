// lib/industries.js
// Industries and location reference data — India
// Sources: Labour Bureau 2025-26 · ASI 2022-23 · CLC VDA Order April 2026
//
// allows_own_account: true when the industry has a significant share of
//   self-employed household producers (artisans, family workshops) per PLFS/ASUSE.
//   Only these industries show the employment-type toggle in the UI.
//
// asuse_nic_code: NIC 2008 (4-digit) code used to look up ASUSE 2023-24
//   household enterprise income data. null for wage-only industries.

import { EXTRA_RURAL_REGIONS } from "./locations.js";

export const COUNTRIES = [
  { value: "IN", label: "India", flag: "🇮🇳", currency: "INR", symbol: "₹" },
];

export const INDUSTRIES = [
  // ── Knowledge & Professional ──────────────────────────────────────────────
  { value: "IT_Software",          label: "IT / Software",               lifestyle: 9.2, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Finance_Banking",      label: "Finance & Banking",           lifestyle: 8.8, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Legal_Consulting",     label: "Legal & Consulting",          lifestyle: 8.0, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Ecommerce",            label: "E-Commerce",                  lifestyle: 8.5, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Media_Entertainment",  label: "Media & Entertainment",       lifestyle: 7.0, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Pharmaceuticals",      label: "Pharmaceuticals",             lifestyle: 7.5, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Healthcare_Private",   label: "Healthcare (Private)",        lifestyle: 7.8, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Government_PSU",       label: "Government / Public Sector",  lifestyle: 6.5, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Education_Private",    label: "Education (Private)",         lifestyle: 5.8, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  // ── Services & Mid-tier ───────────────────────────────────────────────────
  { value: "Manufacturing_Heavy",  label: "Manufacturing (Heavy)",       lifestyle: 5.2, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Mining",               label: "Mining",                      lifestyle: 4.5, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Auto_Components",      label: "Auto Components",             lifestyle: 5.0, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Retail_Trade",         label: "Retail & Trade",              lifestyle: 4.5, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Transport_Logistics",  label: "Transport & Logistics",       lifestyle: 4.2, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Hospitality",          label: "Hospitality & Food Services", lifestyle: 4.0, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Manufacturing_Light",  label: "Manufacturing (Light)",       lifestyle: 4.8, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Security_Services",    label: "Security Services",           lifestyle: 3.2, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  // ── Artisan / craft — own-account eligible ────────────────────────────────
  { value: "Gems_Jewellery",       label: "Gems & Jewellery",            lifestyle: 3.0, available: ["IN"], allows_own_account: true,  asuse_nic_code: "3211" },
  { value: "Construction",         label: "Construction",                lifestyle: 3.5, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Textiles_Garment",     label: "Textiles & Garments",         lifestyle: 3.8, available: ["IN"], allows_own_account: true,  asuse_nic_code: "1312" },
  { value: "Footwear_Leather",     label: "Footwear & Leather",          lifestyle: 3.2, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Pottery_Handicraft",   label: "Pottery & Handicraft",        lifestyle: 2.5, available: ["IN"], allows_own_account: true,  asuse_nic_code: "2393" },
  { value: "Aquaculture_Seafood",  label: "Aquaculture & Seafood",       lifestyle: 2.1, available: ["IN"], allows_own_account: true,  asuse_nic_code: "0321" },
  { value: "Plantations",          label: "Plantations (Tea/Coffee)",    lifestyle: 2.2, available: ["IN"], allows_own_account: true,  asuse_nic_code: "0130" },
  { value: "Brick_Kiln",           label: "Brick Kiln",                  lifestyle: 1.8, available: ["IN"], allows_own_account: true,  asuse_nic_code: "2394" },
  { value: "Domestic_Workers",     label: "Domestic Workers",            lifestyle: 1.7, available: ["IN"], allows_own_account: false, asuse_nic_code: null },
  { value: "Beedi_Manufacturing",  label: "Beedi Manufacturing",         lifestyle: 2.0, available: ["IN"], allows_own_account: true,  asuse_nic_code: "1200" },
  { value: "Salt_Farming",         label: "Salt Farming",                lifestyle: 1.6, available: ["IN"], allows_own_account: true,  asuse_nic_code: "0892" },
  { value: "Agriculture",          label: "Agriculture & Farming",       lifestyle: 2.0, available: ["IN"], allows_own_account: true,  asuse_nic_code: "0111" },
];

// ── India: 20 states ──────────────────────────────────────────────────────────
export const REGIONS_IN = [
  // City cost baskets — Numbeo Nov 2026 scaled from Delhi. costIdx 1.00 because
  // the basket is already city-priced (see lib/cityCosts.js).
  { value: "Mumbai",           label: "Mumbai",             tier: "city",   minWage: 13921, costIdx: 1.00 },
  { value: "Bangalore",        label: "Bengaluru",          tier: "city",   minWage: 23376, costIdx: 1.00 },
  { value: "Kolkata",          label: "Kolkata",            tier: "city",   minWage: 10383, costIdx: 1.00 },
  { value: "Chennai",          label: "Chennai",            tier: "city",   minWage: 13500, costIdx: 1.00 },
  { value: "Chandigarh",       label: "Chandigarh",         tier: "city",   minWage: 14562, costIdx: 1.00 },
  { value: "Pune",             label: "Pune",               tier: "city",   minWage: 13921, costIdx: 1.00 },
  { value: "Patna",            label: "Patna",              tier: "city",   minWage: 11336, costIdx: 1.00 },
  { value: "Hyderabad",        label: "Hyderabad",          tier: "city",   minWage: 16000, costIdx: 1.00 },
  { value: "Kanpur",           label: "Kanpur",             tier: "city",   minWage: 11314, costIdx: 1.00 },
  { value: "Jaipur",           label: "Jaipur",             tier: "city",   minWage: 12350, costIdx: 1.00 },
  { value: "Lucknow",          label: "Lucknow",            tier: "city",   minWage: 11314, costIdx: 1.00 },
  { value: "Ahmedabad",        label: "Ahmedabad",          tier: "city",   minWage: 13076, costIdx: 1.00 },
  { value: "Bhopal",           label: "Bhopal",             tier: "city",   minWage: 12425, costIdx: 1.00 },
  { value: "Bhubaneswar",      label: "Bhubaneswar",        tier: "city",   minWage: 12272, costIdx: 1.00 },
  { value: "Guwahati",         label: "Guwahati",           tier: "city",   minWage: 10354, costIdx: 1.00 },
  { value: "Thiruvananthapuram",label: "Thiruvananthapuram", tier: "city",   minWage: 14500, costIdx: 1.00 },
  { value: "Dehradun",         label: "Dehradun",           tier: "city",   minWage: 13057, costIdx: 1.00 },
  { value: "Raipur",           label: "Raipur",             tier: "city",   minWage: 11176, costIdx: 1.00 },
  { value: "Ranchi",           label: "Ranchi",             tier: "city",   minWage: 13050, costIdx: 1.00 },
  { value: "Srinagar",         label: "Srinagar",           tier: "city",   minWage:  8086, costIdx: 1.00 },
  { value: "Nagpur",           label: "Nagpur",             tier: "city",   minWage: 13921, costIdx: 1.00 },
  { value: "Kochi",            label: "Kochi",              tier: "city",   minWage: 14500, costIdx: 1.00 },
  { value: "Gurgaon",          label: "Gurugram",           tier: "city",   minWage: 14000, costIdx: 1.00 },
  { value: "Delhi",            label: "Delhi (NCT)",        tier: "metro",  minWage: 17494, costIdx: 1.00 },
  { value: "Maharashtra",      label: "Maharashtra",        tier: "metro",  minWage: 16000, costIdx: 0.97 },
  { value: "Karnataka",        label: "Karnataka",          tier: "metro",  minWage: 16000, costIdx: 0.96 },
  { value: "Tamil_Nadu",       label: "Tamil Nadu",         tier: "metro",  minWage: 13000, costIdx: 0.88 },
  { value: "Telangana",        label: "Telangana",          tier: "metro",  minWage: 14000, costIdx: 0.90 },
  { value: "Gujarat",          label: "Gujarat",            tier: "tier1",  minWage: 12000, costIdx: 0.82 },
  { value: "Haryana",          label: "Haryana",            tier: "tier1",  minWage: 12500, costIdx: 0.83 },
  { value: "Punjab",           label: "Punjab",             tier: "tier1",  minWage: 11000, costIdx: 0.80 },
  { value: "Kerala",           label: "Kerala",             tier: "tier1",  minWage: 13500, costIdx: 0.85 },
  { value: "Andhra_Pradesh",   label: "Andhra Pradesh",     tier: "tier1",  minWage: 11500, costIdx: 0.81 },
  { value: "West_Bengal",      label: "West Bengal",        tier: "tier1",  minWage: 10000, costIdx: 0.78 },
  { value: "Rajasthan",        label: "Rajasthan",          tier: "tier1",  minWage:  9500, costIdx: 0.72 },
  { value: "Madhya_Pradesh",   label: "Madhya Pradesh",     tier: "tier1",  minWage:  9000, costIdx: 0.70 },
  { value: "Uttar_Pradesh",    label: "Uttar Pradesh",      tier: "tier2",  minWage:  8500, costIdx: 0.65 },
  { value: "Himachal_Pradesh", label: "Himachal Pradesh",   tier: "tier2",  minWage:  9000, costIdx: 0.68 },
  { value: "Odisha",           label: "Odisha",             tier: "tier2",  minWage:  8000, costIdx: 0.62 },
  { value: "Chhattisgarh",     label: "Chhattisgarh",       tier: "tier2",  minWage:  8000, costIdx: 0.61 },
  { value: "Assam",            label: "Assam",              tier: "tier2",  minWage:  7500, costIdx: 0.58 },
  { value: "Jharkhand",        label: "Jharkhand",          tier: "tier2",  minWage:  7500, costIdx: 0.60 },
  { value: "Bihar",            label: "Bihar",              tier: "tier3",  minWage:  6900, costIdx: 0.52 },
  { value: "Uttarakhand",      label: "Uttarakhand",        tier: "tier2",  minWage:  9200, costIdx: 0.70 },
  { value: "Goa",              label: "Goa",                tier: "tier1",  minWage: 13000, costIdx: 0.88 },
  { value: "Tripura",          label: "Tripura",            tier: "tier2",  minWage:  7500, costIdx: 0.58 },
  { value: "Meghalaya",        label: "Meghalaya",          tier: "tier2",  minWage:  7000, costIdx: 0.56 },
  { value: "Manipur",          label: "Manipur",            tier: "tier2",  minWage:  6800, costIdx: 0.54 },
  { value: "Nagaland",         label: "Nagaland",           tier: "tier2",  minWage:  6800, costIdx: 0.53 },
  { value: "Mizoram",          label: "Mizoram",            tier: "tier2",  minWage:  7200, costIdx: 0.57 },
  { value: "Arunachal_Pradesh",label: "Arunachal Pradesh",  tier: "tier2",  minWage:  7100, costIdx: 0.55 },
  { value: "Sikkim",           label: "Sikkim",             tier: "tier2",  minWage:  8000, costIdx: 0.62 },
  { value: "Jammu_Kashmir",    label: "Jammu & Kashmir",    tier: "tier2",  minWage:  9000, costIdx: 0.66 },
  { value: "Ladakh",           label: "Ladakh",             tier: "tier3",  minWage:  8500, costIdx: 0.60 },
  { value: "Puducherry",       label: "Puducherry",         tier: "tier1",  minWage: 11000, costIdx: 0.80 },
  { value: "Andaman_Nicobar",  label: "Andaman & Nicobar",  tier: "tier1",  minWage: 11000, costIdx: 0.82 },
  // Rural sub-tiers — lower costIdx reflects village-level cost of living
  { value: "Rural_UP",         label: "Rural Uttar Pradesh",tier: "tier3",  minWage:  8500, costIdx: 0.42 },
  { value: "Rural_Bihar",      label: "Rural Bihar",        tier: "tier3",  minWage:  6900, costIdx: 0.38 },
  { value: "Rural_Rajasthan",  label: "Rural Rajasthan",    tier: "tier3",  minWage:  9500, costIdx: 0.44 },
  { value: "Rural_MP",         label: "Rural Madhya Pradesh",tier:"tier3",  minWage:  9000, costIdx: 0.43 },
  { value: "Rural_Odisha",     label: "Rural Odisha",       tier: "tier3",  minWage:  8000, costIdx: 0.40 },
  { value: "Rural_Jharkhand",  label: "Rural Jharkhand",    tier: "tier3",  minWage:  7500, costIdx: 0.41 },
  { value: "Rural_Assam",      label: "Rural Assam",        tier: "tier3",  minWage:  7500, costIdx: 0.40 },
  { value: "Rural_WB",         label: "Rural West Bengal",  tier: "tier3",  minWage: 10000, costIdx: 0.46 },
  { value: "Rural_Maharashtra",label: "Rural Maharashtra",  tier: "tier3",  minWage: 16000, costIdx: 0.50 },
  { value: "Rural_Karnataka",  label: "Rural Karnataka",    tier: "tier3",  minWage: 16000, costIdx: 0.48 },
  { value: "Rural_AP",         label: "Rural Andhra Pradesh",tier:"tier3",  minWage: 11500, costIdx: 0.47 },
  { value: "Rural_TN",         label: "Rural Tamil Nadu",   tier: "tier3",  minWage: 13000, costIdx: 0.49 },
  { value: "Rural_Gujarat",    label: "Rural Gujarat (Kutch)", tier: "tier3", minWage: 12000, costIdx: 0.38 },
];

for (const r of EXTRA_RURAL_REGIONS) {
  REGIONS_IN.push({
    value: r.value, label: r.label, tier: "tier3",
    minWage: r.minWage, costIdx: r.costIdx,
  });
}

export const REGIONS_BY_COUNTRY = { IN: REGIONS_IN };
