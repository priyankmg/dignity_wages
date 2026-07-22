# Dignity Index — India

> **An interactive web tool and API that estimates the monthly cost of a dignified life for any industry and state across India — grounded in Maslow's hierarchy of human needs, calibrated against official wage data, and updated biannually following Central Government VDA revision cycles.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black.svg)](https://vercel.com)
[![Patent Pending](https://img.shields.io/badge/Patent-Pending-blue.svg)]()

**Live site:** https://dignity-wages.vercel.app

---

## What it does

India's minimum wage system is fragmented across 36 states/UTs, 400+ scheduled employment categories, and four skill tiers. Existing tools report the legal floor — which may not cover basic needs — or compute national averages that mask extreme variation.

Dignity Index answers a different question: **given where a worker lives, what industry they work in, and how they earn their income, what does it actually cost to live with dignity — and does their wage meet that bar?**

Key outputs per query:
- **Dignified Cost of Living** (per earner, monthly, after-tax) — the Maslow basket
- **Legal Minimum Wage** — effective floor (max of state and central sphere)
- **Prevailing market wage** — P25 / P50 / P75 signal
- **Priority Tier** — 4-level classification (Tier 1: Dignity Met → Tier 4: Dignity Crisis)
- **Verdict & confidence** — model grounding assessment with data coverage score

---

## Architecture

```
INPUT: industry, state, family_size, employment_type
         │
         ▼
┌────────────────────────────────────────────┐
│  STEP 1 — Lifestyle Classification         │
│  Industry → Lifestyle Score (1–10)         │
│  Determines which Maslow tier basket       │
│  to compute (Basic / Middle /              │
│  Upper-Middle / Luxury)                    │
└────────────────────────────────────────────┘
         │  lifestyle_score
         ▼
┌────────────────────────────────────────────┐
│  STEP 2 — Maslow Cost Basket               │
│  State × Lifestyle → 9 cost components    │
│  food, energy, housing, healthcare,        │
│  transport, mobile, childcare*, social,    │
│  leisure (*lifestyle-gated)                │
│  Household basket ÷ earners/household      │
└────────────────────────────────────────────┘
         │  cost_with_buffer (per earner)
         ▼
┌────────────────────────────────────────────┐
│  STEP 3 — Grounding & Verdict              │
│  Compare basket against:                   │
│    wage_employed  → P50 wage × cost_idx    │
│    own_account    → ASUSE GVA/worker       │
│  Produces: DWI, dignity gap, verdict,      │
│  confidence, priority tier (1–4)           │
└────────────────────────────────────────────┘
         │
         ▼
OUTPUT: DWI (hourly / monthly / annual)
        + dignity gap or surplus
        + verdict + priority tier
        + ASUSE context (if own-account)
```

---

## Priority Tier System

| Tier | Condition | Operative Floor | Meaning |
|---|---|---|---|
| **1 — Dignity Met** | Prevailing wage ≥ DWI basket | Maslow basket | Workers earn at or above the dignity standard |
| **2 — Law Protecting** | Legal min ≥ Maslow basket | Legal minimum | Law mandates more than bare needs; enforcement is the issue |
| **3 — Basket Minimum** | Prevailing < basket | Maslow basket | Market wages fall below what basic dignity requires |
| **4 — Dignity Crisis** | Prevailing < basket AND < legal min | Both unmet | Enforcement failure + wage inadequacy coexist |

---

## Employment Type: Own-Account Household Producers

Per PLFS/ASUSE, 86.5% of India's ~7.7 crore unincorporated enterprises are run by working owners with unpaid family helpers. These workers earn **mixed income** — not a wage — so the standard P50 wage proxy misrepresents their reality.

For industries flagged `allows_own_account: true`, a second employment type is available:

| Parameter | `wage_employed` | `own_account_household` |
|---|---|---|
| Income signal | P50 market wage × location index | ASUSE GVA per enterprise worker |
| Basket normalization | ÷ workersPerHousehold (1.0–1.5) | ÷ avg_workers_per_enterprise (ASUSE) |
| Informality flag | Fires when wage < 75% of legal min | Not applicable (null) |
| Data source | Labour Bureau / ASI / salary surveys | ASUSE 2023-24 (MoSPI) |

**Industries with own-account support:**
Pottery & Handicraft, Textiles & Garments (handloom), Agriculture, Plantations, Aquaculture & Seafood, Beedi Manufacturing, Salt Farming, Gems & Jewellery, Brick Kiln.

---

## Data Sources

### Minimum wages (updated April 2026)

| Source | Used for |
|---|---|
| CLC Central Sphere VDA Order April 2026 | Central sphere daily minimum by skill tier |
| State Labour Dept notifications 2025–26 | State-level monthly minimum (unskilled, Zone A) |
| National Floor Level Minimum Wage | ₹178/day floor (revised April 2025) |

**Current central sphere rates (Area A, April 2026):**
- Unskilled: ₹821/day · Semi-skilled: ₹918/day · Skilled: ₹1,008/day · Highly-skilled: ₹1,094/day

**Key state minimum wages (unskilled, Zone A, latest notification):**
- Karnataka: ₹23,376/mo (May 2026) — highest in India
- Delhi: ₹19,846/mo (Oct 2025)
- Telangana: ₹16,000/mo (Jun 2026)
- Bihar: ₹11,336/mo (Apr 2026)

### Household enterprise income (ASUSE 2023-24)

| Source | Used for |
|---|---|
| ASUSE 2023-24 (MoSPI / NSO) | GVA per worker + avg workers/enterprise for own-account path |

ASUSE = Annual Survey of Unincorporated Sector Enterprises. Seeded for 9 NIC codes with national averages + key state-level data (26 rows). Stored in `household_enterprise_income` DB table.

### Industry wage benchmarks

- Annual Survey of Industries (ASI) 2022-23
- Labour Bureau Wage Rate Index (WRI)
- Aggregated salary surveys (AmbitionBox / Glassdoor public data)

---

## Project Structure

```
dignity-wages/
├── README.md
├── package.json
├── next.config.js
├── vercel.json
│
├── pages/
│   ├── index.js              # Main calculator UI (React, bilingual EN/हिं)
│   ├── methodology.js        # Methodology article page (/methodology)
│   ├── why-it-matters.js     # Editorial article (/why-it-matters)
│   ├── _app.js
│   └── api/
│       ├── dwi.js            # Core DWI computation API (/api/dwi)
│       ├── feedback.js       # User feedback endpoint (/api/feedback)
│       └── audit.js          # Session audit trail (/api/audit)
│
├── components/
│   └── SiteNav.js            # Shared nav bar + burger drawer (all pages)
│
├── lib/
│   └── industries.js         # Industry list, NIC codes, own-account flags,
│                             #   state regions with latest min wages
│
├── model/
│   ├── dwi_pipeline_v1.py    # Original 3-stage Random Forest pipeline
│   ├── dwi_pipeline_v2.py    # v2: corrected dignity crisis detection
│   ├── training_data_v2.csv  # Calibrated synthetic training dataset
│   └── inference_results_v2.json
│
├── db/
│   └── schema.sql            # Neon Postgres schema + seed data
│                             #   (run once in Neon SQL editor)
│
└── styles/
    └── globals.css
```

---

## API Reference

### `POST /api/dwi`

Compute a DWI estimate.

**Request body:**
```json
{
  "country":         "IN",
  "industry":        "Pottery_Handicraft",
  "region":          "Uttar_Pradesh",
  "familySize":      3,
  "employment_type": "wage_employed"
}
```

`employment_type` values: `"wage_employed"` (default) | `"own_account_household"` (only for eligible industries).

**Response (wage_employed):**
```json
{
  "lifestyle":   { "score": 2.5, "tier": "Basic" },
  "costBasket":  { "food": 2200, "housing": 2800, ..., "totalWithBuffer": 9500 },
  "wages":       { "effectiveMinWage": 21346, "realWageP50": 7150, "ratio": 0.752, "informality": true },
  "dwi":         { "monthly": 21346, "hourly": 102.6, "gap": 0, "meetsMinimum": true },
  "verdict":     { "assessment": "dignity_crisis", "confidence": 0.65, "severity": "critical" },
  "dataCoverage":{ "level": "high" }
}
```

**Response additions for `own_account_household`:**
```json
{
  "employmentType": "own_account_household",
  "incomeBasis":    "mixed_income_per_enterprise_worker",
  "asuseContext": {
    "dataSource":           "ASUSE 2023-24",
    "avgEnterpriseWorkers": 1.8,
    "coverageTier":         "asuse_state_match",
    "nicCode":              "2393"
  },
  "wages": { "informality": null, "informality_note": "not_applicable_self_employed" }
}
```

Returns `422` with `error: "own_account_unavailable"` if no ASUSE data exists for the industry.

---

### `POST /api/feedback`

Store user feedback on a DWI result.

```json
{
  "session_id":  "uuid",
  "thumbs":      "up",
  "comment":     "Numbers look right for our district",
  "industry":    "Agriculture",
  "region":      "Rajasthan",
  "family_size": 4,
  "dwi_monthly": 19500
}
```

---

### `POST /api/audit`

Internal session audit (called automatically by the UI). Logs session start/end and query events with IP geolocation.

---

## Running Locally

### Prerequisites
- Node.js 18+

### Setup
```bash
git clone https://github.com/priyankmg/dignity_wages.git
cd dignity_wages
npm install
npm run dev           # http://localhost:3000
```

The app runs fully without a database — all wage data, cost baskets, and ASUSE figures are embedded as hardcoded fallback constants in `pages/api/dwi.js`. The database is optional and used only for live updates without redeployment.

### Environment variables (optional — for live database)
Create `.env.local`:
```
DATABASE_URL=postgresql://...  # Neon connection string
```

When `DATABASE_URL` is absent, the app uses the hardcoded fallback data silently.

---

## Database Setup (Neon Postgres)

The application uses **Neon Postgres** via Vercel's marketplace integration. The database is optional for local development but required if you want:
- Live minimum wage updates without redeployment
- User session audit logs
- User feedback storage
- ASUSE household enterprise data loaded from DB

See the **Neon Setup Guide** section below for step-by-step instructions.

### Tables

| Table | Purpose |
|---|---|
| `dwi_regions` | State-level min wages + cost index (versioned by `effective_date`) |
| `dwi_industries` | Industry wage benchmarks + min_day_wage |
| `dwi_base_costs` | Delhi metro baseline cost basket |
| `dwi_tier_multipliers` | City tier cost multipliers |
| `dwi_change_log` | Data change audit trail |
| `dwi_audit_log` | User session events (IP, geolocation, query params) |
| `dwi_feedback` | Thumbs up/down + text feedback per result |
| `household_enterprise_income` | ASUSE 2023-24 GVA/worker for own-account path |

---

## Deployment (Vercel)

```bash
# Deploy
vercel --prod

# Required env vars in Vercel dashboard:
# DATABASE_URL   ← auto-injected by Vercel Neon integration
```

The app is a pure Next.js serverless deployment — no separate Python backend required. All computation happens in `pages/api/dwi.js`.

---

## Bilingual Support

The UI is fully bilingual (English / हिंदी). Language toggle is in the burger menu and persists per page. All result labels, tier descriptions, Maslow category names, verdict text, and legal disclaimers are translated.

---

## Limitations & Known Issues

- **Synthetic training data**: Wage P25/P50/P75 benchmarks are calibrated from public surveys, not scraped actuals. Real-world accuracy improves when live salary data (AmbitionBox, Glassdoor India) is integrated.
- **ASUSE coverage**: Only 9 NIC codes have ASUSE data seeded. The own-account toggle is disabled for all other industries.
- **State-level aggregation**: Within-state variation (Mumbai vs Nashik, both Maharashtra) is approximated by city tier multipliers, not granular district data.
- **VDA is semi-static**: Central sphere VDA is updated biannually. The DB schema supports live updates via `effective_date`; the fallback constants require a redeployment.
- **Bangladesh / Vietnam own-account**: Out of scope for this release. Architecture supports it — just needs ASUSE-equivalent data.

---

## License

MIT — see [LICENSE](LICENSE)

---

## Citation

```
Dignity Index — India (2026)
Maslow-grounded dignified living cost estimator
Minimum wages: CLC VDA Order April 2026; state Labour Dept notifications 2025–26
Household enterprise income: ASUSE 2023-24 (MoSPI / NSO)
```
