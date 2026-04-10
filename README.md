# Dignity Wage Index (DWI) — India

> **A three-stage Random Forest pipeline that estimates the minimum hourly, monthly, and annual wage a worker needs to live a dignified life — grounded in location costs, industry lifestyle norms, and real prevailing wages.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://python.org)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black.svg)](https://vercel.com)

---

## What problem does this solve?

India's minimum wage system is fragmented across 20+ states, 100+ scheduled employment categories, and four skill tiers. The national floor is ₹178/day — but a pottery worker in Bihar and a software engineer in Bangalore face entirely different cost realities. Existing tools either report the legal minimum (which may not cover basic needs) or compute a national average (which masks extreme variation).

The Dignity Wage Index answers a different question: **given where a worker lives and what industry they work in, what does it actually cost to live with dignity — and does their wage meet that bar?**

---

## Architecture Overview

The system chains three Random Forest models. Each model's output feeds into the next.

```
INPUT: (industry, location, family_size)
        │
        ▼
┌─────────────────────────────────────────┐
│  MODEL A — Lifestyle Classifier          │
│  Industry → Lifestyle Score (1–10)       │
│  Features: industry_enc, isic_enc,       │
│            p50_wage_proxy,               │
│            effective_min_wage            │
└─────────────────────────────────────────┘
        │  lifestyle_score
        ▼
┌─────────────────────────────────────────┐
│  MODEL B — Cost Basket Estimator         │
│  Location + Lifestyle → Maslow Costs     │
│  Features: state_enc, tier_enc,          │
│            cost_index, lifestyle_score,  │
│            lifestyle × cost_index        │
│  Outputs: 7 cost components + total      │
└─────────────────────────────────────────┘
        │  cost_with_buffer
        ▼
┌─────────────────────────────────────────┐
│  MODEL C — Grounding & Verdict Engine    │
│  (Cost + Wage Signals) → Final DWI      │
│  Features: cost_with_buffer,             │
│            real_wage_signal,             │
│            effective_min_wage,           │
│            ratio_real_to_cost,           │
│            lifestyle_score,              │
│            informality_flag,             │
│            crisis_signal                 │
│  Outputs: DWI (₹/month) + verdict       │
└─────────────────────────────────────────┘
        │
        ▼
OUTPUT: DWI hourly / monthly / annual
        + dignity gap or surplus
        + verdict + policy implication
```

---

## Model A — Industry Lifestyle Classifier

### Purpose
Assigns a **lifestyle score (1.0–10.0)** to a worker based on their industry. This score represents the typical spending power and living standard of a median worker in that sector — not what they *earn*, but what standard of living the industry structurally supports.

### Why this matters
A software engineer in Bangalore and a pottery worker in Bihar might both live in the same city, but their food basket, housing expectations, leisure spend, and transport patterns differ dramatically. The lifestyle score is the bridge that tells Model B how to amplify or dial down each cost category.

### Features

| Feature | Source | Rationale |
|---|---|---|
| `industry_enc` | Label-encoded industry name | Primary industry identity signal |
| `isic_enc` | ISIC Rev. 4 code | Groups structurally similar industries |
| `p50_wage_proxy` | Market P50 salary × location cost index | Captures actual market wage signal |
| `effective_min_wage` | max(state_min, central_min) | Legal floor; strongly correlated with industry formality |

### Training data
- 8,000 synthetic records calibrated from public sources:
  - India Labour Bureau Central Sphere Minimum Wages (2024)
  - Average salary by sector (multiple aggregated sources, 2024)
  - ISIC Rev. 4 industry taxonomy
- 20 industries × 20 states × 20 samples per combination

### Key result
**Test MAE: 0.24** on a 1–10 scale. The dominant feature (70% importance) is `effective_min_wage` — industries with higher minimum wage floors are structurally higher-lifestyle. This is expected: formality, unionisation, and wage enforcement co-vary with lifestyle quality.

### Sample lifestyle scores

| Industry | Score | Tier |
|---|---|---|
| IT / Software | 9.2 | Luxury |
| Finance & Banking | 8.8 | Luxury |
| Healthcare (Private) | 7.8 | Upper-middle |
| Manufacturing (Heavy) | 5.2 | Middle |
| Construction | 3.5 | Basic |
| Textiles / Garments | 3.8 | Basic |
| Pottery / Handicraft | 2.5 | Basic |
| Agriculture | 2.0 | Basic |

---

## Model B — Maslow Cost Basket Estimator

### Purpose
Given a state, city tier, and the lifestyle score from Model A, produce a **monthly cost estimate (INR) for each of the seven Maslow-aligned spending categories**, plus the total with a 15% savings buffer.

### Maslow alignment

| Maslow Tier | Cost Category | What it covers |
|---|---|---|
| Physiological | Food & Water | Dal, rice, vegetables, fruit, protein, cooking fuel |
| Physiological | Energy | LPG cylinder, residential electricity |
| Safety | Housing | Market-rate rent for family-appropriate unit |
| Safety | Healthcare | OPD visits, basic medications, partial insurance |
| Safety | Transport | Monthly transit pass or vehicle operating cost |
| Love/Belonging | Social & Family | Mobile plan, children's school contribution, family activities |
| Esteem | Leisure | Dining out 2×/month, personal care, entertainment |

### Features

| Feature | Rationale |
|---|---|
| `state_enc` | State-level cost baseline (Delhi metro vs Bihar tier-3) |
| `tier_enc` | City tier: metro / tier1 / tier2 / tier3 |
| `cost_index` | Scalar cost multiplier relative to Delhi baseline (0.35–1.00) |
| `lifestyle_score` | Amplifies high-esteem categories for high-lifestyle workers |
| `lifestyle × cost_index` | Key interaction: "luxury worker in cheap city" vs "basic worker in expensive city" |

### The lifestyle amplification function

Each cost category is amplified (or dialled down) by a category-specific function of the lifestyle score. The design principle: **physiological needs scale modestly** (everyone needs to eat), **safety needs scale moderately**, **esteem needs scale sharply**.

```
food:       0.70 + 0.55 × norm   → range 0.70× – 1.25×
energy:     0.80 + 0.30 × norm   → range 0.80× – 1.10×
housing:    0.60 + 0.90 × norm   → range 0.60× – 1.50×
healthcare: 0.65 + 0.70 × norm   → range 0.65× – 1.35×
transport:  0.60 + 0.80 × norm   → range 0.60× – 1.40×
social:     0.50 + 1.00 × norm   → range 0.50× – 1.50×
leisure:    0.30 + 1.80 × norm   → range 0.30× – 2.10×

where norm = (lifestyle_score − 1) / 9
```

### Cost index baseline (Delhi metro = 1.00)

| City tier | Housing | Food | Healthcare | Leisure |
|---|---|---|---|---|
| Metro (Delhi, Mumbai, Bangalore) | 1.00 | 1.00 | 1.00 | 1.00 |
| Tier 1 (Gujarat, Punjab, WB) | 0.65 | 0.82 | 0.80 | 0.75 |
| Tier 2 (UP, Odisha, Jharkhand) | 0.48 | 0.68 | 0.65 | 0.55 |
| Tier 3 (Bihar) | 0.35 | 0.55 | 0.52 | 0.38 |

### Family size adjustment
The model is trained on a family of 3 (1 earner, 2 dependents) as baseline. For other family sizes:
- **Food and Social**: scaled by `0.6 + 0.25 × min(family_size, 5)`
- **Housing**: scaled by `0.7 + 0.15 × min(family_size, 3)`
- Other categories: unchanged

### Training MAE

| Category | MAE (₹/month) |
|---|---|
| Food | 222 |
| Energy | 79 |
| Housing | 462 |
| Healthcare | 147 |
| Transport | 132 |
| Social | 81 |
| Leisure | 118 |
| **Total with buffer** | **671** |

---

## Model C — Grounding & Verdict Engine

### Purpose
Model C is the most philosophically important component. It takes the cost basket from Model B, compares it against the real prevailing wage signal and the legal minimum wage, and makes two determinations:

1. **How much is the final DWI?** (regression)
2. **What does the gap between real wages and cost basket mean?** (classification)

### The core insight: low real wages ≠ inflated cost basket

The key design decision that separates this from a naive formula: **low real wages in an informal sector are a crisis signal, not a calibration error**.

Previous approach (v1 — incorrect):
```
if real_wage < 0.85 × cost → dial back cost (treat as overestimation)
```

This wrongly flagged agriculture workers in UP as a modelling artifact.

Corrected approach (v2):
```
if real_wage < 0.85 × cost:
    if lifestyle_score < 4.0 → DIGNITY_CRISIS (preserve cost, flag enforcement failure)
    if lifestyle_score ≥ 6.0 → COST_ADJUSTED_DOWN (anomalous, low confidence)
    else                     → COST_ACCURATE (mid-tier wage pressure, preserve)
```

### Verdict taxonomy

| Verdict | Condition | DWI action | Confidence | Policy implication |
|---|---|---|---|---|
| `dignity_crisis` | Real wages << cost AND low-lifestyle industry | Preserve cost at 100% | 0.80–0.92 | ⚠ Critical: enforcement and wage reform needed |
| `cost_accurate` | Real wages within 0.85–1.5× cost | Use cost as-is | 0.90 | ✓ Model well-grounded |
| `false_negative_risk` | Real wages >> cost AND high-lifestyle | Nudge cost up 10% | 0.82 | ↑ Basket too conservative for this worker profile |
| `cost_adjusted_down` | Real wages << cost AND high-lifestyle | Dial cost back 10% | 0.55–0.65 | ? Anomalous pairing — verify data |

### Informality flag
Fires independently when `real_wage < 0.75 × effective_min_wage`. This is a harder enforcement signal: it means the legal minimum exists but workers are paid below it. Reported separately from the DWI gap because it's a compliance issue, not a wage-setting issue.

### Features

| Feature | Importance | Rationale |
|---|---|---|
| `cost_with_buffer` | 0.934 | Primary DWI signal — the cost basket drives the answer |
| `effective_min_wage` | 0.038 | Legal floor — DWI cannot go below this |
| `real_wage_signal` | 0.016 | Market grounding |
| `lifestyle_score` | < 0.01 | Used by classifier for crisis vs anomaly discrimination |
| `informality_flag` | < 0.01 | Binary enforcement signal |
| `crisis_signal` | < 0.01 | Interaction: `(1 − ratio) × (1 − lifestyle/10)` |

### Final DWI formula
```
final_dwi = MAX(model_c_regression_output, effective_min_wage)
hourly_dwi = final_dwi / (26 working_days × 8 hours)
annual_dwi = final_dwi × 12
```

---

## Data Sources

| Source | Used for | Coverage | Cost |
|---|---|---|---|
| India Labour Bureau — Central Sphere Minimum Wages 2024 | Minimum wage floor by skill tier | Central sphere + states | Free |
| State Government wage notifications 2024 | State minimum wages | 20 major states | Free |
| Labour Bureau Wage Rate Index (WRI) | Industry wage benchmarks | 37 industries | Free |
| Annual Survey of Industries (ASI) 2022-23 | State-wise wage and salary data | All states | Free (data.gov.in) |
| Multiple aggregated salary surveys 2024 | P25/P50/P75 by sector | India-wide | Public sources |

**On synthetic data:** The training dataset is synthetic but calibrated to match the statistical distributions, ranges, and relationships observed in the above public sources. All cost baselines, wage percentiles, state minimum wages, and city tier multipliers are derived from real data. When real scraped data (AmbitionBox, Glassdoor India, Naukri salary reports) is integrated, the models should be retrained — the pipeline structure does not change.

---

## Running Locally

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend (model training + API)
```bash
pip install scikit-learn pandas numpy flask
python dwi_pipeline_v2.py        # trains models and runs inference examples
python api/server.py             # starts Flask API on :5000
```

### Frontend
```bash
npm install
npm run dev                      # Next.js dev server on :3000
```

### Environment variables
Create `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:5000
# For production on Vercel, set to your deployed API URL
```

---

## Project Structure

```
dwi-india/
├── README.md
├── dwi_pipeline_v2.py          # Full ML pipeline (train + inference)
├── training_data_v2.csv        # Calibrated training dataset (8,000 records)
├── inference_results_v2.json   # Sample inference outputs
├── api/
│   └── server.py               # Flask REST API wrapping the pipeline
├── pages/
│   ├── index.js                # Main UI — location + industry input
│   └── api/
│       └── dwi.js              # Next.js API route (proxy to Python backend)
├── components/
│   ├── QueryForm.jsx            # Location + industry input form
│   ├── ResultCard.jsx           # DWI output display
│   └── CostBreakdown.jsx        # Maslow basket visualisation
├── lib/
│   └── industries.js            # Industry list + ISIC codes
└── styles/
    └── globals.css
```

---

## Deployment (Vercel)

The UI deploys directly to Vercel as a Next.js app. The Python ML backend needs a separate host (Railway, Render, or AWS Lambda with a scikit-learn layer).

```bash
# Deploy frontend
vercel --prod

# Set environment variable in Vercel dashboard:
# NEXT_PUBLIC_API_URL = https://your-python-api.railway.app
```

For a fully serverless approach, the pipeline can be ported to a Vercel serverless function using `sklearn` via a Docker-based function — see `api/` directory.

---

## Extending to Other Countries

The three-model structure is country-agnostic. To extend:
1. Replace `STATES` dict with target country's administrative divisions + cost data
2. Replace `INDUSTRIES` wage benchmarks with local sources (ILO ILOSTAT, national surveys)
3. Retrain — the model architecture and verdict logic remain unchanged
4. Set `DIGNITY_CRISIS_LIFESTYLE_THRESHOLD` to match local informal sector boundary

---

## Limitations & Known Issues

- **Synthetic training data**: Models are calibrated, not trained on scraped actuals. Real-world MAE will be higher until real salary data is integrated.
- **Informality undercount**: Real wages in informal sectors are self-reported and likely underestimated. The informality flag is conservative.
- **State-level aggregation**: Within-state variation (e.g. Mumbai vs Nashik, both Maharashtra) is approximated by city tier multipliers, not granular pincode data.
- **Single earner assumption**: Model trained on one earning adult. Dual-income households reduce the per-person DWI burden — not yet modelled.
- **VDA not live**: Variable Dearness Allowance is revised bi-annually by the Labour Bureau. The model uses static 2024 values. Production deployment should auto-refresh these.

---

## License

MIT — see [LICENSE](LICENSE)

---

## Citation

If using DWI data or methodology in research:
```
Dignity Wage Index — India (2026)
Three-stage Random Forest pipeline for living wage estimation
Calibrated from: India Labour Bureau, ASI 2022-23, State Minimum Wage Notifications 2024
```
