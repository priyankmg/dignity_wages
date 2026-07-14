"""
Dignity Wage Index — India  v2
Three-stage Random Forest Pipeline

KEY FIX in v2:
  The original Model C used ratio (real_wage / cost_basket) < 0.85 to trigger
  'cost_adjusted_down', treating low real wages as evidence our cost estimate
  was too high. This is WRONG for informal/exploited sectors.

  The corrected logic distinguishes two very different low-ratio situations:

  Case A — MARKET FAILURE / DIGNITY CRISIS:
    real_wage << cost_basket  AND  lifestyle_score is LOW (< 4)
    → Workers genuinely cannot afford basic needs. The cost basket is correct.
      Real wages are the PROBLEM, not the model. Verdict: 'dignity_crisis'.
      DWI = cost_basket (do NOT dial back). Confidence HIGH.

  Case B — POTENTIAL COST OVERESTIMATION:
    real_wage << cost_basket  AND  lifestyle_score is HIGH (>= 6)
    → Something is off. A high-lifestyle industry should command market wages
      near or above the cost basket. If it doesn't, our basket may be inflated
      OR there's a mismatch in the location × industry pairing.
      Verdict: 'cost_adjusted_down'. DWI dialled slightly back. Confidence LOW.

  Additional verdict: 'false_negative_risk'
    real_wage >> cost_basket (ratio > 1.5, lifestyle HIGH)
    → Our cost basket is likely too conservative for this worker profile.
      DWI nudged upward.

  Verdicts summary:
    dignity_crisis      → real wages far below cost; LOW lifestyle sector; PRESERVE cost
    cost_accurate       → real wages within 0.85–1.5× cost; model well-grounded
    false_negative_risk → real wages far above cost; HIGH lifestyle; nudge cost up
    cost_adjusted_down  → real wages far below cost; HIGH lifestyle; possible overestimate

Data sources (updated to 2025–2026):
  - India Labour Bureau / Chief Labour Commissioner: Central Sphere VDA Order April 2026
    (Area A, Construction/General: unskilled ₹821/day, semi-skilled ₹918/day,
     skilled ₹1,008/day, highly-skilled ₹1,094/day)
    Source: https://clc.gov.in/clc/min-wages (VDA Order April 2026, 02/04/2026)
  - State minimum wage floors 2025–2026 (Karnataka ₹23,376/mo highest as of May 2026;
    Bihar ₹11,336/mo; Delhi ₹19,846/mo)
    Sources: India Briefing/Simpliance; state Labour Dept notifications;
             hrsoftwaredelhi.com; Omnivoo state wage tracker (Apr 2026)
  - Average salary by sector (unchanged from 2024 calibration)
  - National Floor Level Minimum Wage: ₹178/day (~₹4,628/month at 26 working days)
    (revised from ₹176/day in April 2025; no further revision as of July 2026)
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import mean_absolute_error, classification_report
import json, warnings
warnings.filterwarnings('ignore')

np.random.seed(42)

# ─────────────────────────────────────────────────────────────────────────────
# GROUND TRUTH DATA (unchanged)
# ─────────────────────────────────────────────────────────────────────────────

INDUSTRIES = {
    # (lifestyle_score, p25_monthly_INR, p50_monthly_INR, p75_monthly_INR, min_wage_daily_INR, isic)
    # Central sphere min_wage_daily_INR: Area A rates, VDA Order April 2026
    #   Unskilled=821, Semi-skilled=918, Skilled=1008, Highly-skilled=1094
    #   Agriculture unskilled Area A ~530 (estimated from CPI-IW adjustment of Oct-2025 rate ₹514)
    "IT_Software":          (9.2, 45000,  75000,  130000, 1008, "J"),
    "Finance_Banking":      (8.8, 32000,  60000,  100000, 1008, "K"),
    "Pharmaceuticals":      (7.5, 25000,  45000,   80000,  918, "C"),
    "Healthcare_Private":   (7.8, 22000,  45000,   90000,  918, "Q"),
    "Ecommerce":            (8.5, 30000,  55000,  100000, 1008, "G"),
    "Manufacturing_Heavy":  (5.2, 15000,  25000,   45000,  918, "C"),
    "Manufacturing_Light":  (4.8, 12000,  20000,   35000,  821, "C"),
    "Textiles_Garment":     (3.8,  8000,  14000,   22000,  821, "C"),
    "Pottery_Handicraft":   (2.5,  6500,  11000,   16000,  821, "C"),
    "Construction":         (3.5, 10000,  18000,   30000,  821, "F"),
    "Agriculture":          (2.0,  5500,   9000,   14000,  530, "A"),
    "Plantations":          (2.2,  6000,  10000,   15000,  530, "A"),
    "Retail_Trade":         (4.5, 10000,  18000,   28000,  821, "G"),
    "Education_Private":    (5.8, 12000,  22000,   40000,  918, "P"),
    "Hospitality":          (4.0,  9000,  16000,   28000,  821, "I"),
    "Transport_Logistics":  (4.2, 12000,  20000,   35000,  821, "H"),
    "Mining":               (4.5, 14000,  24000,   40000,  918, "B"),
    "Media_Entertainment":  (7.0, 20000,  40000,   80000,  918, "J"),
    "Legal_Consulting":     (8.0, 30000,  60000,  120000, 1008, "M"),
    "Government_PSU":       (6.5, 20000,  35000,   60000, 1008, "O"),
}

# State-level data: (min_wage_monthly_INR, city_tier, cost_index)
# Sources: State Labour Department notifications 2025–2026; compiled via India Briefing /
#   Simpliance, Omnivoo state wage tracker (Apr 2026), hrsoftwaredelhi.com (Oct 2025).
# Rates shown are unskilled Zone A / metro rates (the applicable legal floor).
# Karnataka (May 2026) now holds the highest unskilled minimum in India at ₹23,376/mo.
STATES = {
    "Delhi":            (19846, "metro",  1.00),  # Oct 2025; hrsoftwaredelhi.com
    "Maharashtra":      (13921, "metro",  0.97),  # Jan 2026, Zone I; India Briefing
    "Karnataka":        (23376, "metro",  0.96),  # May 2026, Zone I; India Briefing
    "Tamil_Nadu":       (13500, "metro",  0.88),  # Apr 2026; Omnivoo
    "Telangana":        (16000, "metro",  0.90),  # Jun 2026, Zone I; India Briefing
    "Gujarat":          (13076, "tier1",  0.82),  # Apr 2026; Omnivoo
    "Haryana":          (14000, "tier1",  0.83),  # Apr 2026; Omnivoo
    "West_Bengal":      (10383, "tier1",  0.78),  # Jan 2026, Zone A; India Briefing
    "Rajasthan":        (12350, "tier1",  0.72),  # Apr 2026; Omnivoo
    "Madhya_Pradesh":   (12425, "tier1",  0.70),  # Apr 2026; India Briefing
    "Uttar_Pradesh":    (11314, "tier2",  0.65),  # Apr 2026; India Briefing
    "Punjab":           (11726, "tier1",  0.80),  # Sep 2025; India Briefing
    "Kerala":           (14500, "tier1",  0.85),  # Apr 2026; Omnivoo
    "Andhra_Pradesh":   (13650, "tier1",  0.81),  # Apr 2026; Omnivoo
    "Odisha":           (12272, "tier2",  0.62),  # Apr 2026; India Briefing
    "Jharkhand":        (13050, "tier2",  0.60),  # Oct 2025; India Briefing
    "Chhattisgarh":     (11176, "tier2",  0.61),  # Oct 2025, Zone A; India Briefing
    "Bihar":            (11336, "tier3",  0.52),  # Apr 2026; India Briefing
    "Assam":            (10354, "tier2",  0.58),  # Jun 2025; India Briefing
    "Himachal_Pradesh": (12750, "tier2",  0.68),  # Apr 2025; India Briefing
}

CITY_TIER_MULTIPLIERS = {
    "metro":  {"food": 1.00, "housing": 1.00, "energy": 0.95, "healthcare": 1.00, "transport": 1.00, "leisure": 1.00},
    "tier1":  {"food": 0.82, "housing": 0.65, "energy": 0.90, "healthcare": 0.80, "transport": 0.85, "leisure": 0.75},
    "tier2":  {"food": 0.68, "housing": 0.48, "energy": 0.85, "healthcare": 0.65, "transport": 0.75, "leisure": 0.55},
    "tier3":  {"food": 0.55, "housing": 0.35, "energy": 0.80, "healthcare": 0.52, "transport": 0.65, "leisure": 0.38},
}

BASE_COSTS_DELHI = {
    "food":       5500,
    "energy":     1800,
    "housing":   12000,
    "healthcare": 3500,
    "transport":  3000,
    "social":     2000,
    "leisure":    2500,
}

# ── Lifestyle score thresholds for verdict logic ──────────────────────────────
# Below this → sector is structurally low-wage / informal / subsistence
DIGNITY_CRISIS_LIFESTYLE_THRESHOLD = 4.0
# Above this → sector is well-paying; low real wages are anomalous
HIGH_LIFESTYLE_THRESHOLD = 6.0

def lifestyle_multiplier(score, category):
    normalized = (score - 1) / 9
    factors = {
        "food":       0.70 + 0.55 * normalized,
        "energy":     0.80 + 0.30 * normalized,
        "housing":    0.60 + 0.90 * normalized,
        "healthcare": 0.65 + 0.70 * normalized,
        "transport":  0.60 + 0.80 * normalized,
        "social":     0.50 + 1.00 * normalized,
        "leisure":    0.30 + 1.80 * normalized,
    }
    return factors[category]


# ─────────────────────────────────────────────────────────────────────────────
# VERDICT LOGIC (v2 — corrected)
# ─────────────────────────────────────────────────────────────────────────────

def assign_verdict(ratio, lifestyle_score, real_wage, cost_with_buffer, effective_min_wage):
    """
    Determines the grounding verdict for a (industry × location) observation.

    Parameters
    ----------
    ratio              : real_wage / cost_with_buffer
    lifestyle_score    : Model A output (1–10)
    real_wage          : Market wage signal (INR/month)
    cost_with_buffer   : Model B cost basket + 15% (INR/month)
    effective_min_wage : max(state_min, central_min) (INR/month)

    Returns
    -------
    verdict   : str
    dwi_scale : float  — multiplier applied to cost_with_buffer for final DWI
    """

    low_lifestyle  = lifestyle_score < DIGNITY_CRISIS_LIFESTYLE_THRESHOLD
    high_lifestyle = lifestyle_score >= HIGH_LIFESTYLE_THRESHOLD

    if ratio < 0.85:
        if low_lifestyle:
            # ── DIGNITY CRISIS ────────────────────────────────────────────────
            # Real wages are below the cost basket AND this is a structurally
            # low-wage / informal sector (agriculture, pottery, construction etc).
            # The cost basket is NOT overestimated — workers simply cannot afford
            # what they need. This is the signal we must PRESERVE and surface.
            # DWI = full cost basket. Do NOT dial down.
            return "dignity_crisis", 1.00

        elif high_lifestyle:
            # ── COST ADJUSTED DOWN ────────────────────────────────────────────
            # High-lifestyle industry but real wages far below cost estimate.
            # This is anomalous — either our basket is inflated for this pairing,
            # or the worker is in an unusually low-cost sub-region.
            # Dial back modestly and flag low confidence.
            return "cost_adjusted_down", 0.90

        else:
            # ── MID-LIFESTYLE, LOW RATIO ──────────────────────────────────────
            # Middle-tier industries (e.g. retail, hospitality, light mfg) where
            # real wages are below cost. Likely a combination of cost pressure
            # and moderate informality. Preserve cost but note the gap.
            return "cost_accurate", 1.00

    elif ratio > 1.5:
        if high_lifestyle:
            # ── FALSE NEGATIVE RISK ───────────────────────────────────────────
            # Market wages far exceed cost basket in a well-paying sector.
            # Our basket is likely too conservative — workers expect higher
            # lifestyle expenditures not fully captured in our model.
            return "false_negative_risk", 1.10
        else:
            # Mid/low lifestyle, high real wages: min wage enforcement works well
            # or sector has strong union protection. Cost basket is fine.
            return "cost_accurate", 1.00

    else:
        # ratio 0.85–1.5: healthy grounding zone
        return "cost_accurate", 1.00


# ─────────────────────────────────────────────────────────────────────────────
# SYNTHETIC DATASET GENERATION (v2)
# ─────────────────────────────────────────────────────────────────────────────

def generate_dataset(n_per_combo=20):
    records = []

    for ind_name, (ls_score, p25, p50, p75, min_day, isic) in INDUSTRIES.items():
        for state_name, (state_min_mo, city_tier, cost_idx) in STATES.items():
            tier_mults = CITY_TIER_MULTIPLIERS[city_tier]

            for _ in range(n_per_combo):
                ls = np.clip(ls_score + np.random.normal(0, 0.3), 1, 10)

                costs = {}
                for cat, base_val in BASE_COSTS_DELHI.items():
                    costs[cat] = (base_val
                                  * cost_idx
                                  * tier_mults.get(cat, 0.8)
                                  * lifestyle_multiplier(ls, cat)
                                  * np.random.lognormal(0, 0.08))

                total_cost       = sum(costs.values())
                cost_with_buffer = total_cost * 1.15

                # Real wage: sampled from industry P25-P75, adjusted for location cost
                real_wage_sample = (np.random.triangular(p25, p50, p75)
                                    * cost_idx
                                    * np.random.lognormal(0, 0.12))

                state_min_monthly   = state_min_mo
                central_min_monthly = min_day * 26
                effective_min_wage  = max(state_min_monthly, central_min_monthly)

                ratio = real_wage_sample / cost_with_buffer if cost_with_buffer > 0 else 1.0

                verdict, dwi_scale = assign_verdict(
                    ratio, ls, real_wage_sample, cost_with_buffer, effective_min_wage
                )

                final_dwi = max(cost_with_buffer * dwi_scale, effective_min_wage)
                gap       = max(0, final_dwi - effective_min_wage)

                # ── Informality flag ──────────────────────────────────────────
                # True when real wages are materially below even the legal minimum.
                # Signals enforcement failure / informal employment.
                informality_flag = int(real_wage_sample < effective_min_wage * 0.75)

                records.append({
                    "industry":            ind_name,
                    "isic_code":           isic,
                    "state":               state_name,
                    "city_tier":           city_tier,
                    "cost_index":          cost_idx,
                    "lifestyle_score":     round(ls, 2),
                    "cost_food":           round(costs["food"]),
                    "cost_energy":         round(costs["energy"]),
                    "cost_housing":        round(costs["housing"]),
                    "cost_healthcare":     round(costs["healthcare"]),
                    "cost_transport":      round(costs["transport"]),
                    "cost_social":         round(costs["social"]),
                    "cost_leisure":        round(costs["leisure"]),
                    "total_monthly_cost":  round(total_cost),
                    "cost_with_buffer":    round(cost_with_buffer),
                    "real_wage_signal":    round(real_wage_sample),
                    "state_min_wage_monthly":   state_min_monthly,
                    "central_min_wage_monthly": central_min_monthly,
                    "effective_min_wage":       effective_min_wage,
                    "ratio_real_to_cost":  round(ratio, 3),
                    "informality_flag":    informality_flag,
                    # ── Targets ──────────────────────────────────────────────
                    "final_dwi_monthly":   round(final_dwi),
                    "dignity_gap_monthly": round(gap),
                    "min_wage_meets_dwi":  int(effective_min_wage >= final_dwi),
                    "model_c_verdict":     verdict,
                    "final_dwi_hourly":    round(final_dwi / (26 * 8), 2),
                })

    return pd.DataFrame(records)


# ─────────────────────────────────────────────────────────────────────────────
# MODEL A  (unchanged)
# ─────────────────────────────────────────────────────────────────────────────

def train_model_a(df):
    print("\n" + "="*60)
    print("MODEL A: Industry → Lifestyle Score")
    print("="*60)

    le = LabelEncoder(); le_isic = LabelEncoder()
    X = pd.DataFrame({
        "industry_enc":      le.fit_transform(df["industry"]),
        "isic_enc":          le_isic.fit_transform(df["isic_code"]),
        "p50_wage_proxy":    df["real_wage_signal"],
        "effective_min_wage":df["effective_min_wage"],
    })
    y = df["lifestyle_score"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    from sklearn.ensemble import RandomForestRegressor
    model = RandomForestRegressor(n_estimators=200, max_depth=8, min_samples_leaf=5,
                                  random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)
    mae = mean_absolute_error(y_test, model.predict(X_test))
    cv  = cross_val_score(model, X, y, cv=5, scoring='neg_mean_absolute_error')
    print(f"  MAE: {mae:.3f}  |  5-fold CV MAE: {-cv.mean():.3f} ± {cv.std():.3f}")

    print(f"\n  {'Industry':<28} {'Actual':>7} {'Pred':>7}")
    print(f"  {'-'*44}")
    for ind in sorted(INDUSTRIES.keys()):
        actual_ls = INDUSTRIES[ind][0]
        row = df[df["industry"] == ind].head(1)
        x_r = pd.DataFrame({
            "industry_enc":      le.transform([ind]),
            "isic_enc":          le_isic.transform([row["isic_code"].values[0]]),
            "p50_wage_proxy":    [row["real_wage_signal"].values[0]],
            "effective_min_wage":[row["effective_min_wage"].values[0]],
        })
        print(f"  {ind:<28} {actual_ls:>7.1f} {model.predict(x_r)[0]:>7.2f}")

    return model, le, le_isic


# ─────────────────────────────────────────────────────────────────────────────
# MODEL B  (unchanged)
# ─────────────────────────────────────────────────────────────────────────────

def train_model_b(df):
    print("\n" + "="*60)
    print("MODEL B: Location + Lifestyle Score → Cost Basket")
    print("="*60)

    le_state = LabelEncoder(); le_tier = LabelEncoder()
    X = pd.DataFrame({
        "state_enc":        le_state.fit_transform(df["state"]),
        "tier_enc":         le_tier.fit_transform(df["city_tier"]),
        "cost_index":       df["cost_index"],
        "lifestyle_score":  df["lifestyle_score"],
        "lifestyle_x_cost": df["lifestyle_score"] * df["cost_index"],
    })
    targets = ["cost_food","cost_energy","cost_housing","cost_healthcare",
               "cost_transport","cost_social","cost_leisure","cost_with_buffer"]

    models_b = {}
    print(f"\n  {'Component':<22} {'MAE (₹)':>10} {'CV MAE':>10}")
    print(f"  {'-'*45}")
    from sklearn.ensemble import RandomForestRegressor
    for t in targets:
        y = df[t]
        Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, random_state=42)
        m = RandomForestRegressor(n_estimators=200, max_depth=10, min_samples_leaf=4,
                                  random_state=42, n_jobs=-1)
        m.fit(Xtr, ytr)
        mae = mean_absolute_error(yte, m.predict(Xte))
        cv  = cross_val_score(m, X, y, cv=5, scoring='neg_mean_absolute_error')
        models_b[t] = m
        print(f"  {t:<22} {mae:>10,.0f} {-cv.mean():>10,.0f} ± {cv.std():>5,.0f}")

    return models_b, le_state, le_tier


# ─────────────────────────────────────────────────────────────────────────────
# MODEL C  (v2 — informality_flag and lifestyle_score as explicit features)
# ─────────────────────────────────────────────────────────────────────────────

def train_model_c(df):
    print("\n" + "="*60)
    print("MODEL C (v2): Grounding + Final DWI")
    print("="*60)
    print("  Verdict classes:")
    print("    dignity_crisis      → low-lifestyle, real wages << cost (PRESERVE cost)")
    print("    cost_accurate       → real wages within healthy range of cost")
    print("    false_negative_risk → high-lifestyle, real wages >> cost (nudge up)")
    print("    cost_adjusted_down  → high-lifestyle, real wages << cost (anomaly)")

    # ── NEW features: informality_flag + lifestyle_score explicitly ────────
    X = pd.DataFrame({
        "cost_with_buffer":    df["cost_with_buffer"],
        "real_wage_signal":    df["real_wage_signal"],
        "effective_min_wage":  df["effective_min_wage"],
        "ratio_real_to_cost":  df["ratio_real_to_cost"],
        "lifestyle_score":     df["lifestyle_score"],       # KEY: low → crisis, high → anomaly
        "cost_index":          df["cost_index"],
        "informality_flag":    df["informality_flag"],      # KEY: wages below legal min
        "market_above_min":    df["real_wage_signal"] - df["effective_min_wage"],
        "cost_vs_min_gap":     df["cost_with_buffer"]  - df["effective_min_wage"],
        # Interaction: low lifestyle AND low ratio → dignity crisis territory
        "crisis_signal":       (1 - df["ratio_real_to_cost"].clip(0,1)) * (1 - df["lifestyle_score"]/10),
    })

    # ── Regressor ──────────────────────────────────────────────────────────
    y_reg = df["final_dwi_monthly"]
    Xtr, Xte, ytr, yte = train_test_split(X, y_reg, test_size=0.2, random_state=42)
    from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
    reg = RandomForestRegressor(n_estimators=300, max_depth=12, min_samples_leaf=3,
                                random_state=42, n_jobs=-1)
    reg.fit(Xtr, ytr)
    mae = mean_absolute_error(yte, reg.predict(Xte))
    cv_reg = cross_val_score(reg, X, y_reg, cv=5, scoring='neg_mean_absolute_error')
    print(f"\n  [Regressor] MAE: ₹{mae:,.0f}  |  CV MAE: ₹{-cv_reg.mean():,.0f} ± ₹{cv_reg.std():,.0f}")

    feat_imp = pd.Series(reg.feature_importances_, index=X.columns).sort_values(ascending=False)
    print(f"\n  Feature importances (DWI regressor):")
    for feat, imp in feat_imp.items():
        bar = "█" * int(imp * 40)
        print(f"    {feat:<28} {imp:.3f}  {bar}")

    # ── Classifier ─────────────────────────────────────────────────────────
    le_verdict = LabelEncoder()
    y_clf = le_verdict.fit_transform(df["model_c_verdict"])
    Xtr2, Xte2, ytr2, yte2 = train_test_split(X, y_clf, test_size=0.2, random_state=42)
    clf = RandomForestClassifier(n_estimators=200, max_depth=8, min_samples_leaf=5,
                                 random_state=42, n_jobs=-1, class_weight="balanced")
    clf.fit(Xtr2, ytr2)
    clf_preds = clf.predict(Xte2)

    print(f"\n  [Classifier] Verdict distribution in training data:")
    for v, cnt in df["model_c_verdict"].value_counts().items():
        pct = cnt / len(df) * 100
        print(f"    {v:<25} {cnt:>5} ({pct:.1f}%)")

    print(f"\n  Classification report:")
    print(classification_report(yte2, clf_preds, target_names=le_verdict.classes_, zero_division=0))

    return reg, clf, le_verdict, X.columns.tolist()


# ─────────────────────────────────────────────────────────────────────────────
# INFERENCE  (v2)
# ─────────────────────────────────────────────────────────────────────────────

def predict_dwi(industry, state, family_size=3,
                model_a=None, le_a=None, le_isic=None,
                models_b=None, le_b_state=None, le_b_tier=None,
                model_c_reg=None, model_c_clf=None, le_verdict=None):

    if industry not in INDUSTRIES:
        raise ValueError(f"Unknown industry: {industry}")
    if state not in STATES:
        raise ValueError(f"Unknown state: {state}")

    ls_actual, p25, p50, p75, min_day, isic = INDUSTRIES[industry]
    state_min_mo, city_tier, cost_idx       = STATES[state]
    central_min    = min_day * 26
    effective_min  = max(state_min_mo, central_min)

    # Model A
    real_wage_proxy = p50 * cost_idx
    x_a = pd.DataFrame({
        "industry_enc":      le_a.transform([industry]),
        "isic_enc":          le_isic.transform([isic]),
        "p50_wage_proxy":    [real_wage_proxy],
        "effective_min_wage":[effective_min],
    })
    lifestyle_pred = model_a.predict(x_a)[0]

    # Family size adjustment
    family_adj = 0.6 + 0.25 * min(family_size, 5)

    # Model B
    x_b = pd.DataFrame({
        "state_enc":        le_b_state.transform([state]),
        "tier_enc":         le_b_tier.transform([city_tier]),
        "cost_index":       [cost_idx],
        "lifestyle_score":  [lifestyle_pred],
        "lifestyle_x_cost": [lifestyle_pred * cost_idx],
    })
    costs = {}
    for cat in ["cost_food","cost_energy","cost_housing","cost_healthcare",
                "cost_transport","cost_social","cost_leisure","cost_with_buffer"]:
        val = models_b[cat].predict(x_b)[0]
        if cat in ["cost_food","cost_social"]:
            val *= family_adj
        elif cat == "cost_housing":
            val *= (0.7 + 0.15 * min(family_size, 3))
        costs[cat] = round(val)

    ratio = real_wage_proxy / costs["cost_with_buffer"] if costs["cost_with_buffer"] > 0 else 1.0
    informality = int(real_wage_proxy < effective_min * 0.75)

    # crisis_signal interaction feature
    crisis_signal = (1 - min(ratio, 1)) * (1 - lifestyle_pred / 10)

    # Model C
    x_c = pd.DataFrame({
        "cost_with_buffer":    [costs["cost_with_buffer"]],
        "real_wage_signal":    [real_wage_proxy],
        "effective_min_wage":  [effective_min],
        "ratio_real_to_cost":  [ratio],
        "lifestyle_score":     [lifestyle_pred],
        "cost_index":          [cost_idx],
        "informality_flag":    [informality],
        "market_above_min":    [real_wage_proxy - effective_min],
        "cost_vs_min_gap":     [costs["cost_with_buffer"] - effective_min],
        "crisis_signal":       [crisis_signal],
    })
    raw_dwi      = model_c_reg.predict(x_c)[0]
    verdict_enc  = model_c_clf.predict(x_c)[0]
    verdict      = le_verdict.inverse_transform([verdict_enc])[0]
    proba        = model_c_clf.predict_proba(x_c)[0]

    # Final DWI: never below effective minimum wage
    final_dwi = max(raw_dwi, effective_min)
    hourly    = round(final_dwi / (26 * 8), 2)
    gap       = round(max(0, final_dwi - effective_min))
    surplus   = round(max(0, effective_min - final_dwi))

    # Confidence scoring (v2)
    # dignity_crisis → HIGH confidence (the model is doing its job)
    # cost_adjusted_down → LOW (anomalous pairing)
    # false_negative_risk → MEDIUM-HIGH
    # cost_accurate in healthy ratio zone → HIGH
    base_conf = {
        "dignity_crisis":       0.92,
        "cost_accurate":        0.90,
        "false_negative_risk":  0.82,
        "cost_adjusted_down":   0.65,
    }.get(verdict, 0.75)

    if informality:
        base_conf = min(base_conf, 0.80)   # penalise slightly for enforcement uncertainty
    if ratio < 0.50 and verdict == "cost_adjusted_down":
        base_conf = 0.55                   # very anomalous — low trust

    return {
        "input":     {"industry": industry, "state": state, "family_size": family_size},
        "lifestyle": {
            "score": round(lifestyle_pred, 2),
            "tier":  ("luxury"       if lifestyle_pred >= 8 else
                      "upper_middle" if lifestyle_pred >= 6 else
                      "middle"       if lifestyle_pred >= 4 else "basic"),
        },
        "cost_basket_monthly_INR": {
            "food":                    costs["cost_food"],
            "energy":                  costs["cost_energy"],
            "housing":                 costs["cost_housing"],
            "healthcare":              costs["cost_healthcare"],
            "transport":               costs["cost_transport"],
            "social":                  costs["cost_social"],
            "leisure":                 costs["cost_leisure"],
            "total_with_15pct_buffer": costs["cost_with_buffer"],
        },
        "wage_comparison": {
            "effective_min_wage_monthly":     effective_min,
            "real_wage_p50_signal_monthly":   round(real_wage_proxy),
            "ratio_real_to_cost":             round(ratio, 3),
            "informality_flag":               bool(informality),
            "wages_below_legal_minimum":      bool(real_wage_proxy < effective_min),
        },
        "final_dwi": {
            "monthly_INR":           round(final_dwi),
            "hourly_INR":            hourly,
            "dignity_gap_monthly":   gap,
            "dignity_surplus_monthly": surplus,
            "meets_minimum_wage":    gap == 0,
        },
        "model_verdict": {
            "assessment":  verdict,
            "confidence":  round(base_conf, 2),
            "probabilities": {cls: round(p, 3) for cls, p in zip(le_verdict.classes_, proba)},
            "policy_implication": {
                "dignity_crisis":      "⚠ CRITICAL: Workers cannot afford basic needs. Enforcement & wage reform urgently needed.",
                "cost_accurate":       "✓ Cost basket well-grounded. DWI is a reliable estimate.",
                "false_negative_risk": "↑ Market wages exceed model basket. Consider upgrading lifestyle tier.",
                "cost_adjusted_down":  "? Anomalous pairing. Verify location-industry data.",
            }.get(verdict, ""),
        }
    }


# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("Generating training data (v2 — corrected verdict logic)...")
    df = generate_dataset(n_per_combo=20)
    print(f"Dataset: {len(df):,} records  |  Verdict distribution:")
    for v, c in df["model_c_verdict"].value_counts().items():
        print(f"  {v:<25} {c:>5} ({c/len(df)*100:.1f}%)")

    df.to_csv("/home/claude/dwi_india/training_data_v2.csv", index=False)

    model_a, le_a, le_isic                     = train_model_a(df)
    models_b, le_b_state, le_b_tier             = train_model_b(df)
    model_c_reg, model_c_clf, le_verdict, c_cols = train_model_c(df)

    # ── Inference ────────────────────────────────────────────────────────────
    print("\n" + "="*60)
    print("INFERENCE (v2)")
    print("="*60)

    test_cases = [
        # (industry,              state,          family, description)
        ("Agriculture",       "Uttar_Pradesh",  4, "Agricultural labourer, UP — the original false-positive case"),
        ("Pottery_Handicraft","Bihar",           4, "Pottery worker, Bihar — another informal low-wage case"),
        ("Plantations",       "Assam",           3, "Tea plantation worker, Assam"),
        ("Construction",      "Rajasthan",       3, "Construction worker, Rajasthan"),
        ("Textiles_Garment",  "Madhya_Pradesh",  3, "Garment worker, MP"),
        ("IT_Software",       "Karnataka",       3, "Software engineer, Bangalore — high lifestyle reference"),
        ("Finance_Banking",   "Maharashtra",     3, "Banker, Mumbai — high lifestyle reference"),
        ("Manufacturing_Light","Gujarat",        3, "Light mfg, Ahmedabad — middle tier reference"),
    ]

    results = []
    for industry, state, fam, desc in test_cases:
        r = predict_dwi(industry, state, fam,
                        model_a=model_a, le_a=le_a, le_isic=le_isic,
                        models_b=models_b, le_b_state=le_b_state, le_b_tier=le_b_tier,
                        model_c_reg=model_c_reg, model_c_clf=model_c_clf, le_verdict=le_verdict)
        results.append({**r, "description": desc})

        v = r["model_verdict"]
        w = r["wage_comparison"]
        d = r["final_dwi"]
        ls = r["lifestyle"]

        print(f"\n{'─'*60}")
        print(f"  {desc}")
        print(f"  Lifestyle: {ls['score']} ({ls['tier']})")
        print(f"  Cost basket (monthly):   ₹{r['cost_basket_monthly_INR']['total_with_15pct_buffer']:>8,}")
        print(f"  Real wage P50 signal:    ₹{w['real_wage_p50_signal_monthly']:>8,}")
        print(f"  Effective min wage:      ₹{w['effective_min_wage_monthly']:>8,}")
        print(f"  Ratio (real/cost):       {w['ratio_real_to_cost']:.3f}")
        if w["informality_flag"]:
            print(f"  ⚠ INFORMALITY FLAG: real wages below legal minimum")
        if w["wages_below_legal_minimum"]:
            print(f"  ⚠ Real wages below effective minimum wage")
        print(f"  ┌─ FINAL DWI: ₹{d['monthly_INR']:,}/mo  (₹{d['hourly_INR']}/hr)")
        if d["dignity_gap_monthly"] > 0:
            print(f"  │  Gap above min wage: ₹{d['dignity_gap_monthly']:,}/mo")
        else:
            print(f"  │  Surplus above DWI:  ₹{d['dignity_surplus_monthly']:,}/mo")
        print(f"  └─ Verdict: {v['assessment']:<25} confidence={v['confidence']}")
        print(f"     {v['policy_implication']}")

    with open("/home/claude/dwi_india/inference_results_v2.json", "w") as f:
        json.dump(results, f, indent=2, default=str)

    print(f"\nFiles written:")
    print("  training_data_v2.csv")
    print("  inference_results_v2.json")
