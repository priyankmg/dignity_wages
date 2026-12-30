# Dignity Wage Index

> **An interactive web tool and API that estimates the monthly cost of a dignified life for any industry and location across India — grounded in Maslow's hierarchy of human needs, priced from real rent listings and nearby-city costs, and compared with typical pay and the legal minimum wage.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black.svg)](https://vercel.com)

**Live site:** https://www.dignitywageindex.com

---

## What it does

India's minimum wage system is fragmented across 36 states/UTs, hundreds of scheduled employment categories, and four skill tiers. Existing tools report the legal floor — which may not cover basic needs — or compute national averages that mask extreme variation.

Dignity Wage Index answers a different question: **given where a worker lives, what industry they work in, and how they earn their income, what does it actually cost to live with dignity — and does their wage meet that bar?**

Key outputs per query:

- **Dignified Living Cost (DLC)** — per earner, monthly, take-home Maslow basket (incl. 15% resilience buffer)
- **Legal minimum wage** — the state's general unskilled rate for its highest zone (by district in Uttar Pradesh), or a verified industry rate where that is higher
- **Prevailing market wage** — P25 / P50 / P75
- **Priority tier** — four-level classification (Dignity Met → Dignity Crisis)
- **Verdict & confidence** — model grounding + data coverage
- **Location note** — which places the housing and other costs came from, with distances
- **Savings advice** (calculator UI) — needs vs wants by lifestyle band; surplus routed to savings

The **homepage** explains use cases and persona stories. The **DWI Calculator** (`/wage-calculator`) runs estimates with a **state → city/town/rural** picker (typeahead over 3,632 stored towns), optional **IP geo hint**, and **device location** (with permission).

---

## What changed in v2.2 (December 2026)

- **Housing uses real rents.** We looked up 1 BHK and 1 RK listings in 554 places: 97 cities and 457 towns.
- **Two nearest cities, not one.** The other six costs now come from a town's two nearest cities with price data. The old distance discount is gone, because it priced towns too low.
- **Costs ignore state borders, wages don't.** Costs come from the closest cities, even in another state. Wages and legal minimums always follow the worker's own state.
- **3,632 towns are priced in advance.** Other places are found online and priced with the same formulas.
- **Every result says where its costs came from**, for example "Housing in Udupi blends 5 local listings with rents in Mangalore and Mysore".
- **Feedback asks for local rent.** Visitors who disagree can say what a one-room home rents for.
- **The Methodology page is rewritten** in all eight languages, with a Maslow table and a "Known limits" section.

Costs for villages (the `Rural_*` presets) did not change in v2.2.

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

### How a place gets its costs

| Place | Housing | Food, energy, healthcare, transport, social, leisure |
|---|---|---|
| City or town with 8+ rent listings | Its own median rent | Own prices for the 32 cities with Numbeo data, otherwise the two nearest of them |
| Town with 1–7 listings | Own rent blended with the two nearest cities' rents | Two nearest cities |
| Town with no listings | Estimated from the two nearest cities' rents | Two nearest cities |
| Village (`Rural_*` preset) | State capital's cost reduced by distance | Same |

This is a summary. Metro areas, small towns and the islands have extra rules, all listed in [docs/location-costs.md](docs/location-costs.md).

The family's total is then divided by the number of earners: 1 for lifestyle scores below 4, 1.2 for 4 to 5.9, and 1.5 for 6 and above. Self-employed households are divided by the average number of workers in that kind of household business.

Code: `lib/cityCosts.js` picks the basket and `lib/locationPricing.js` holds the formulas. Picker hierarchy: `lib/locations.js` (`STATES_IN`, cities, `Rural_*` regions).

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
│       ├── towns.js             # GET — town type-ahead
│       ├── resolve-city.js      # POST — typed place → region ID
│       ├── geo-hint.js          # GET — coarse state/city from IP
│       ├── reverse-geo.js       # POST — GPS lat/lon → state/region (India, Nominatim)
│       ├── audit.js, feedback.js, contact.js, disclaimer.js
├── components/
│   ├── SiteNav.js, SiteFooter.js, EditorialLayout.js, LangSelect.js, CategoryIcon.js
│   ├── LocationCombobox.js, DwiSummary.js, MaslowCoverage.js, SavingsAdvice.js
│   └── DisclaimerGate.js, LanguageProvider.js
├── lib/
│   ├── cityCosts.js, locationPricing.js, townTable.js   # Location costs
│   ├── resolveCity.js, geocode.js, dynamicRegions.js    # Finding typed places
│   ├── cityCoords.js, hubCities.js
│   ├── data/                    # Generated cost tables. Do not edit
│   ├── industries.js, locations.js, wageFloor.js, feedbackSurvey.js
│   ├── maslowTiers.js, confidenceSummary.js, dwiInput.js, abuseGuard.js
│   ├── geo.js, i18n.js, i18nExtra.js, disclaimer.js
├── data/
│   ├── rents.csv                # Rents looked up, one row per place. Edit this one
│   └── towns.csv                # Town names, states, coordinates (GeoNames)
├── docs/location-costs.md       # Pricing rules and refresh steps
├── scripts/
│   ├── build-location-costs.mjs # Rebuilds lib/data/ from data/
│   ├── export-brand-png.py      # Header/logo transparency export
│   └── test-*.mjs               # Local model checks
├── model/                       # Offline Python DWI pipelines (research)
├── db/                          # Optional Neon Postgres: schema.sql and later changes
├── public/                      # DWI-Header.png, vision.jpg, mission.jpg, …
└── styles/globals.css
```

---

## API reference

### `POST /api/dwi`

Compute a DWI estimate. `industry` must be an ID from the picker. `region` can be a picker ID, a stored town ID from `/api/towns`, or an ID returned by `/api/resolve-city`. `familySize` clamped 1–6. Optional header `X-DWI-Session` (calculator session UUID) helps distinguish manual use from rapid enumeration.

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

### `GET /api/towns?state=Karnataka&q=ud`

Suggests stored towns in that state whose name matches `q`.

### `POST /api/resolve-city`

```json
{ "state": "Karnataka", "query": "Sringeri" }
```

Turns a typed place into a region ID. It checks the picker and the stored towns first, then OpenStreetMap Nominatim. An ID for a place found online is temporary (up to 48 hours, held in server memory).

### `GET /api/geo-hint`

Returns a suggested `state` / `region` from Vercel geo headers or IP lookup (India only). Best-effort; user must confirm in the UI.

### `POST /api/reverse-geo`

```json
{ "lat": 19.076, "lon": 72.877 }
```

Reverse-geocodes within India and maps to picker `state` + `region` IDs.

### `POST /api/feedback` · `POST /api/audit`

Feedback on results, including an optional local rent; session audit (start, query, end) with coarse location. IP addresses are not stored. Both need `DATABASE_URL`.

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

### Tests

```bash
for t in scripts/test-*.mjs; do node "$t" || exit 1; done
npm run build
```

### Updating rents

About every six months, or when feedback shows a rent is wrong:

1. Edit `data/rents.csv`.
2. Run `npm run build:costs`, and read the list of towns that moved more than 30%.
3. Run the tests, then commit.

### Environment variables (optional)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres — wages, legal minimums, audit, feedback, contact messages |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Email for the contact form |
| `DI_ABUSE_*` | Tune `/api/dwi` rate limits (see `lib/abuseGuard.js`) |

---

## Database (Neon Postgres)

Optional. Tables include `dwi_regions`, `dwi_industries`, `dwi_base_costs`, `dwi_tier_multipliers`, `dwi_audit_log`, `dwi_feedback`, `dwi_contact_messages`, `dwi_disclaimer_ack`, `household_enterprise_income`. See `db/schema.sql`.

Rents and town costs are **not** in the database. They are in `data/` and ship with the code.

For a database created before v2.2, run `db/add_feedback_rent.sql` once. Until then, feedback saves without the reported rent.

---

## Deployment (Vercel)

Serverless Next.js (`vercel.json`, region `bom1`). Set `DATABASE_URL` via Vercel Neon integration if using live DB.

---

## Own-account household producers

For industries with `allows_own_account: true`, the calculator offers wage-employed vs own-account paths using ASUSE 2023-24 GVA per worker where seeded.

---

## Accuracy

These checks were run in December 2026. The scripts are not in this repo.

| Check | Before v2.2 | v2.2 |
|---|---|---|
| Hide each of 32 cities and predict its living costs: average miss | 28% | 15% |
| Gap to Anker's family living cost, 8 places | 17.8% | 10.0% |

Rent for a single place is less certain. With the real rents of 89 places hidden, estimates missed by about 34% on average.

---

## Limitations

- Village presets use one figure per state, so they can't tell a village near a city from a remote one.
- Rents are asking prices from listings. Cheaper rooms let by word of mouth can be missing.
- The number of earners is assumed from the industry's lifestyle score, not measured for each family.
- Legal minimums are for the state's highest zone, so smaller towns can have a lower rate. Uttar Pradesh is the exception: it uses each district's own rate (`lib/upMinWage.js`), and villages use the lowest one.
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
Rents: public 1 BHK and 1 RK listings, December 2026
Other costs: Numbeo, November–December 2026
Minimum wages: latest state Labour Dept notifications on file, mostly 2025–26
Town names and coordinates: GeoNames (CC BY 4.0)
Household enterprise income: ASUSE 2023-24 (MoSPI / NSO)
```