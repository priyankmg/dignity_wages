// lib/industries.js
// Industries and location reference data — India, Bangladesh, Vietnam
// Sources:
//   India:      Labour Bureau 2024 · ASI 2022-23 · State Notifications 2024
//   Bangladesh: Minimum Wage Board 2023 (BDT 12,500 RMG) · FLA Wage Trends 2024 · Labour Force Survey 2024
//   Vietnam:    Decree 74/2024/ND-CP (July 2024) · Decree 293/2025/ND-CP (Jan 2026)

export const COUNTRIES = [
  { value: "IN", label: "India",      flag: "🇮🇳", currency: "INR", symbol: "₹" },
  { value: "BD", label: "Bangladesh", flag: "🇧🇩", currency: "BDT", symbol: "৳" },
  { value: "VN", label: "Vietnam",    flag: "🇻🇳", currency: "VND", symbol: "₫" },
];

export const INDUSTRIES = [
  { value: "IT_Software",          label: "IT / Software",               lifestyle: 9.2, available: ["IN","BD","VN"] },
  { value: "Finance_Banking",      label: "Finance & Banking",           lifestyle: 8.8, available: ["IN","BD","VN"] },
  { value: "Legal_Consulting",     label: "Legal & Consulting",          lifestyle: 8.0, available: ["IN","BD","VN"] },
  { value: "Ecommerce",            label: "E-Commerce",                  lifestyle: 8.5, available: ["IN","BD","VN"] },
  { value: "Media_Entertainment",  label: "Media & Entertainment",       lifestyle: 7.0, available: ["IN","BD","VN"] },
  { value: "Pharmaceuticals",      label: "Pharmaceuticals",             lifestyle: 7.5, available: ["IN","BD","VN"] },
  { value: "Healthcare_Private",   label: "Healthcare (Private)",        lifestyle: 7.8, available: ["IN","BD","VN"] },
  { value: "Government_PSU",       label: "Government / Public Sector",  lifestyle: 6.5, available: ["IN","BD","VN"] },
  { value: "Education_Private",    label: "Education (Private)",         lifestyle: 5.8, available: ["IN","BD","VN"] },
  { value: "Manufacturing_Heavy",  label: "Manufacturing (Heavy)",       lifestyle: 5.2, available: ["IN","BD","VN"] },
  { value: "Electronics_Assembly", label: "Electronics Assembly",        lifestyle: 4.8, available: ["VN","BD"] },
  { value: "Mining",               label: "Mining",                      lifestyle: 4.5, available: ["IN","VN"] },
  { value: "Retail_Trade",         label: "Retail & Trade",              lifestyle: 4.5, available: ["IN","BD","VN"] },
  { value: "Transport_Logistics",  label: "Transport & Logistics",       lifestyle: 4.2, available: ["IN","BD","VN"] },
  { value: "Hospitality",          label: "Hospitality & Food Services", lifestyle: 4.0, available: ["IN","BD","VN"] },
  { value: "Manufacturing_Light",  label: "Manufacturing (Light)",       lifestyle: 4.8, available: ["IN","BD","VN"] },
  { value: "Construction",         label: "Construction",                lifestyle: 3.5, available: ["IN","BD","VN"] },
  { value: "Textiles_Garment",     label: "Textiles & Garments (RMG)",   lifestyle: 3.8, available: ["IN","BD","VN"] },
  { value: "Footwear_Leather",     label: "Footwear & Leather",          lifestyle: 3.2, available: ["BD","VN"] },
  { value: "Pottery_Handicraft",   label: "Pottery & Handicraft",        lifestyle: 2.5, available: ["IN","BD"] },
  { value: "Plantations",          label: "Plantations (Tea/Coffee)",    lifestyle: 2.2, available: ["IN","BD","VN"] },
  { value: "Agriculture",          label: "Agriculture & Farming",       lifestyle: 2.0, available: ["IN","BD","VN"] },
  { value: "Aquaculture_Seafood",   label: "Aquaculture & Seafood",       lifestyle: 2.1, available: ["IN","BD","VN"] },
  { value: "Domestic_Workers",      label: "Domestic Workers",            lifestyle: 1.7, available: ["IN","BD","VN"] },
  { value: "Brick_Kiln",            label: "Brick Kiln",                  lifestyle: 1.8, available: ["IN","BD"] },
  { value: "Salt_Farming",          label: "Salt Farming",                lifestyle: 1.6, available: ["IN"] },
  { value: "Beedi_Manufacturing",   label: "Beedi Manufacturing",         lifestyle: 2.0, available: ["IN"] },
  { value: "Gems_Jewellery",        label: "Gems & Jewellery",            lifestyle: 3.0, available: ["IN"] },
  { value: "Security_Services",     label: "Security Services",           lifestyle: 3.2, available: ["IN","BD","VN"] },
  { value: "Auto_Components",       label: "Auto Components",             lifestyle: 5.0, available: ["IN","VN"] },
  { value: "Fisheries",            label: "Fisheries",                   lifestyle: 2.3, available: ["BD","VN"] },
];

// ── India: 20 states ──────────────────────────────────────────────────────────
export const REGIONS_IN = [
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
  { value: "Chandigarh",       label: "Chandigarh",         tier: "metro",  minWage: 14000, costIdx: 0.92 },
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

// ── Bangladesh: 8 divisions ───────────────────────────────────────────────────
// RMG minimum wage BDT 12,500 (Dec 2023) + 9% increment Dec 2024 = ~13,625
// Leather/footwear: BDT 7,100. Agriculture: informal ~7,000-9,000.
// GLWC living wage Dhaka 2022: BDT 23,254/mo
export const REGIONS_BD = [
  { value: "Dhaka",      label: "Dhaka Division",      tier: "metro",  minWage: 13625, costIdx: 1.00 },
  { value: "Chittagong", label: "Chittagong Division", tier: "tier1",  minWage: 13625, costIdx: 0.88 },
  { value: "Sylhet",     label: "Sylhet Division",     tier: "tier1",  minWage: 12000, costIdx: 0.80 },
  { value: "Rajshahi",   label: "Rajshahi Division",   tier: "tier2",  minWage: 11000, costIdx: 0.72 },
  { value: "Khulna",     label: "Khulna Division",     tier: "tier2",  minWage: 11000, costIdx: 0.70 },
  { value: "Barisal",    label: "Barisal Division",    tier: "tier2",  minWage: 10000, costIdx: 0.65 },
  { value: "Rangpur",    label: "Rangpur Division",    tier: "tier3",  minWage:  9500, costIdx: 0.58 },
  { value: "Mymensingh", label: "Mymensingh Division", tier: "tier3",  minWage:  9500, costIdx: 0.56 },
];

// ── Vietnam: 17 provinces across 4 wage zones ─────────────────────────────────
// Decree 293/2025 (Jan 2026): Zone I ~5,310,000 VND, Zone II ~4,730,000,
// Zone III ~4,140,000, Zone IV ~3,700,000 (approx after 7.2% rise)
export const REGIONS_VN = [
  { value: "Ho_Chi_Minh",  label: "Ho Chi Minh City",           tier: "metro",  minWage: 5310000, costIdx: 1.00 },
  { value: "Hanoi",        label: "Hanoi",                       tier: "metro",  minWage: 5310000, costIdx: 0.97 },
  { value: "Hai_Phong",    label: "Hai Phong",                   tier: "metro",  minWage: 5310000, costIdx: 0.93 },
  { value: "Binh_Duong",   label: "Binh Duong",                  tier: "metro",  minWage: 5310000, costIdx: 0.91 },
  { value: "Dong_Nai",     label: "Dong Nai",                    tier: "metro",  minWage: 5310000, costIdx: 0.90 },
  { value: "Da_Nang",      label: "Da Nang",                     tier: "tier1",  minWage: 4730000, costIdx: 0.85 },
  { value: "Can_Tho",      label: "Can Tho",                     tier: "tier1",  minWage: 4730000, costIdx: 0.80 },
  { value: "Nha_Trang",    label: "Nha Trang (Khanh Hoa)",      tier: "tier1",  minWage: 4730000, costIdx: 0.78 },
  { value: "Hue",          label: "Hue (Thua Thien Hue)",        tier: "tier1",  minWage: 4730000, costIdx: 0.76 },
  { value: "Bac_Ninh",     label: "Bac Ninh",                    tier: "tier2",  minWage: 4140000, costIdx: 0.70 },
  { value: "Hai_Duong",    label: "Hai Duong",                   tier: "tier2",  minWage: 4140000, costIdx: 0.68 },
  { value: "Long_An",      label: "Long An",                     tier: "tier2",  minWage: 4140000, costIdx: 0.67 },
  { value: "Vung_Tau",     label: "Vung Tau (Ba Ria)",           tier: "tier2",  minWage: 4140000, costIdx: 0.72 },
  { value: "Thai_Nguyen",  label: "Thai Nguyen",                 tier: "tier3",  minWage: 3700000, costIdx: 0.60 },
  { value: "Nghe_An",      label: "Nghe An",                     tier: "tier3",  minWage: 3700000, costIdx: 0.58 },
  { value: "Thanh_Hoa",    label: "Thanh Hoa",                   tier: "tier3",  minWage: 3700000, costIdx: 0.56 },
  { value: "Dak_Lak",      label: "Dak Lak (Central Highlands)", tier: "tier3",  minWage: 3700000, costIdx: 0.55 },
];

export const REGIONS_BY_COUNTRY = { IN: REGIONS_IN, BD: REGIONS_BD, VN: REGIONS_VN };
