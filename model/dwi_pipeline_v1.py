"""
Dignity Wage Index — India
Three-stage Random Forest Pipeline

Model A : Industry → Lifestyle Score (1-10)
Model B : Location + Lifestyle Score → Maslow Cost Basket (INR/month)
Model C : (Cost Basket, Min Wage, Real Wage Signal) → Final DWI (INR/month)

Data sources used for synthetic ground-truth calibration:
  - India Labour Bureau / Chief Labour Commissioner: Central Sphere VDA Order April 2026
    (Area A, Construction/General: unskilled ₹821/day, semi-skilled ₹918/day,
     skilled ₹1,008/day, highly-skilled ₹1,094/day)
    Source: https://clc.gov.in/clc/min-wages (VDA Order April 2026, 02/04/2026)
  - State minimum wage floors 2025–2026 (Karnataka ₹23,376/mo highest as of May 2026;
    Bihar ₹11,336/mo; Delhi ₹19,846/mo)
    Sources: India Briefing / Simpliance compilation; state Labour Department notifications;
             hrsoftwaredelhi.com (Delhi Oct 2025); Omnivoo state wage tracker (Apr 2026)
  - Average salary by sector (unchanged from 2024 calibration — update separately):
      IT/Software: ₹40,000–₹1,30,000/mo
      Finance/Banking: ₹30,000–₹1,00,000/mo
      Healthcare: ₹20,000–₹90,000/mo
      Manufacturing: ₹12,000–₹45,000/mo
      Construction: ₹10,000–₹30,000/mo
      Agriculture/Plantation: ₹5,500–₹15,000/mo
      Retail/Trade: ₹10,000–₹28,000/mo
      Education: ₹12,000–₹40,000/mo
      Textiles/Garment: ₹8,000–₹22,000/mo
      Pottery/Handicraft: ₹6,500–₹16,000/mo
  - Numbeo India city cost data 2024 (approximated to public benchmarks)
  - National Floor Level Minimum Wage: ₹178/day (~₹4,628/month at 26 working days)
    (revised from ₹176/day in April 2025; no further revision as of July 2026)
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import mean_absolute_error, classification_report
import json, warnings
warnings.filterwarnings('ignore')

np.random.seed(42)

# ─────────────────────────────────────────────────────────────────────────────
# GROUND TRUTH DATA (calibrated from public sources listed above)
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
    "Delhi":           (19846, "metro",   1.00),  # Oct 2025; hrsoftwaredelhi.com
    "Maharashtra":     (13921, "metro",   0.97),  # Jan 2026, Zone I; India Briefing
    "Karnataka":       (23376, "metro",   0.96),  # May 2026, Zone I; India Briefing
    "Tamil_Nadu":      (13500, "metro",   0.88),  # Apr 2026; Omnivoo
    "Telangana":       (16000, "metro",   0.90),  # Jun 2026, Zone I; India Briefing
    "Gujarat":         (13076, "tier1",   0.82),  # Apr 2026; Omnivoo
    "Haryana":         (14000, "tier1",   0.83),  # Apr 2026; Omnivoo
    "West_Bengal":     (10383, "tier1",   0.78),  # Jan 2026, Zone A; India Briefing
    "Rajasthan":       (12350, "tier1",   0.72),  # Apr 2026; Omnivoo
    "Madhya_Pradesh":  (12425, "tier1",   0.70),  # Apr 2026; India Briefing
    "Uttar_Pradesh":   (11314, "tier2",   0.65),  # Apr 2026; India Briefing
    "Punjab":          (11726, "tier1",   0.80),  # Sep 2025; India Briefing
    "Kerala":          (14500, "tier1",   0.85),  # Apr 2026; Omnivoo
    "Andhra_Pradesh":  (13650, "tier1",   0.81),  # Apr 2026; Omnivoo
    "Odisha":          (12272, "tier2",   0.62),  # Apr 2026; India Briefing
    "Jharkhand":       (13050, "tier2",   0.60),  # Oct 2025; India Briefing
    "Chhattisgarh":    (11176, "tier2",   0.61),  # Oct 2025, Zone A; India Briefing
    "Bihar":           (11336, "tier3",   0.52),  # Apr 2026; India Briefing
    "Assam":           (10354, "tier2",   0.58),  # Jun 2025; India Briefing
    "Himachal_Pradesh":(12750, "tier2",   0.68),  # Apr 2025; India Briefing
}

# City tier cost multipliers for Maslow basket (base = Delhi metro = 1.0)
CITY_TIER_MULTIPLIERS = {
    "metro":  {"food": 1.00, "housing": 1.00, "energy": 0.95, "healthcare": 1.00, "transport": 1.00, "leisure": 1.00},
    "tier1":  {"food": 0.82, "housing": 0.65, "energy": 0.90, "healthcare": 0.80, "transport": 0.85, "leisure": 0.75},
    "tier2":  {"food": 0.68, "housing": 0.48, "energy": 0.85, "healthcare": 0.65, "transport": 0.75, "leisure": 0.55},
    "tier3":  {"food": 0.55, "housing": 0.35, "energy": 0.80, "healthcare": 0.52, "transport": 0.65, "leisure": 0.38},
}

# Delhi metro base costs (INR/month, family of 3, 1 earner) — 2024 benchmarks
# Calibrated from Numbeo Delhi data + Labour Bureau CPI-IW basket
BASE_COSTS_DELHI = {
    "food":        5500,   # USDA-equivalent for India: dal, rice, vegetables, fruit, protein
    "energy":      1800,   # LPG cylinder (₹903) + electricity ~₹900
    "housing":     12000,  # 1BHK in peripheral Delhi; 2BHK ~₹18k in center
    "healthcare":  3500,   # ESI not always available; private OPD + medicines
    "transport":   3000,   # Metro/bus pass or autorickshaw budget
    "social":      2000,   # Mobile, children's school fees partial
    "leisure":     2500,   # 2x dining out, cinema, personal care
}

# Lifestyle score → cost multiplier per Maslow bucket
# A pottery worker (score 2.5) has a very different leisure/food basket
# than an IT worker (score 9.2) in the same city
def lifestyle_multiplier(score, category):
    """
    Amplifies or dials down cost categories based on industry lifestyle score.
    Physiological needs (food, energy) scale modestly — you still need to eat.
    Safety (housing, healthcare) scales moderately.
    Esteem (leisure, transport, social) scales sharply with lifestyle.
    """
    normalized = (score - 1) / 9  # 0 to 1
    factors = {
        "food":       0.70 + 0.55 * normalized,   # range: 0.70 → 1.25
        "energy":     0.80 + 0.30 * normalized,   # range: 0.80 → 1.10
        "housing":    0.60 + 0.90 * normalized,   # range: 0.60 → 1.50
        "healthcare": 0.65 + 0.70 * normalized,   # range: 0.65 → 1.35
        "transport":  0.60 + 0.80 * normalized,   # range: 0.60 → 1.40
        "social":     0.50 + 1.00 * normalized,   # range: 0.50 → 1.50
        "leisure":    0.30 + 1.80 * normalized,   # range: 0.30 → 2.10
    }
    return factors[category]

# ─────────────────────────────────────────────────────────────────────────────
# SYNTHETIC DATASET GENERATION
# Generates N samples per (industry × state) combination with realistic noise
# ─────────────────────────────────────────────────────────────────────────────

def generate_dataset(n_per_combo=15):
    records = []
    le_industry = sorted(INDUSTRIES.keys())
    le_state = sorted(STATES.keys())
    le_tier = ["metro", "tier1", "tier2", "tier3"]

    for ind_name, (ls_score, p25, p50, p75, min_day, isic) in INDUSTRIES.items():
        for state_name, (state_min_mo, city_tier, cost_idx) in STATES.items():
            tier_mults = CITY_TIER_MULTIPLIERS[city_tier]
            
            for _ in range(n_per_combo):
                # Jitter lifestyle score (±0.5)
                ls = np.clip(ls_score + np.random.normal(0, 0.3), 1, 10)
                
                # Compute Maslow costs: base × city_tier × lifestyle
                costs = {}
                for cat, base_val in BASE_COSTS_DELHI.items():
                    costs[cat] = (base_val
                                  * cost_idx
                                  * tier_mults.get(cat, 0.8)
                                  * lifestyle_multiplier(ls, cat)
                                  * np.random.lognormal(0, 0.08))  # 8% noise
                
                total_cost = sum(costs.values())
                cost_with_buffer = total_cost * 1.15
                
                # Real wage signal: sample from the P25-P75 distribution for this industry
                # This represents what similar workers ACTUALLY earn (Glassdoor/AmbitionBox-like)
                real_wage_sample = np.random.triangular(p25, p50, p75) * cost_idx * np.random.lognormal(0, 0.12)
                
                # Minimum wage (state floor, converted to monthly at 26 working days)
                state_min_monthly = state_min_mo
                central_min_monthly = min_day * 26
                effective_min_wage = max(state_min_monthly, central_min_monthly)
                
                # Model C target: the "correct" DWI
                # Logic: 
                #   cost_with_buffer is the need-based floor
                #   real_wage reflects market reality
                #   If real_wage is 0.8-1.3x cost → cost_with_buffer is right (neither false negative nor positive)
                #   If real_wage >> cost → we may be underestimating (false negative risk)  
                #   If real_wage << cost → cost might be overestimated (false positive risk)
                ratio = real_wage_sample / cost_with_buffer if cost_with_buffer > 0 else 1.0
                
                if ratio < 0.85:
                    # Real wages well below cost estimate → our cost might be inflated
                    # Dial back toward real wage (potential false positive territory)
                    final_dwi = cost_with_buffer * 0.90
                    verdict = "cost_adjusted_down"
                elif ratio > 1.5:
                    # Real wages well above cost → cost is too conservative, missing something
                    final_dwi = cost_with_buffer * 1.10
                    verdict = "cost_adjusted_up"
                else:
                    # 0.85–1.5: healthy zone — cost estimate is approximately right
                    final_dwi = cost_with_buffer
                    verdict = "cost_accurate"
                
                # Final: must be at least the effective minimum wage
                final_dwi = max(final_dwi, effective_min_wage)
                
                # Binary: does min wage meet the dignity floor?
                min_wage_meets = 1 if effective_min_wage >= final_dwi else 0
                gap = max(0, final_dwi - effective_min_wage)
                
                records.append({
                    # Model A features
                    "industry": ind_name,
                    "isic_code": isic,
                    
                    # Model B features
                    "state": state_name,
                    "city_tier": city_tier,
                    "cost_index": cost_idx,
                    
                    # Computed lifestyle score (Model A output / Model B input)
                    "lifestyle_score": round(ls, 2),
                    
                    # Maslow cost components (Model B outputs)
                    "cost_food": round(costs["food"]),
                    "cost_energy": round(costs["energy"]),
                    "cost_housing": round(costs["housing"]),
                    "cost_healthcare": round(costs["healthcare"]),
                    "cost_transport": round(costs["transport"]),
                    "cost_social": round(costs["social"]),
                    "cost_leisure": round(costs["leisure"]),
                    "total_monthly_cost": round(total_cost),
                    "cost_with_buffer": round(cost_with_buffer),
                    
                    # Wage signals (Model C features)
                    "real_wage_signal": round(real_wage_sample),
                    "state_min_wage_monthly": state_min_monthly,
                    "central_min_wage_monthly": central_min_monthly,
                    "effective_min_wage": effective_min_wage,
                    "ratio_real_to_cost": round(ratio, 3),
                    
                    # Targets
                    "final_dwi_monthly": round(final_dwi),
                    "dignity_gap_monthly": round(gap),
                    "min_wage_meets_dwi": min_wage_meets,
                    "model_c_verdict": verdict,
                    "final_dwi_hourly": round(final_dwi / (26 * 8), 2),  # 26 days, 8 hrs
                })
    
    return pd.DataFrame(records)

# ─────────────────────────────────────────────────────────────────────────────
# MODEL A: Industry → Lifestyle Score
# ─────────────────────────────────────────────────────────────────────────────

def train_model_a(df):
    print("\n" + "="*60)
    print("MODEL A: Industry → Lifestyle Score")
    print("="*60)
    
    le = LabelEncoder()
    le_isic = LabelEncoder()
    
    X = pd.DataFrame({
        "industry_enc": le.fit_transform(df["industry"]),
        "isic_enc":     le_isic.fit_transform(df["isic_code"]),
        # Industry-level features derivable from public data
        "p50_wage_proxy": df["real_wage_signal"],  # market wage signal
        "effective_min_wage": df["effective_min_wage"],
    })
    y = df["lifestyle_score"]
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    model = RandomForestRegressor(
        n_estimators=200,
        max_depth=8,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train, y_train)
    
    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    cv_scores = cross_val_score(model, X, y, cv=5, scoring='neg_mean_absolute_error')
    
    print(f"  MAE on test set:        {mae:.3f}")
    print(f"  5-fold CV MAE (mean):   {-cv_scores.mean():.3f} ± {cv_scores.std():.3f}")
    
    # Feature importance
    feat_imp = pd.Series(model.feature_importances_, index=X.columns).sort_values(ascending=False)
    print(f"\n  Feature importances:")
    for feat, imp in feat_imp.items():
        bar = "█" * int(imp * 40)
        print(f"    {feat:<25} {imp:.3f}  {bar}")
    
    # Show sample predictions by industry
    print(f"\n  Sample lifestyle scores by industry (actual median → predicted):")
    for ind in sorted(INDUSTRIES.keys())[:10]:
        actual_ls = INDUSTRIES[ind][0]
        subset = df[df["industry"] == ind].head(1)
        x_row = pd.DataFrame({
            "industry_enc": le.transform([ind]),
            "isic_enc":     le_isic.transform([subset["isic_code"].values[0]]),
            "p50_wage_proxy": [subset["real_wage_signal"].values[0]],
            "effective_min_wage": [subset["effective_min_wage"].values[0]],
        })
        pred = model.predict(x_row)[0]
        print(f"    {ind:<28} actual={actual_ls:.1f}  pred={pred:.2f}")
    
    return model, le, le_isic

# ─────────────────────────────────────────────────────────────────────────────
# MODEL B: Location + Lifestyle Score → Maslow Cost Basket
# ─────────────────────────────────────────────────────────────────────────────

def train_model_b(df):
    print("\n" + "="*60)
    print("MODEL B: Location + Lifestyle Score → Cost Basket")
    print("="*60)
    
    le_state = LabelEncoder()
    le_tier = LabelEncoder()
    
    X = pd.DataFrame({
        "state_enc":      le_state.fit_transform(df["state"]),
        "tier_enc":       le_tier.fit_transform(df["city_tier"]),
        "cost_index":     df["cost_index"],
        "lifestyle_score": df["lifestyle_score"],
        # interaction feature: lifestyle × cost index captures "rich worker in cheap city"
        "lifestyle_x_cost": df["lifestyle_score"] * df["cost_index"],
    })
    
    # Train one model per Maslow component + total
    targets = ["cost_food", "cost_energy", "cost_housing", "cost_healthcare",
               "cost_transport", "cost_social", "cost_leisure", "cost_with_buffer"]
    
    models_b = {}
    print(f"\n  {'Component':<20} {'MAE (INR)':>12} {'CV MAE':>12}")
    print(f"  {'-'*45}")
    
    for target in targets:
        y = df[target]
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        m = RandomForestRegressor(
            n_estimators=200,
            max_depth=10,
            min_samples_leaf=4,
            random_state=42,
            n_jobs=-1
        )
        m.fit(X_train, y_train)
        preds = m.predict(X_test)
        mae = mean_absolute_error(y_test, preds)
        cv = cross_val_score(m, X, y, cv=5, scoring='neg_mean_absolute_error')
        models_b[target] = m
        
        print(f"  {target:<20} {mae:>12,.0f}  {-cv.mean():>10,.0f} ± {cv.std():>6,.0f}")
    
    # Show sample predictions for 3 location × lifestyle combos
    print(f"\n  Sample basket predictions (monthly INR):")
    test_cases = [
        ("Karnataka", "metro",  0.96, 9.0),   # IT worker, Bangalore
        ("Bihar",     "tier3",  0.52, 2.5),   # Pottery worker, rural Bihar
        ("Gujarat",   "tier1",  0.82, 5.0),   # Manufacturing, Ahmedabad
    ]
    for state, tier, cidx, ls in test_cases:
        x_row = pd.DataFrame({
            "state_enc":       le_state.transform([state]),
            "tier_enc":        le_tier.transform([tier]),
            "cost_index":      [cidx],
            "lifestyle_score": [ls],
            "lifestyle_x_cost": [ls * cidx],
        })
        food      = models_b["cost_food"].predict(x_row)[0]
        housing   = models_b["cost_housing"].predict(x_row)[0]
        healthcare= models_b["cost_healthcare"].predict(x_row)[0]
        leisure   = models_b["cost_leisure"].predict(x_row)[0]
        total     = models_b["cost_with_buffer"].predict(x_row)[0]
        print(f"\n  {state} ({tier}), lifestyle={ls}:")
        print(f"    Food ₹{food:,.0f}  Housing ₹{housing:,.0f}  Healthcare ₹{healthcare:,.0f}  Leisure ₹{leisure:,.0f}")
        print(f"    → Total with buffer: ₹{total:,.0f}/mo")
    
    return models_b, le_state, le_tier, X.columns.tolist()

# ─────────────────────────────────────────────────────────────────────────────
# MODEL C: (Cost Basket + Wage Signals) → Final DWI + Verdict
# ─────────────────────────────────────────────────────────────────────────────

def train_model_c(df):
    print("\n" + "="*60)
    print("MODEL C: Wage Grounding + Final DWI Determination")
    print("="*60)
    
    X = pd.DataFrame({
        "cost_with_buffer":     df["cost_with_buffer"],
        "real_wage_signal":     df["real_wage_signal"],
        "effective_min_wage":   df["effective_min_wage"],
        "ratio_real_to_cost":   df["ratio_real_to_cost"],
        "lifestyle_score":      df["lifestyle_score"],
        "cost_index":           df["cost_index"],
        # key interaction: how much does market wage exceed the minimum?
        "market_above_min":     df["real_wage_signal"] - df["effective_min_wage"],
        # how far is cost from min wage?
        "cost_vs_min_gap":      df["cost_with_buffer"] - df["effective_min_wage"],
    })
    
    # Part 1: Regressor for final DWI amount
    y_reg = df["final_dwi_monthly"]
    X_train, X_test, y_train, y_test = train_test_split(X, y_reg, test_size=0.2, random_state=42)
    
    reg = RandomForestRegressor(
        n_estimators=300,
        max_depth=12,
        min_samples_leaf=3,
        random_state=42,
        n_jobs=-1
    )
    reg.fit(X_train, y_train)
    preds = reg.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    cv_reg = cross_val_score(reg, X, y_reg, cv=5, scoring='neg_mean_absolute_error')
    
    print(f"\n  [Regressor] Final DWI monthly INR")
    print(f"  MAE: ₹{mae:,.0f}  |  5-fold CV MAE: ₹{-cv_reg.mean():,.0f} ± ₹{cv_reg.std():,.0f}")
    
    # Part 2: Classifier for verdict (false_negative risk, cost_accurate, false_positive risk)
    le_verdict = LabelEncoder()
    y_clf = le_verdict.fit_transform(df["model_c_verdict"])
    X_train2, X_test2, y_train2, y_test2 = train_test_split(X, y_clf, test_size=0.2, random_state=42)
    
    clf = RandomForestClassifier(
        n_estimators=200,
        max_depth=8,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1,
        class_weight="balanced"
    )
    clf.fit(X_train2, y_train2)
    clf_preds = clf.predict(X_test2)
    
    print(f"\n  [Classifier] Verdict: false_negative | cost_accurate | false_positive")
    print(classification_report(y_test2, clf_preds,
                                 target_names=le_verdict.classes_,
                                 zero_division=0))
    
    # Feature importance for the regressor
    feat_imp = pd.Series(reg.feature_importances_, index=X.columns).sort_values(ascending=False)
    print(f"  Feature importances (DWI regressor):")
    for feat, imp in feat_imp.items():
        bar = "█" * int(imp * 40)
        print(f"    {feat:<28} {imp:.3f}  {bar}")
    
    return reg, clf, le_verdict

# ─────────────────────────────────────────────────────────────────────────────
# INFERENCE PIPELINE
# ─────────────────────────────────────────────────────────────────────────────

def predict_dwi(industry, state, family_size=3,
                model_a=None, le_a=None, le_isic=None,
                models_b=None, le_b_state=None, le_b_tier=None, b_cols=None,
                model_c_reg=None, model_c_clf=None, le_verdict=None,
                df_ref=None):
    """
    Full pipeline inference.
    Input: industry name (str), state name (str), family_size (int)
    Output: dict with full DWI breakdown
    """
    if industry not in INDUSTRIES:
        raise ValueError(f"Unknown industry: {industry}")
    if state not in STATES:
        raise ValueError(f"Unknown state: {state}")
    
    # --- Get reference values ---
    ls_actual, p25, p50, p75, min_day, isic = INDUSTRIES[industry]
    state_min_mo, city_tier, cost_idx = STATES[state]
    central_min = min_day * 26
    effective_min = max(state_min_mo, central_min)
    
    # --- Model A: predict lifestyle score ---
    real_wage_proxy = p50 * cost_idx  # best available proxy
    x_a = pd.DataFrame({
        "industry_enc":     le_a.transform([industry]),
        "isic_enc":         le_isic.transform([isic]),
        "p50_wage_proxy":   [real_wage_proxy],
        "effective_min_wage": [effective_min],
    })
    lifestyle_pred = model_a.predict(x_a)[0]
    
    # Family size adjustment: more people → higher food, social, housing costs
    family_adj = 0.6 + 0.25 * min(family_size, 5)  # 1→0.85, 3→1.35, 5→1.85
    
    # --- Model B: predict cost basket ---
    x_b = pd.DataFrame({
        "state_enc":        le_b_state.transform([state]),
        "tier_enc":         le_b_tier.transform([city_tier]),
        "cost_index":       [cost_idx],
        "lifestyle_score":  [lifestyle_pred],
        "lifestyle_x_cost": [lifestyle_pred * cost_idx],
    })
    
    costs = {}
    for cat in ["cost_food", "cost_energy", "cost_housing", "cost_healthcare",
                "cost_transport", "cost_social", "cost_leisure", "cost_with_buffer"]:
        val = models_b[cat].predict(x_b)[0]
        # Apply family size adjustment to food and social; housing partially
        if cat in ["cost_food", "cost_social"]:
            val *= family_adj
        elif cat == "cost_housing":
            val *= (0.7 + 0.15 * min(family_size, 3))
        costs[cat] = round(val)
    
    # --- Model C: ground and determine final DWI ---
    ratio = real_wage_proxy / costs["cost_with_buffer"] if costs["cost_with_buffer"] > 0 else 1.0
    
    x_c = pd.DataFrame({
        "cost_with_buffer":   [costs["cost_with_buffer"]],
        "real_wage_signal":   [real_wage_proxy],
        "effective_min_wage": [effective_min],
        "ratio_real_to_cost": [ratio],
        "lifestyle_score":    [lifestyle_pred],
        "cost_index":         [cost_idx],
        "market_above_min":   [real_wage_proxy - effective_min],
        "cost_vs_min_gap":    [costs["cost_with_buffer"] - effective_min],
    })
    
    final_dwi = max(model_c_reg.predict(x_c)[0], effective_min)
    verdict_enc = model_c_clf.predict(x_c)[0]
    verdict = le_verdict.inverse_transform([verdict_enc])[0]
    verdict_proba = model_c_clf.predict_proba(x_c)[0]
    
    # Confidence: how well-grounded is this estimate?
    # High if real wage is 0.9–1.4× cost and verdict is cost_accurate
    confidence = 1.0
    if ratio < 0.75 or ratio > 2.0:
        confidence *= 0.70
    if verdict != "cost_accurate":
        confidence *= 0.85
    confidence = round(min(confidence, 0.95), 2)
    
    hourly = round(final_dwi / (26 * 8), 2)
    gap = round(max(0, final_dwi - effective_min))
    surplus = round(max(0, effective_min - final_dwi))
    
    return {
        "input": {
            "industry": industry,
            "state": state,
            "family_size": family_size,
        },
        "lifestyle": {
            "score": round(lifestyle_pred, 2),
            "tier": ("luxury" if lifestyle_pred >= 8 else
                     "upper_middle" if lifestyle_pred >= 6 else
                     "middle" if lifestyle_pred >= 4 else "basic"),
        },
        "cost_basket_monthly_INR": {
            "food":       costs["cost_food"],
            "energy":     costs["cost_energy"],
            "housing":    costs["cost_housing"],
            "healthcare": costs["cost_healthcare"],
            "transport":  costs["cost_transport"],
            "social":     costs["cost_social"],
            "leisure":    costs["cost_leisure"],
            "total_with_15pct_buffer": costs["cost_with_buffer"],
        },
        "wage_comparison": {
            "effective_min_wage_monthly": effective_min,
            "real_wage_p50_signal_monthly": round(real_wage_proxy),
            "ratio_real_to_cost": round(ratio, 3),
        },
        "final_dwi": {
            "monthly_INR": round(final_dwi),
            "hourly_INR":  hourly,
            "dignity_gap_monthly": gap,
            "dignity_surplus_monthly": surplus,
            "meets_minimum_wage": gap == 0,
        },
        "model_verdict": {
            "assessment": verdict,
            "confidence": confidence,
            "probabilities": {
                cls: round(p, 3)
                for cls, p in zip(le_verdict.classes_, verdict_proba)
            },
        }
    }

# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("Generating synthetic training data (calibrated from public sources)...")
    df = generate_dataset(n_per_combo=20)
    print(f"Dataset: {len(df):,} records × {len(df.columns)} features")
    print(f"Industries: {df['industry'].nunique()}  States: {df['state'].nunique()}")
    
    # Save for inspection
    df.to_csv("/home/claude/dwi_india/training_data.csv", index=False)
    
    # Train models
    model_a, le_a, le_isic = train_model_a(df)
    models_b, le_b_state, le_b_tier, b_cols = train_model_b(df)
    model_c_reg, model_c_clf, le_verdict = train_model_c(df)
    
    # ── Inference examples ──────────────────────────────────────────
    print("\n" + "="*60)
    print("INFERENCE EXAMPLES")
    print("="*60)
    
    test_cases = [
        ("IT_Software",       "Karnataka",  3),   # Software engineer, Bangalore family
        ("Pottery_Handicraft","Bihar",       4),   # Pottery worker, rural Bihar
        ("Manufacturing_Light","Gujarat",   3),   # Light mfg worker, Ahmedabad
        ("Finance_Banking",   "Maharashtra", 3),   # Banker, Mumbai
        ("Agriculture",       "Uttar_Pradesh", 4), # Agricultural worker, UP
        ("Healthcare_Private","Tamil_Nadu",  3),   # Healthcare, Chennai
    ]
    
    results = []
    for industry, state, fam in test_cases:
        r = predict_dwi(
            industry, state, fam,
            model_a=model_a, le_a=le_a, le_isic=le_isic,
            models_b=models_b, le_b_state=le_b_state, le_b_tier=le_b_tier, b_cols=b_cols,
            model_c_reg=model_c_reg, model_c_clf=model_c_clf, le_verdict=le_verdict,
            df_ref=df
        )
        results.append(r)
        
        print(f"\n{'─'*55}")
        print(f"  {industry} | {state} | family={fam}")
        print(f"  Lifestyle score: {r['lifestyle']['score']} ({r['lifestyle']['tier']})")
        print(f"  Cost basket (monthly INR):")
        for k, v in r["cost_basket_monthly_INR"].items():
            if k != "total_with_15pct_buffer":
                print(f"    {k:<12} ₹{v:>7,}")
        print(f"    {'TOTAL+15%':<12} ₹{r['cost_basket_monthly_INR']['total_with_15pct_buffer']:>7,}")
        print(f"  Min wage (effective): ₹{r['wage_comparison']['effective_min_wage_monthly']:,}/mo")
        print(f"  Real wage P50 signal: ₹{r['wage_comparison']['real_wage_p50_signal_monthly']:,}/mo")
        print(f"  ┌─ FINAL DWI: ₹{r['final_dwi']['monthly_INR']:,}/mo  (₹{r['final_dwi']['hourly_INR']}/hr)")
        if r['final_dwi']['dignity_gap_monthly'] > 0:
            print(f"  │  DIGNITY GAP: ₹{r['final_dwi']['dignity_gap_monthly']:,}/mo below min wage floor")
        else:
            print(f"  │  DIGNITY SURPLUS: ₹{r['final_dwi']['dignity_surplus_monthly']:,}/mo above need")
        print(f"  └─ Verdict: {r['model_verdict']['assessment']}  confidence={r['model_verdict']['confidence']}")
    
    # Save results
    with open("/home/claude/dwi_india/inference_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    print(f"\n\nFiles written:")
    print("  /home/claude/dwi_india/training_data.csv")
    print("  /home/claude/dwi_india/inference_results.json")
    print("\nDone.")
