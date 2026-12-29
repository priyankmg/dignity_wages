# Dignity Wage Index

> **An interactive web tool and API that estimates the monthly cost of a dignified life for any industry and location across India — grounded in Maslow's hierarchy of human needs, calibrated against official wage data, and updated biannually following Central Government VDA revision cycles.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black.svg)](https://vercel.com)

**Live site:** https://dignity-wages.vercel.app

---

## What it does

India's minimum wage system is fragmented across 36 states/UTs, hundreds of scheduled employment categories, and four skill tiers. Existing tools report the legal floor — which may not cover basic needs — or compute national averages that mask extreme variation.

Dignity Wage Index answers a different question: **given where a worker lives, what industry they work in, and how they earn their income, what does it actually cost to live with dignity — and does their wage meet that bar?**

Key outputs per query:

- **Dignified Cost of Living (DLC)** — per earner, monthly, after-tax Maslow basket (incl. 15% resilience buffer)
- **Legal minimum wage** — effective floor (max of state and central sphere)
- **Prevailing market wage** — P25 / P50 / P75
- **Priority tier** — four-level classification (Dignity Met → Dignity Crisis)
- **Verdict & confidence** — model grounding + data coverage
- **Savings advice** (calculator UI) — needs vs wants by lifestyle band; surplus routed to savings

The **homepage** explains use cases and persona stories. The **DWI Calculator** (`/wage-calculator`) runs estimates with a **state → city/rural** picker (typeahead), optional **IP geo hint**, and **device location** (with permission).

---

## Product surface

| Route | Purpose |
|---|---|
| `/` | Homepage — vision/mission, use cases, personas, methodology teaser |
| `/wage-calculator` | DWI Calculator — industry, state, city/rural, family size, employment type |
| `/why-it-matters` | Editorial |
| `/methodology` | Methodology |
| `/about` | About the project |
| `/contact` | Contact form |
| `/disclaimer` | Legal disclaimer |

**Languages:** English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada (`lib/i18n.js`, `lib/i18nExtra.js`).

**Branding:** transparent PNG header wordmark (`public/DWI-Header.png`) in the nav; optional globe asset in `public/` (hero emblem currently disabled). Regenerate from source art with `python3 scripts/export-brand-png.py`.

---

## Architecture (DWI pipeline)

```
INPUT: industry, region, family_size, employment_type
         │
         ▼
┌────────────────────────────────────────────┐
│  STEP 1 — Lifestyle classification         │
│  Industry → lifestyle score (1–10)         │
└────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────┐
│  STEP 2 — Maslow cost basket               │
│  Location basket (own rent / two cities)   │
│  ÷ workers per household by lifestyle      │
└────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────┐
│  STEP 3 — Grounding & verdict              │
│  wage_employed → P50 × location index      │
│  own_account   → ASUSE GVA / worker        │
└────────────────────────────────────────────┘
```

Location baskets: `lib/cityCosts.js`, priced by `lib/locationPricing.js` from the stored tables in `lib/data/`. Rules and refresh steps: `docs/location-costs.md`. Picker hierarchy: `lib/locations.js` (`STATES_IN`, cities, `Rural_*` regions).

---

## Project structure

```
dignity_wages/
├── pages/
│   ├── index.js                 # Homepage
│   ├── wage-calculator.js       # Calculator (8-language UI)
│   ├── about.js, contact.js, disclaimer.js, methodology.js, why-it-matters.js
│   ├── _app.js                  # LanguageProvider
│   └── api/
│       ├── dwi.js               # Core estimate (validated inputs + abuse guard)
│       ├── geo-hint.js          # GET — coarse state/city from IP
│       ├── reverse-geo.js       # POST — GPS lat/lon → state/region (India, Nominatim)
│       ├── audit.js, feedback.js, contact.js, disclaimer.js
├── components/
│   ├── SiteNav.js, SiteFooter.js, LangSelect.js
│   ├── LocationCombobox.js, DwiSummary.js, MaslowCoverage.js, SavingsAdvice.js
│   └── DisclaimerGate.js, LanguageProvider.js
├── lib/
│   ├── industries.js, locations.js, cityCosts.js, wageFloor.js
│   ├── maslowTiers.js, confidenceSummary.js, dwiInput.js, abuseGuard.js
│   ├── geo.js, i18n.js, i18nExtra.js, disclaimer.js
├── scripts/
│   ├── export-brand-png.py      # Header/logo transparency export
│   └── test-*.mjs               # Local model checks
├── model/                       # Offline Python DWI pipelines (research)
├── db/schema.sql                # Optional Neon Postgres
├── public/                      # DWI-Header.png, vision.jpg, mission.jpg, …
└── styles/globals.css
```

---

## API reference

### `POST /api/dwi`

Compute a DWI estimate. Body must use allowlisted `industry` and `region` IDs (picker catalog). `familySize` clamped 1–6. Optional header `X-DWI-Session` (calculator session UUID) helps distinguish manual use from rapid enumeration.

```json
{
  "country": "IN",
  "industry": "Plantations",
  "region": "Rural_Assam",
  "familySize": 3,
  "employment_type": "wage_employed"
}
```

`employment_type`: `wage_employed` | `own_account_household` (eligible industries only).

Returns `400` for invalid combinations, `422` when own-account ASUSE data is missing, `429` when abuse guardrails trip (per-IP volume / fast cross-product scraping).

### `GET /api/geo-hint`

Returns a suggested `state` / `region` from Vercel geo headers or IP lookup (India only). Best-effort; user must confirm in the UI.

### `POST /api/reverse-geo`

```json
{ "lat": 19.076, "lon": 72.877 }
```

Reverse-geocodes within India and maps to picker `state` + `region` IDs.

### `POST /api/feedback` · `POST /api/audit`

Feedback on results; session audit (start, query, end) with optional IP geolocation when `DATABASE_URL` is set.

---

## Running locally

**Prerequisites:** Node.js 18+

```bash
git clone https://github.com/priyankmg/dignity_wages.git
cd dignity_wages
npm install
npm run dev    # http://localhost:3000
```

The app runs **without a database** — wage, region, and ASUSE fallbacks live in `pages/api/dwi.js` and `lib/*`.

If the dev server returns **500** after a production build, remove the stale cache and restart:

```bash
rm -rf .next && npm run dev
```

If you see **`EADDRINUSE` / port 3000 already in use**, another process (often a previous `next dev`) is still running. Either stop it or use another port:

```bash
# macOS / Linux — free port 3000 (then npm run dev again)
lsof -ti:3000 | xargs kill

# or pick an explicit port
npm run dev -- -p 3005
```

Next.js may auto-pick **3001, 3002, …** — check the terminal for the actual `Local:` URL.

### Environment variables (optional)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres — live data, audit, feedback |
| `DI_ABUSE_*` | Tune `/api/dwi` rate limits (see `lib/abuseGuard.js`) |

---

## Database (Neon Postgres)

Optional. Tables include `dwi_regions`, `dwi_industries`, `dwi_base_costs`, `dwi_tier_multipliers`, `dwi_audit_log`, `dwi_feedback`, `household_enterprise_income`. See `db/schema.sql`.

---

## Deployment (Vercel)

Serverless Next.js (`vercel.json`, region `bom1`). Set `DATABASE_URL` via Vercel Neon integration if using live DB.

---

## Own-account household producers

For industries with `allows_own_account: true`, the calculator offers wage-employed vs own-account paths using ASUSE 2023-24 GVA per worker where seeded.

---

## Limitations

- Benchmark wages and thin Numbeo samples are flagged in coverage metadata.
- ASUSE covers a subset of NIC codes; other industries disable own-account.
- Abuse guardrails are in-memory per serverless instance — use Vercel firewall / shared store for fleet-wide limits.
- Location picker maps display names to existing region IDs; some states use capital proxies (e.g. Shimla for Himachal Pradesh).

---

## License

MIT — see [LICENSE](LICENSE)

---

## Citation

```
Dignity Wage Index (2026)
Maslow-grounded dignified living cost estimator for India
Minimum wages: CLC VDA Order April 2026; state Labour Dept notifications 2025–26
Household enterprise income: ASUSE 2023-24 (MoSPI / NSO)
```