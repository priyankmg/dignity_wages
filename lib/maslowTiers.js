// lib/maslowTiers.js
// SINGLE SOURCE OF TRUTH for the Maslow tier mapping.
//
// Previously duplicated in four places:
//   - pages/api/dwi.js  (own-account path)
//   - pages/api/dwi.js  (wage-employed path)
//   - pages/index.js    MASLOW_META  (was missing childcare + mobile)
//   - pages/index.js    MaslowPyramid CATS
// Do not redefine these maps elsewhere. Import from here.

// ── Tier order, bottom of the pyramid upward ─────────────────────────────────
export const TIER_ORDER = ['Physiological', 'Safety', 'Belonging', 'Esteem'];

// ── Category → Maslow tier ───────────────────────────────────────────────────
//
// NOTE — UNRESOLVED DIVERGENCE FROM FILED SPECIFICATION:
// The provisional application (§6.4.1) places mobile communication under
// Love/Belonging: "Social & Family — Mobile communication, children's
// education contribution, family activities". This implementation assigns
// mobile to Safety. The two are inconsistent.
// This mapping preserves current production behaviour. Resolve deliberately —
// tier coverage makes the choice user-visible for the first time.
export const CATEGORY_TIER = {
  food:       'Physiological',
  energy:     'Physiological',
  housing:    'Safety',
  healthcare: 'Safety',
  transport:  'Safety',
  childcare:  'Safety',      // custodial need when applicable
  mobile:     'Belonging',      // see divergence note above
  social:     'Belonging',
  leisure:    'Esteem',
};

// ── Display metadata (canonical order = pyramid order) ───────────────────────
export const CATEGORY_META = {
  food:       { label: 'Food & Water',      labelHi: 'भोजन और जल',        icon: '🌾' },
  energy:     { label: 'Energy',            labelHi: 'ऊर्जा',              icon: '⚡' },
  housing:    { label: 'Housing',           labelHi: 'आवास',               icon: '🏠' },
  healthcare: { label: 'Healthcare',        labelHi: 'स्वास्थ्य सेवा',      icon: '🏥' },
  transport:  { label: 'Transport',         labelHi: 'परिवहन',             icon: '🚌' },
  childcare:  { label: 'Childcare',         labelHi: 'शिशु देखभाल',        icon: '🧒' },
  mobile:     { label: 'Mobile/Internet',   labelHi: 'मोबाइल/इंटरनेट',     icon: '📱' },
  social:     { label: 'Social & Family',   labelHi: 'सामाजिक और परिवार',  icon: '👨‍👩‍👧' },
  leisure:    { label: 'Leisure & Culture', labelHi: 'अवकाश और संस्कृति',  icon: '🎬' },
};

export const CATEGORY_ORDER = Object.keys(CATEGORY_META);

// Tier labels are now fully in lib/i18n.js (tier_Physiological, etc.).
// This map kept for legacy callers that haven't migrated to tl().
export const TIER_LABEL_HI = {
  Physiological: 'शारीरिक',
  Safety:        'सुरक्षा',
  Belonging:     'सामाजिक',
  Esteem:        'सम्मान',
  Resilience:    'आपात बचत',
};

export const TIER_COLOR = {
  Physiological: '#1A4F7A',
  Safety:        '#0E7C69',
  Belonging:     '#C47E17',
  Esteem:        '#7B52AB',
  Resilience:    '#4A6178',
};

export const COVERAGE_COLOR = {
  met:     '#0E7C69',
  partial: '#C47E17',
  unmet:   '#B33A2A',
};

// ── Spending shares (category % and tier % of the pre-buffer basket) ─────────
export function computeSpendingShares(costs, totalRaw) {
  const spendingShares = {};
  const maslowTierShares = { Physiological: 0, Safety: 0, Belonging: 0, Esteem: 0 };
  for (const [cat, val] of Object.entries(costs)) {
    const share = totalRaw > 0 ? +((val / totalRaw) * 100).toFixed(1) : 0;
    spendingShares[cat] = share;
    const tier = CATEGORY_TIER[cat];
    if (tier) maslowTierShares[tier] = +(maslowTierShares[tier] + share).toFixed(1);
  }
  return { spendingShares, maslowTierShares };
}

// ── Tier coverage ────────────────────────────────────────────────────────────
//
// Answers: which tiers of the pyramid does the worker's actual income fund?
//
// Semantics that matter:
//  - Income is walked BOTTOM-UP. A tier is only reachable once every tier
//    below it is fully funded. This is the normative claim of the hierarchy.
//  - "met" means the need is actually satisfied. Nothing that is not a need
//    may be counted inside a tier, or "met" stops meaning anything.
//  - `deductions` (e.g. monthly debt servicing) is a PRIOR CLAIM on income,
//    taken off the top before the walk begins. It is not a tier and not a
//    basket component: dignity does not cost more because a worker borrowed.
//    Currently always 0 — the parameter exists so debt servicing can be wired
//    in without reshaping this function or the response.
//  - The 15% buffer is surfaced as a separate "Resilience" band ABOVE Esteem
//    rather than being smeared across tiers. It is precautionary savings, not
//    consumption, and keeping it separate is what allows a real savings
//    category to replace it later.
//
// Costs arrive household-level and pre-buffer; income is per worker. Tier
// costs are therefore divided by workersPerHousehold to make the two
// comparable — the same normalisation applied to costWithBuffer.
export function computeTierCoverage({
  costs,
  totalRaw,
  workersPerHousehold = 1,
  bufferRate = 0.15,
  availableIncome,
  deductions = 0,
}) {
  const norm = workersPerHousehold > 0 ? workersPerHousehold : 1;

  const bandCost = {};
  for (const t of TIER_ORDER) bandCost[t] = 0;
  for (const [cat, val] of Object.entries(costs)) {
    const tier = CATEGORY_TIER[cat];
    if (tier) bandCost[tier] += val;
  }
  for (const t of TIER_ORDER) bandCost[t] = bandCost[t] / norm;

  const bands = [...TIER_ORDER, 'Resilience'];
  bandCost.Resilience = (totalRaw * bufferRate) / norm;

  const incomeAfterDeductions = Math.max(0, (availableIncome ?? 0) - (deductions ?? 0));

  let remaining = incomeAfterDeductions;
  const tiers = [];
  let highestTierMet = null;
  let firstUnmetTier = null;

  for (const tier of bands) {
    const cost = Math.round(bandCost[tier] ?? 0);
    const covered = Math.round(Math.min(remaining, cost));
    const shortfall = Math.max(0, cost - covered);

    // A band with no cost is not applicable rather than trivially satisfied
    // (e.g. childcare absent, so Safety may still carry cost — but a zero
    // band should never read as an achievement).
    const notApplicable = cost === 0;
    const status = notApplicable
      ? 'not_applicable'
      : shortfall === 0
      ? 'met'
      : covered === 0
      ? 'unmet'
      : 'partial';

    if (status === 'met') highestTierMet = tier;
    if (!firstUnmetTier && (status === 'partial' || status === 'unmet')) firstUnmetTier = tier;

    tiers.push({
      tier,
      level: bands.indexOf(tier) + 1,
      cost,
      covered,
      shortfall,
      coveragePct: cost > 0 ? +((covered / cost) * 100).toFixed(1) : null,
      status,
    });

    remaining = Math.max(0, remaining - covered);
  }

  const totalCost = tiers.reduce((a, t) => a + t.cost, 0);

  return {
    tiers,
    highestTierMet,
    firstUnmetTier,
    // Level reached on a 1-5 scale (5 = Resilience funded). 0 = nothing funded.
    levelReached: highestTierMet ? bands.indexOf(highestTierMet) + 1 : 0,
    incomeConsidered: Math.round(availableIncome ?? 0),
    deductions: Math.round(deductions ?? 0),
    incomeAfterDeductions: Math.round(incomeAfterDeductions),
    surplus: Math.round(remaining),
    totalShortfall: Math.max(0, Math.round(totalCost - incomeAfterDeductions)),
  };
}

// Compare two coverage results. Used by the "close the gap" options to enforce
// the invariant that no recommended option may worsen quality of life.
// ── Needs vs wants, and savings ──────────────────────────────────────────────
//
// Below Middle (lifestyle < 4) the basket is treated as needs-only: people
// are making ends meet, so we do not suggest skipping leisure to "save".
// From Middle upward, Esteem (leisure) is a want that can be converted to
// savings. From Upper-Middle, social participation can be trimmed too.
// If prevailing pay exceeds the DLC, the entire surplus is recommended
// as savings — not more consumption. The 15% Resilience buffer already
// inside the DLC is the minimum savings line; surplus sits above it.

const ALWAYS_NEED = new Set([
  'food', 'energy', 'housing', 'healthcare', 'transport', 'childcare', 'mobile',
]);

export function classifyCategory(cat, lifestyleScore) {
  const ls = Number(lifestyleScore) || 0;
  if (ALWAYS_NEED.has(cat)) return 'need';
  if (cat === 'leisure') return ls >= 4 ? 'want' : 'need';
  if (cat === 'social') return ls >= 6 ? 'want' : 'need';
  return 'need';
}

export function buildSavingsAdvice({
  lifestyleScore,
  costs = {},
  dwiMonthly,
  prevailingWage,
  workersPerHousehold = 1,
}) {
  const ls = Number(lifestyleScore) || 0;
  const savingsEligible = ls >= 4;
  const band = ls >= 8 ? 'Luxury' : ls >= 6 ? 'Upper-Middle' : ls >= 4 ? 'Middle' : 'Basic';
  const earners = workersPerHousehold > 0 ? workersPerHousehold : 1;

  const items = [];
  for (const [cat, val] of Object.entries(costs)) {
    if (val == null || val <= 0) continue;
    items.push({
      cat,
      kind: classifyCategory(cat, ls),
      amount: Math.round(val / earners),
      tier: CATEGORY_TIER[cat] || null,
    });
  }

  const wantItems = items.filter((i) => i.kind === 'want');
  const needItems = items.filter((i) => i.kind === 'need');
  const wantTotal = wantItems.reduce((s, i) => s + i.amount, 0);
  const needTotal = needItems.reduce((s, i) => s + i.amount, 0);
  const wageSurplus = Math.max(0, Math.round((prevailingWage || 0) - (dwiMonthly || 0)));
  const convertToSave = savingsEligible ? wantTotal : 0;

  let mode = 'ends_meet';
  if (wageSurplus > 0 && convertToSave > 0) mode = 'both';
  else if (wageSurplus > 0) mode = 'surplus_to_savings';
  else if (convertToSave > 0) mode = 'wants_to_savings';

  return {
    savingsEligible,
    band,
    items,
    needTotal,
    wantTotal,
    wantItems,
    wageSurplus,
    convertToSave,
    recommendedSave: wageSurplus,
    mode,
  };
}

export function coverageNotWorse(current, candidate) {
  if (!current || !candidate) return false;
  if (candidate.levelReached !== current.levelReached) {
    return candidate.levelReached > current.levelReached;
  }
  const bands = [...TIER_ORDER, 'Resilience'];
  const idx = current.firstUnmetTier ? bands.indexOf(current.firstUnmetTier) : bands.length;
  const a = current.tiers[idx]?.coveragePct ?? 100;
  const b = candidate.tiers[idx]?.coveragePct ?? 100;
  return b >= a;
}
