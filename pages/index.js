// pages/index.js
import { useState, useMemo, useEffect, useCallback } from "react";
import Head from "next/head";
import { COUNTRIES, INDUSTRIES, REGIONS_BY_COUNTRY } from "../lib/industries";

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (n, country) => {
  if (country === "VN") return new Intl.NumberFormat("vi-VN").format(Math.round(n));
  if (country === "BD") return new Intl.NumberFormat("en-BD").format(Math.round(n));
  return new Intl.NumberFormat("en-IN").format(Math.round(n));
};

const SYM = { IN:"₹", BD:"৳", VN:"₫" };

// ── DWI Priority Hierarchy ───────────────────────────────────────────────────
// Tier 1 IDEAL:   DWI (basket) > Legal Min > Prevailing  → employer pays at/above DWI
// Tier 2 GOOD:    Legal Min > DWI (basket) > Prevailing  → law protects; basket already met
// Tier 3 MINIMUM: DWI (basket) > Prevailing              → basket operative floor; law may not be enforced
// Tier 4 CRISIS:  Prevailing < DWI AND Prevailing < Legal Min → enforcement failure + wage inadequacy

const HIERARCHY_TIER = {
  // tier: { number, label, shortLabel, description, bg, border, text, badge }
  1: { number:1, label:"Tier 1 — Dignity Met",      shortLabel:"DIGNITY MET",      bg:"#F0F9F6", border:"#0E7C69", text:"#0A5C4D", badge:"#0E7C69", description:"Prevailing wages meet or exceed the dignity standard. Workers can meet all Maslow needs at their lifestyle tier." },
  2: { number:2, label:"Tier 2 — Law Protecting",   shortLabel:"LAW PROTECTING",   bg:"#EEF6FF", border:"#1A4F7A", text:"#0C447C", badge:"#1A4F7A", description:"The legal minimum wage exceeds the Maslow basket — the law already mandates more than bare needs require. Dignity is met by statute." },
  3: { number:3, label:"Tier 3 — Basket Minimum",   shortLabel:"BASKET MINIMUM",   bg:"#FFF8EC", border:"#C47E17", text:"#8A5600", badge:"#C47E17", description:"Prevailing wages fall below the dignity basket. The Maslow basket is the operative floor — workers cannot meet their full needs at this lifestyle tier." },
  4: { number:4, label:"Tier 4 — Dignity Crisis",   shortLabel:"DIGNITY CRISIS",   bg:"#FEF2F0", border:"#B33A2A", text:"#B33A2A", badge:"#B33A2A", description:"Prevailing wages fall below both the dignity basket and the legal minimum. Enforcement failure and wage inadequacy are both present." },
};

// Compute hierarchy tier from result data
function getHierarchyTier(result) {
  const prevailing = result.wages.realWageP50;
  const legalMin   = result.wages.effectiveMinWage;
  const dwi        = result.dwi.monthly;
  const basket     = result.costBasket.totalWithBuffer;

  // Tier 2: law already exceeds basket (DWI floored to legal min)
  if (legalMin >= basket && prevailing >= legalMin) return 2;
  if (legalMin >= basket && prevailing < legalMin)  return 4; // law is strong but not enforced

  // Tier 1: prevailing meets or exceeds DWI
  if (prevailing >= dwi) return 1;

  // Tier 4: prevailing below both basket and legal min
  if (prevailing < basket && prevailing < legalMin) return 4;

  // Tier 3: prevailing below basket but above legal min (or legal min weakly set)
  return 3;
}

const SEVERITY_CONFIG = {
  critical:     { bg:"#FEF2F0", border:"#B33A2A", text:"#B33A2A", badge:"#B33A2A", label:"DIGNITY CRISIS"  },
  gap:          { bg:"#FFF8EC", border:"#C47E17", text:"#8A5600", badge:"#C47E17", label:"DIGNITY GAP"     },
  match:        { bg:"#F0F9F6", border:"#0E7C69", text:"#0A5C4D", badge:"#0E7C69", label:"MEETS STANDARD"  },
  surplus:      { bg:"#F0F9F6", border:"#0E7C69", text:"#0A5C4D", badge:"#0E7C69", label:"ABOVE STANDARD"  },
  underestimate:{ bg:"#EEF3F8", border:"#1A4F7A", text:"#0F2336", badge:"#1A4F7A", label:"LIKELY HIGHER"   },
  anomaly:      { bg:"#F5F0FA", border:"#7B52AB", text:"#4A2A80", badge:"#7B52AB", label:"CHECK DATA"      },
};

const MASLOW_META = {
  food:       { label:"Food & Water",       icon:"🌾", maslow:"Physiological" },
  energy:     { label:"Energy",             icon:"⚡", maslow:"Physiological" },
  housing:    { label:"Housing",            icon:"🏠", maslow:"Safety"        },
  healthcare: { label:"Healthcare",         icon:"🏥", maslow:"Safety"        },
  transport:  { label:"Transport",          icon:"🚌", maslow:"Safety"        },
  social:     { label:"Social & Family",    icon:"👨‍👩‍👧", maslow:"Belonging"    },
  leisure:    { label:"Leisure & Culture",  icon:"🎬", maslow:"Esteem"        },
};

const MASLOW_COLORS = { Physiological:"#0E7C69", Safety:"#1A4F7A", Belonging:"#C47E17", Esteem:"#7B52AB" };

// ── Sub-components ────────────────────────────────────────────────────────────

function LifestyleBar({ score }) {
  const pct = (score / 10) * 100;
  const color = score>=7?"#1A4F7A":score>=5?"#0E7C69":score>=3?"#C47E17":"#B33A2A";
  return (
    <div style={{ margin:"8px 0" }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#6B7F90", marginBottom:4 }}>
        <span>Basic</span><span>Luxury</span>
      </div>
      <div style={{ height:8, background:"#E8EFF5", borderRadius:4, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:4, transition:"width 0.8s ease" }} />
      </div>
      <div style={{ fontSize:12, color, fontWeight:600, marginTop:4 }}>{score.toFixed(1)} / 10</div>
    </div>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:12, padding:"16px 20px", borderTop:`3px solid ${accent||"#1A4F7A"}` }}>
      <div style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"0.08em", color:"#6B7F90", marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:24, fontWeight:600, color:"#0F2336", fontFamily:"'DM Serif Display',serif", lineHeight:1.2 }}>{value}</div>
      {sub && <div style={{ fontSize:12, color:"#6B7F90", marginTop:4 }}>{sub}</div>}
    </div>
  );
}

function CostBar({ label, icon, value, total, maslow, sym, country }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  const color = MASLOW_COLORS[maslow] || "#1A4F7A";
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:14 }}>{icon}</span>
          <span style={{ fontSize:13, color:"#4A6178" }}>{label}</span>
          <span style={{ fontSize:10, padding:"1px 6px", borderRadius:8, background:`${color}18`, color, fontWeight:500 }}>{maslow}</span>
        </div>
        <span style={{ fontSize:13, fontWeight:500, color:"#0F2336" }}>{sym}{fmt(value, country)}</span>
      </div>
      <div style={{ height:5, background:"#EEF3F8", borderRadius:3, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:3, transition:"width 0.8s ease" }} />
      </div>
    </div>
  );
}

function MaslowPyramid({ maslowTierShares, spendingShares, lifestyleScore }) {
  const AX=140, AY=14, BLX=14, BRX=266, BY=214;
  const H = BY - AY;
  const BANDS = 4;
  const BH = H / BANDS;
  const edgeX = (f) => ({ l: AX - f*(AX-BLX), r: AX + f*(BRX-AX) });

  const TIER_DEFS = [
    { key:'Esteem',        label:'Esteem',        sub:'Leisure & Culture',            color:'#7B52AB' },
    { key:'Belonging',     label:'Belonging',      sub:'Social & Family',              color:'#C47E17' },
    { key:'Safety',        label:'Safety',         sub:'Housing · Health · Transport', color:'#0E7C69' },
    { key:'Physiological', label:'Physiological',  sub:'Food · Energy',                color:'#1A4F7A' },
  ];

  const CAT_ORDER = [
    { cat:'food',       label:'Food & Water',  color:'#1A4F7A', tier:'Physiological' },
    { cat:'energy',     label:'Energy',        color:'#1A4F7A', tier:'Physiological' },
    { cat:'housing',    label:'Housing',       color:'#0E7C69', tier:'Safety'        },
    { cat:'healthcare', label:'Healthcare',    color:'#0E7C69', tier:'Safety'        },
    { cat:'transport',  label:'Transport',     color:'#0E7C69', tier:'Safety'        },
    { cat:'mobile',     label:'Mobile/Internet', color:'#0E7C69', tier:'Safety'      },
    { cat:'childcare',  label:'Childcare',     color:'#0E7C69', tier:'Safety'        },
    { cat:'social',     label:'Social',        color:'#C47E17', tier:'Belonging'     },
    { cat:'leisure',    label:'Leisure',       color:'#7B52AB', tier:'Esteem'        },
  ];

  const maxCatShare = Math.max(...CAT_ORDER.map(c => spendingShares[c.cat] || 0));

  return (
    <div>
      {/* Clean Maslow pyramid — label only, no numbers */}
      <svg width="100%" viewBox="0 0 260 220" style={{ display:'block', marginBottom:16 }}>
        {TIER_DEFS.map((tier, i) => {
          const f0 = i / BANDS, f1 = (i+1) / BANDS;
          const y0 = AY + f0*H, y1 = AY + f1*H;
          const {l:l0,r:r0} = edgeX(f0), {l:l1,r:r1} = edgeX(f1);
          const midY = (y0+y1)/2;
          const pts = i===0
            ? `${AX},${AY} ${r1},${y1} ${l1},${y1}`
            : `${l0},${y0} ${r0},${y0} ${r1},${y1} ${l1},${y1}`;
          return (
            <g key={tier.key}>
              <polygon points={pts} fill={tier.color} stroke="white" strokeWidth="2.5"/>
              <text x={AX} y={midY} textAnchor="middle" dominantBaseline="central"
                fill="white" fontSize={i===0?"8":"10"} fontWeight="600"
                fontFamily="'DM Serif Display', Georgia, serif" letterSpacing="0.01em">
                {tier.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
        {CAT_ORDER.map((item, i) => {
          const share = spendingShares[item.cat] || 0;
          const prevTier = i > 0 ? CAT_ORDER[i-1].tier : null;
          const showTierLabel = item.tier !== prevTier;
          return (
            <div key={item.cat}>
              {showTierLabel && (
                <div style={{
                  fontSize:10, fontWeight:500, color:item.color,
                  textTransform:'uppercase', letterSpacing:'0.06em',
                  marginTop:i===0?0:8, marginBottom:4,
                  borderLeft:`2px solid ${item.color}`, paddingLeft:6,
                }}>
                  {item.tier}
                </div>
              )}
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:5 }}>
                <div style={{ fontSize:11, color:'var(--color-text-secondary)', width:76, flexShrink:0 }}>
                  {item.label}
                </div>
                <div style={{ flex:1, height:6, background:'var(--color-background-secondary)', borderRadius:3, overflow:'hidden' }}>
                  <div style={{
                    height:'100%',
                    width: maxCatShare > 0 ? `${(share/maxCatShare)*100}%` : '0%',
                    background: item.color, borderRadius:3, transition:'width 0.6s ease',
                  }}/>
                </div>
                <div style={{ fontSize:11, fontWeight:500, color:'var(--color-text-primary)', width:34, textAlign:'right' }}>
                  {share}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WageComparison({ wages, dwi, sym, country, toUnit, unitLabel }) {
  const convert = toUnit || ((v) => v);
  const lbl = unitLabel || "/mo";
  const max = Math.max(wages.realWageP75, dwi.monthly) * 1.1;
  const bars = [
    { label:"DWI (Need)",  value:dwi.monthly,           color:"#0F2336" },
    { label:"Min Wage",    value:wages.effectiveMinWage, color:"#1A4F7A" },
    { label:"P25 Wage",    value:wages.realWageP25,      color:"#C47E17" },
    { label:"P50 Wage",    value:wages.realWageP50,      color:"#0E7C69" },
    { label:"P75 Wage",    value:wages.realWageP75,      color:"#7B52AB" },
  ];
  return (
    <div style={{ marginTop:8 }}>
      {bars.map(b => (
        <div key={b.label} style={{ marginBottom:10 }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:3 }}>
            <span style={{ color:"#4A6178" }}>{b.label}</span>
            <span style={{ fontWeight:500, color:"#0F2336" }}>{sym}{fmt(convert(b.value), country)}{lbl}</span>
          </div>
          <div style={{ height:10, background:"#EEF3F8", borderRadius:5, overflow:"hidden" }}>
            <div style={{ height:"100%", width:`${(b.value/max)*100}%`, background:b.color, borderRadius:5, transition:"width 0.8s ease" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ResultPanel({ result, t: tProp }) {
  // Fall back to empty object during SSR; Home always passes t
  const t = tProp || {};
  const [unit, setUnit] = useState("monthly");
  const sev = SEVERITY_CONFIG[result.verdict.severity] || SEVERITY_CONFIG.match;
  const sym = SYM[result.country] || "₹";
  const countryInfo = COUNTRIES.find(c => c.value === result.country);

  // Unit-aware converter: takes a monthly value and returns it in the selected unit
  const toUnit = (monthly) => {
    if (unit === "hourly")   return monthly / 208;          // 26 days × 8 hrs
    if (unit === "annually") return monthly * 12;
    return monthly;
  };
  const unitLabel = unit === "hourly" ? "/hr" : unit === "annually" ? "/yr" : "/mo";
  const unitFmt = (monthly) => `${sym}${fmt(toUnit(monthly), result.country)}${unitLabel}`;

  const dwiValue = unitFmt(result.dwi.monthly);
  const hierarchyTier = getHierarchyTier(result);
  const ht = HIERARCHY_TIER[hierarchyTier];

  return (
    <div style={{ animation:"fadeUp 0.4s ease" }}>
      {/* Verdict banner — hierarchy-first */}
      <div style={{ background:ht.bg, border:`1.5px solid ${ht.border}`, borderRadius:14, padding:"20px 24px", marginBottom:24 }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:16 }}>
          <div style={{ width:44, height:44, borderRadius:"50%", background:ht.border, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize:20, color:"#fff", fontWeight:700 }}>
            {hierarchyTier}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:6 }}>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"#fff", background:ht.badge, padding:"3px 12px", borderRadius:20 }}>
                {ht.shortLabel}
              </span>
              <span style={{ fontSize:12, fontWeight:500, color:ht.text }}>{ht.label}</span>
              <span style={{ fontSize:12, color:"#6B7F90" }}>· {countryInfo?.flag} {countryInfo?.label} · {t.familyOf||"Family of"} {result.input.familySize}</span>
            </div>
            <p style={{ fontSize:13, color:ht.text, lineHeight:1.7, marginBottom:6 }}>{ht.description}</p>
            <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.6 }}>{result.verdict.policy}</p>
            {result.wages.informality && (
              <p style={{ fontSize:13, color:"#B33A2A", marginTop:8, fontWeight:500 }}>
                ⚠ Informality detected — prevailing wages appear below the legal minimum
              </p>
            )}
          </div>
          <div style={{ textAlign:"right", flexShrink:0 }}>
            <div style={{ fontSize:11, color:"#6B7F90", marginBottom:2 }}>{t.modelConfidence||"Model confidence"}</div>
            <div style={{ fontSize:20, fontWeight:600, color:ht.text }}>{Math.round(result.verdict.confidence*100)}%</div>
            {result.dataCoverage && (
              <div style={{
                marginTop:6, fontSize:10, fontWeight:600, letterSpacing:"0.06em",
                textTransform:"uppercase", padding:"2px 8px", borderRadius:8,
                background: result.dataCoverage.level==='none' ? "#FEF2F0" : result.dataCoverage.level==='low' ? "#FFF8EC" : result.dataCoverage.level==='high' ? "#F0F9F6" : "#EEF3F8",
                color: result.dataCoverage.level==='none' ? "#B33A2A" : result.dataCoverage.level==='low' ? "#8A5600" : result.dataCoverage.level==='high' ? "#0A5C4D" : "#0F2336",
              }}>
                {result.dataCoverage.level==='none' ? (t.noData||'No data') : result.dataCoverage.level==='low' ? (t.lowData||'Low data') : result.dataCoverage.level==='high' ? (t.goodData||'Good data') : (t.modData||'Moderate data')}
              </div>
            )}
          </div>
        </div>

        {/* Hierarchy priority ladder — always visible */}
        <div style={{ marginTop:16, paddingTop:14, borderTop:`1px solid ${ht.border}30`, display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
          <span style={{ fontSize:11, color:"#6B7F90", marginRight:4 }}>{t.priorityOrder||"Priority order:"}</span>
          {[
            { label:`${t&&t.maslowBasket||"Maslow basket"} ${unitFmt(result.dwi.monthly)}`, active: hierarchyTier === 1 || hierarchyTier === 3, color:"#0F2336" },
            { label:`${t&&t.legalMinShort||"Legal min"} ${unitFmt(result.wages.effectiveMinWage)}`, active: hierarchyTier === 2, color:"#1A4F7A" },
            { label:`${t&&t.prevailingShort||"Prevailing"} ${unitFmt(result.wages.realWageP50)}`, active: false, color:"#6B7F90" },
          ].map((item, i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:4 }}>
              {i > 0 && <span style={{ color:"#9BA8B5", fontSize:12 }}>›</span>}
              <span style={{
                fontSize:11, fontWeight: item.active ? 600 : 400,
                color: item.active ? item.color : "#9BA8B5",
                padding:"2px 8px", borderRadius:12,
                background: item.active ? `${item.color}15` : "transparent",
                border: item.active ? `1px solid ${item.color}40` : "1px solid transparent",
              }}>
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Unit toggle */}
      <div style={{ display:"flex", gap:6, marginBottom:20 }}>
        {["hourly","monthly","annually"].map(u => (
          <button key={u} onClick={()=>setUnit(u)} style={{ padding:"6px 16px", borderRadius:20, border:"1px solid", borderColor:unit===u?"#0F2336":"rgba(15,35,54,0.15)", background:unit===u?"#0F2336":"transparent", color:unit===u?"#fff":"#4A6178", fontSize:13, cursor:"pointer", fontFamily:"inherit", fontWeight:unit===u?500:400, transition:"all 0.2s" }}>
            {u.charAt(0).toUpperCase()+u.slice(1)}
          </button>
        ))}
      </div>

      {/* Stat cards */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))", gap:14, marginBottom:24 }}>
        <StatCard label={t.dwiLabel||"Dignified Cost of Living"} value={dwiValue} sub={t.dwiSub||"Monthly · per earner · after tax"} accent="#0F2336" />
        <StatCard label={t.legalMin||"Legal Minimum Wage"} value={unitFmt(result.wages.effectiveMinWage)} sub={t.legalMinSub||"Statutory floor — state or central"} accent="#1A4F7A" />
        <StatCard label={t.prevailingWage||"Prevailing Wage (P50)"} value={unitFmt(result.wages.realWageP50)} sub={`Range ${sym}${fmt(toUnit(result.wages.realWageP25), result.country)} – ${sym}${fmt(toUnit(result.wages.realWageP75), result.country)}${unitLabel}`} accent="#0E7C69" />
        <div style={{ background:"#fff", border:`2px solid ${ht.border}`, borderRadius:14, padding:"16px 18px" }}>
          <div style={{ fontSize:11, color:"#6B7F90", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Priority Tier</div>
          <div style={{ fontSize:22, fontWeight:700, color:ht.text, marginBottom:4 }}>Tier {hierarchyTier}</div>
          <div style={{ fontSize:11, fontWeight:500, color:ht.badge, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:6 }}>{ht.shortLabel}</div>
          <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.5 }}>
            {hierarchyTier === 1 && (t.operativeFloor1||"Operative floor: Maslow basket")}
            {hierarchyTier === 2 && (t.operativeFloor2||"Operative floor: Legal minimum")}
            {hierarchyTier === 3 && (t.operativeFloor1||"Operative floor: Maslow basket")}
            {hierarchyTier === 4 && (t.operativeFloor4||"Both basket & legal min unmet")}
          </div>
        </div>
        {result.dataCoverage && result.dataCoverage.level !== 'high' && (
          <div style={{ marginTop:10, padding:"8px 12px", background:"rgba(0,0,0,0.06)", borderRadius:8, fontSize:12, color:ht.text, lineHeight:1.5 }}>
            <strong>Data coverage — {result.dataCoverage.level}:</strong> {result.dataCoverage.note}
            {result.dataCoverage.level === 'none' && " Confidence has been adjusted to 15% to reflect the absence of regional data."}
            {result.dataCoverage.level === 'low' && ` Confidence adjusted to ${Math.round(result.verdict.confidence*100)}% from model base.`}
          </div>
        )}
      </div>

      {/* Household normalisation note */}
      {result.householdNorm && (
        <div style={{ margin:"0 0 10px", padding:"10px 14px", background:"#EEF3F8", borderRadius:8, fontSize:11, color:"#4A6178", lineHeight:1.8 }}>
          <strong style={{ color:"#0F2336" }}>This is a diagnostic benchmark, not a family-size wage formula.</strong>{" "}
          Employers pay one wage to one person — family size does not change what an employer owes.
          The Dignified Cost of Living shown is the industry and region estimate for a reference household of {result.householdNorm.familySize}.
          The family size slider is a research tool: it shows NGOs, policymakers, and workers
          how the dignity gap shifts with household composition — revealing where wage inadequacy
          hurts most. It is not a recommendation that employers pay more for larger families.
        </div>
      )}

      {/* Take-home / pre-tax clarification */}
      <div style={{ margin:"0 0 12px", padding:"9px 14px", background:"#F0F9F6", borderRadius:8 }}>
        <div style={{ fontSize:11, color:"#0A5C4D", lineHeight:1.7 }}>
          <strong>{t.takeHomeNote||"Take-home wage."}</strong>{" "}
          The Dignified Cost of Living shown is the estimated monthly spend needed in this industry and region after statutory deductions
          (PF, ESIC, tax where applicable). It reflects the actual cost of living — food, housing, energy, healthcare,
          transport, social participation, and leisure. The gross CTC an employer must pay will be higher once
          employer-side payroll contributions are added.
        </div>
      </div>

      {/* Tier 2 explanation — legal min exceeds basket */}
      {hierarchyTier === 2 && (
        <div style={{ marginBottom:20, padding:"14px 18px", background:"#EEF6FF", border:"1px solid #B5D4F4", borderRadius:12, display:"flex", gap:12, alignItems:"flex-start" }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:"#1A4F7A", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>2</div>
          <div>
            <div style={{ fontSize:13, fontWeight:500, color:"#0C447C", marginBottom:4 }}>
              Tier 2 — Law Protecting: why the Dignified Living Cost equals the Legal Minimum
            </div>
            <div style={{ fontSize:12, color:"#185FA5", lineHeight:1.7 }}>
              The Maslow basket for a <strong>{result.lifestyle.tier.toLowerCase()}-tier</strong> worker
              here computes to <strong>{unitFmt(result.costBasket.totalWithBuffer)}</strong>.
              The legal minimum wage (<strong>{unitFmt(result.wages.effectiveMinWage)}</strong>) already
              exceeds this — so the DWI floors at the statutory level. The law is doing its job:
              the legislature has mandated more than bare needs require at this tier.
              The operative floor is the <strong>legal minimum</strong>, not the Maslow basket.
            </div>
          </div>
        </div>
      )}

      {/* Tier 3 explanation — basket is operative floor, market falls short */}
      {hierarchyTier === 3 && (
        <div style={{ marginBottom:20, padding:"14px 18px", background:"#FFF8EC", border:"1px solid #F0C070", borderRadius:12, display:"flex", gap:12, alignItems:"flex-start" }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:"#C47E17", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>3</div>
          <div>
            <div style={{ fontSize:13, fontWeight:500, color:"#8A5600", marginBottom:4 }}>
              Tier 3 — Basket Minimum: the Maslow basket is the operative floor
            </div>
            <div style={{ fontSize:12, color:"#8A5600", lineHeight:1.7 }}>
              Prevailing wages (<strong>{unitFmt(result.wages.realWageP50)}</strong>) fall below
              the dignity basket (<strong>{unitFmt(result.costBasket.totalWithBuffer)}</strong>).
              The Maslow basket is the preferred minimum — workers cannot meet their full needs
              at the prevailing rate. Even if the legal minimum is being paid, it is not sufficient
              for dignity at this lifestyle tier and location.
            </div>
          </div>
        </div>
      )}

      {/* Detail panels */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
        <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px" }}>
          <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom:4 }}>Cost Breakdown</div>
          <div style={{ fontSize:12, color:"#6B7F90", marginBottom:16 }}>Family of {result.input.familySize} · {countryInfo?.currency} · shown {unit}</div>
          {Object.entries(MASLOW_META).map(([key, meta]) => (
            <CostBar key={key} label={meta.label} icon={meta.icon}
              value={toUnit(result.costBasket[key])}
              total={toUnit(result.costBasket.totalWithBuffer)}
              maslow={meta.maslow} sym={sym} country={result.country} />
          ))}
          <div style={{ marginTop:12, paddingTop:12, borderTop:"1px solid rgba(15,35,54,0.1)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontSize:13, color:"#4A6178" }}>Maslow basket + 15% buffer</span>
            <span style={{ fontSize:15, fontWeight:700, color:"#0F2336" }}>{unitFmt(result.costBasket.totalWithBuffer)}</span>
          </div>

        </div>

        <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px" }}>
          <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom:4 }}>Maslow Pyramid</div>
          <div style={{ fontSize:12, color:"#6B7F90", marginBottom:16 }}>
            Spending distribution across needs hierarchy · {result.lifestyle.tier} tier worker
          </div>
          <MaslowPyramid
            maslowTierShares={result.maslowTierShares}
            spendingShares={result.spendingShares}
            lifestyleScore={result.lifestyle.score}
          />

          <div style={{ marginTop:16, padding:"12px 16px", background:"#F7F9FB", borderRadius:10 }}>
            <div style={{ fontSize:12, color:"#6B7F90", marginBottom:6 }}>Pyramid interpretation</div>
            <div style={{ fontSize:12, color:"#0F2336", lineHeight:1.6 }}>
              {result.lifestyle.score < 4
                ? `At lifestyle score ${result.lifestyle.score.toFixed(1)}, physiological needs dominate — ${result.maslowTierShares.Physiological}% of spending is on food and energy. The pyramid is short and wide.`
                : result.lifestyle.score >= 7
                ? `At lifestyle score ${result.lifestyle.score.toFixed(1)}, the pyramid is tall. Esteem spending (leisure) takes ${result.maslowTierShares.Esteem}% — a larger share than for lower-income workers.`
                : `At lifestyle score ${result.lifestyle.score.toFixed(1)}, spending is balanced across tiers. Safety needs (${result.maslowTierShares.Safety}%) are the largest single category.`
              }
            </div>
          </div>
        </div>
      </div>

      {/* Wage comparison — full width below pyramid + basket */}
      <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px", marginTop:20 }}>
        <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom:4 }}>Wage comparison</div>
        <div style={{ fontSize:12, color:"#6B7F90", marginBottom:16 }}>{countryInfo?.currency} shown {unit} — dignity need vs market reality</div>
        <WageComparison wages={result.wages} dwi={result.dwi} sym={sym} country={result.country} toUnit={toUnit} unitLabel={unitLabel} />
        <div style={{ marginTop:16, display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
          <div style={{ padding:"10px 12px", background:"#F7F9FB", borderRadius:8 }}>
            <div style={{ fontSize:11, color:"#6B7F90" }}>Real / basket ratio</div>
            <div style={{ fontSize:18, fontWeight:600, color:"#0F2336" }}>{result.wages.ratio.toFixed(2)}×</div>
            <div style={{ fontSize:11, color:"#6B7F90" }}>healthy: 0.85 – 1.5</div>
          </div>
          <div style={{ padding:"10px 12px", background:"#F7F9FB", borderRadius:8 }}>
            <div style={{ fontSize:11, color:"#6B7F90" }}>Basket + 15% buffer</div>
            <div style={{ fontSize:18, fontWeight:600, color:"#0F2336" }}>{unitFmt(result.costBasket.totalWithBuffer)}</div>
            <div style={{ fontSize:11, color:"#6B7F90" }}>Maslow-computed need</div>
          </div>
          <div style={{ padding:"10px 12px", background:"#F7F9FB", borderRadius:8 }}>
            <div style={{ fontSize:11, color:"#6B7F90" }}>Dignified Cost of Living</div>
            <div style={{ fontSize:18, fontWeight:600, color:"#0F2336" }}>{dwiValue}</div>
            <div style={{ fontSize:11, color:"#6B7F90" }}>max(basket, legal min)</div>
          </div>
        </div>
      </div>

      {/* Code on Wages 2019 compliance notes — shown when relevant */}
      {(result.wages.isPieceRate || result.wages.ctcDistortionRisk || result.wages.overtimeRisk) && (
        <div style={{ marginTop:16, background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"16px 20px" }}>
          <div style={{ fontSize:12, fontWeight:500, color:"#0F2336", marginBottom:10 }}>
            Code on Wages 2019 — compliance notes for this industry
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {result.wages.isPieceRate && (
              <div style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"8px 12px", background:"#FFF8EC", borderRadius:8, borderLeft:"3px solid #C47E17" }}>
                <div style={{ fontSize:11, color:"#8A5600", lineHeight:1.6 }}>
                  <strong>Piece-rate industry.</strong> Workers are paid per unit produced, not per day. Under Code on Wages 2019 Section 12, they must receive at least the time-rate minimum — but enforcement is weak in informal piece-rate work. Prevailing wages shown may reflect actual piece-rate earnings which can fall below the daily legal minimum.
                </div>
              </div>
            )}
            {result.wages.ctcDistortionRisk && (
              <div style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"8px 12px", background:"#EEF6FF", borderRadius:8, borderLeft:"3px solid #1A4F7A" }}>
                <div style={{ fontSize:11, color:"#0C447C", lineHeight:1.6 }}>
                  <strong>CTC structure risk.</strong> In formally structured compensation packages (common in IT, finance, and pharma), employers may structure salaries with high allowances to reduce PF and gratuity liabilities. Under Code on Wages 2019 Section 2, statutory "wages" (basic + dearness allowance) must form at least 50% of total CTC. The gross market wage shown may overstate effective purchasing power by 30–50% for workers in such arrangements.
                </div>
              </div>
            )}
            {result.wages.overtimeRisk && (
              <div style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"8px 12px", background:"#F0F9F6", borderRadius:8, borderLeft:"3px solid #0E7C69" }}>
                <div style={{ fontSize:11, color:"#0A5C4D", lineHeight:1.6 }}>
                  <strong>Overtime risk.</strong> This industry commonly involves working hours exceeding 8 hours/day. Under Code on Wages 2019 Section 14, overtime must be paid at twice the normal rate. Unpaid or underpaid overtime effectively reduces the hourly wage below the legal minimum. The DWI hourly rate shown assumes a standard 208-hour month (26 days × 8 hours).
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline result disclaimer */}
      <div style={{ marginTop:16, padding:"10px 14px", background:"#F7F9FB", borderRadius:8 }}>
        <div style={{ fontSize:10, color:"#9BA8B5", lineHeight:1.7 }}>
          <strong style={{ color:"#6B7F90" }}>{t.forRefOnly||"For reference only."}</strong>{" "}
          {t.forRefBody||'This result is produced by a scientific model and does not constitute a legally binding wage rate, government notification, or legal advice. Always refer to official government notifications for statutory minimum wages applicable in your jurisdiction.'}
        </div>
      </div>

      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [lang,     setLang]     = useState("en");
  const [country,  setCountry]  = useState("IN");
  const [industry, setIndustry] = useState("");
  const [region,   setRegion]   = useState("");
  const [family,   setFamily]   = useState("3");
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState(null);
  const [error,    setError]    = useState("");

  const T = {
    en: {
      calculate: "Calculate",
      calcSub: `Select an industry and region to estimate the cost of a dignified life · Country:`,
      industry: "Industry", region_in: "State", region_bd: "Division", region_vn: "Province / City",
      familySize: "Family Size", people: "people", person: "person", ankerRef: "Anker reference",
      slideHint: "↕ Slide to update results",
      calcBtn: "Estimate Cost of Dignified Living →", calcBtnLoading: "Computing…",
      methodology: "Methodology", whyItMatters: "Why It Matters",
      dwiLabel: "Dignified Cost of Living", dwiSub: "Monthly · per earner · after tax",
      legalMin: "Legal Minimum Wage", legalMinSub: "Statutory floor — state or central",
      prevailingWage: "Prevailing Wage (P50)", priorityTier: "Priority Tier",
      unitHourly: "hourly", unitMonthly: "monthly", unitAnnually: "annually",
      takeHomeNote: "Take-home wage.",
      takeHomeBody: "The Dignified Cost of Living shown is the estimated monthly spend a person in this industry and region needs after statutory deductions to cover all Maslow-tier needs.",
      forRefOnly: "For reference only.",
      forRefBody: "This result is produced by a scientific model and does not constitute a legally binding wage rate.",
      selectIndustry: "Select industry…",
      kg_pro: "Knowledge & Professional", svc_mid: "Services & Mid-tier", inf_pri: "Informal & Primary",
      langLabel: "EN",
      maslowBasket: "Maslow basket", legalMinShort: "Legal min", prevailingShort: "Prevailing",
      ladderNote: "Maslow basket is the normative ideal; legal minimum is the statutory floor; prevailing wage is the diagnostic",
      priorityOrderLabel: "Priority order:":
      // Result panel
      operativeFloor1: "Operative floor: Maslow basket",
      operativeFloor2: "Operative floor: Legal minimum",
      operativeFloor4: "Both basket & legal min unmet",
      modelConfidence: "Model confidence",
      priorityOrder: "Priority order:",
      informality: "⚠ Informality detected — prevailing wages appear below the legal minimum",
      noData: "No data", lowData: "Low data", goodData: "Good data", modData: "Moderate data",
      dataLevel_none: "This industry does not typically operate in this region — results are estimates only.",
      dataLevel_low: "Limited data available for this industry-region combination — treat with caution.",
      dataLevel_medium: "Moderate data coverage — estimate derived from regional analogues.",
      dataLevel_high: "Good data coverage for this industry-region combination.",
      dataCovTitle: "Data coverage —",
      adjConf: "Confidence adjusted to",
      fromBase: "from model base.",
      familyOf: "Family of",
      // Tier labels
      tier1short: "DIGNITY MET", tier1label: "Tier 1 — Dignity Met",
      tier2short: "LAW PROTECTING", tier2label: "Tier 2 — Law Protecting",
      tier3short: "BASKET MINIMUM", tier3label: "Tier 3 — Basket Minimum",
      tier4short: "DIGNITY CRISIS", tier4label: "Tier 4 — Dignity Crisis",
      // Region groups
      rg_metro: "Major Cities / Urban", rg_tier1: "Tier 1 Cities & States",
      rg_tier2: "Tier 2 Cities & States", rg_tier3: "Rural / Tier 3",
      // Tier guide section
      tierGuideTitle: {t.tierGuideTitle||"Understanding the Priority Tiers"},
      tierGuideDesc: "Dignity Index uses a three-way comparison between the Maslow cost basket, the legal minimum wage, and the prevailing market wage to classify every result into one of four priority tiers.",
      // Tier guide cards
      t1headline: "Maslow basket is the operative floor",
      t1rule: "Prevailing wage ≥ Dignified Living Cost",
      t1meaning: "Employers are paying at or above the dignity standard. Workers can meet all needs at their lifestyle tier.",
      t1action: "No intervention required. Monitor for drift.",
      t1example: "IT / Software · Bangalore",
      t2headline: "Legal minimum is the operative floor",
      t2rule: "Legal min ≥ Maslow basket",
      t2meaning: "The law requires more than the dignity basket — workers are legally protected at this location and industry.",
      t2action: "Ensure legal minimum is actually enforced and paid.",
      t2example: "Plantations · Himachal Pradesh",
      t3headline: "Maslow basket is the operative floor",
      t3rule: "Maslow basket > Prevailing wage",
      t3meaning: "Workers are not reaching the dignity standard. The DWI basket is higher than what they typically earn.",
      t3action: "Advocate for wages at or above the estimated dignified living cost.",
      t3example: "Textiles / RMG · Dhaka",
      t4headline: "Both basket and legal min are unmet",
      t4rule: "Prevailing wage < Dignified Cost AND < Legal min",
      t4meaning: "The most critical outcome. Workers earn below both the dignity wage and the legal minimum — enforcement failure and wage inadequacy coexist.",
      t4action: "Urgent: legal enforcement AND wage reform needed.",
      t4example: "Agriculture · Uttar Pradesh",
      // Methodology section
      howItWorks: "How It Works",
      methodologyH2: "Methodology",
      methodologyIntro: "Dignity Index uses a three-stage scientific model to estimate what a dignified life actually costs — industry by industry, region by region. Rather than starting from wages (what people are paid), it starts from needs (what people must spend) and works backward to what income is required to meet those needs. It is normative — grounded in Maslow's hierarchy of human needs — rather than descriptive. Unlike methodologies that calibrate against observed household spending (which encodes deprivation as the target), the DWI asks what workers should spend to meet their needs at their lifestyle level.",
      s01title: "Industry Lifestyle Classification",
      s01body: "Every industry is assigned a lifestyle score (1–10) reflecting the typical standard of living and spending capacity of workers in that sector. A brick kiln worker and a software engineer require fundamentally different cost baskets — not just scaled-up amounts, but different proportions across Maslow's tiers. This score also determines whether childcare is included as a direct cost: below L=4.0 (Basic tier — agriculture, construction, informal labour), childcare is not a market expense, as children are typically cared for by family or on-site. Above L=4.0, a graduated childcare cost is added.",
      s02title: "Maslow Cost Estimation",
      s02body: "Nine spending categories are computed and mapped to Maslow's hierarchy: food, energy, housing, healthcare, transport, and mobile/internet (Safety tier); social participation (Belonging); and leisure (Esteem). Childcare is added for Middle and higher lifestyle tiers when children are present in the household. Each category is amplified by a lifestyle-specific function — higher-order needs scale more steeply than physiological needs, consistent with Engel's Law. The total household basket is then divided by the estimated number of earners per household (1.0 for Basic tier, 1.2 for Middle, 1.5 for Upper-Middle/Luxury) to derive the per-earner cost of dignified living — the amount one earning member needs to bring home to meet the household's needs.",
      s03title: "Grounding & Verdict",
      s03body: "The per-worker cost basket is compared against real prevailing wages (P25, P50, P75) and the applicable legal minimum wage to produce a Priority Tier verdict (1–4). A novel dignity crisis detection mechanism uses the lifestyle score as a discriminating feature to distinguish structural wage exploitation in informal sectors from model overestimation — preventing the systematic understatement of wage gaps for the most vulnerable workers. A separate informality flag is raised when prevailing wages fall below 75% of the legal minimum, indicating both a dignity gap and an enforcement failure.",
      interpretH3: "How to Interpret Results",
      interpretDesc: "Every result shows five outputs: the Dignified Cost of Living (per-earner monthly estimate), the Legal Minimum Wage (statutory floor), the Prevailing Market Wage (P25/P50/P75), a Priority Tier (1–4), and a model confidence score adjusted for data coverage. The household note shows how total family cost is divided by estimated earners to reach the per-person figure.",
      importantNote: "Important:",
      interpretNote: "The Dignified Cost of Living is a per-earner, post-tax monthly figure — what one earning member must actually receive to cover the household's needs at their lifestyle level. It is not a gross CTC. Employers should add ~24% for employer-side PF (12%) and ESIC (3.25%) plus applicable income tax to arrive at the gross CTC. Results are for independent reference only and do not constitute a legal wage recommendation.",
      dataSourcesH3: "Data Sources",
      dataSourcesDesc: "DWI cost baskets are calibrated from authoritative national data sources (Labour Bureau, ASI, Numbeo, BBS, GSO) and validated against the Anker Methodology living wage benchmarks published by the Global Living Wage Coalition. The model is informed by the MIT Living Wage Institute's 2026 Technical Documentation framework for cost component selection. Minimum wage floors are sourced from official government notifications and updated biannually following Central Government VDA revision cycles (April and October).",
      methodValidated: "Methodology validated against Anker & Anker (2017) Global Living Wage Coalition benchmarks",
      // Legal disclaimer
      legalDisclaimerTitle: "Legal Disclaimer.",
      legalDisclaimerBody: "The Dignity Index (DWI) is the output of an independent scientific model based on Maslow's hierarchy of human needs, publicly available wage data, and cost-of-living indices. It does not constitute legal advice, a government-approved wage recommendation, or a statutory minimum wage notification under the Code on Wages, 2019 or any other legislation applicable in India, Bangladesh, Vietnam, or any other jurisdiction. Results are provided for reference and research purposes only and should not be used as the sole basis for setting, contesting, or adjudicating wages. Employers and workers should refer to official government notifications issued by the relevant labour authorities for legally binding wage rates. For India: refer to notifications issued by the Chief Labour Commissioner (Central) and the respective State Labour Departments. This platform is not affiliated with any government body.",
      // Footer
      footerCredit: "Dignity Index · Built by Priyank Mohan · Patent Pending",
    },
    hi: {
      calculate: "गणना करें",
      calcSub: `उद्योग और क्षेत्र चुनें · गरिमापूर्ण जीवन की लागत · देश:`,
      industry: "उद्योग", region_in: "राज्य", region_bd: "विभाग", region_vn: "प्रांत / शहर",
      familySize: "परिवार का आकार", people: "लोग", person: "व्यक्ति", ankerRef: "अंकर संदर्भ",
      slideHint: "↕ परिणाम अपडेट करने के लिए स्लाइड करें",
      calcBtn: "गरिमापूर्ण जीवन की लागत जानें →", calcBtnLoading: "गणना हो रही है…",
      methodology: "पद्धति", whyItMatters: "यह क्यों मायने रखता है",
      dwiLabel: "गरिमापूर्ण जीवन लागत", dwiSub: "मासिक · प्रति कमाने वाला · कर के बाद",
      legalMin: "कानूनी न्यूनतम वेतन", legalMinSub: "वैधानिक न्यूनतम — राज्य या केंद्र",
      prevailingWage: "प्रचलित वेतन (P50)", priorityTier: "प्राथमिकता स्तर",
      unitHourly: "प्रति घंटा", unitMonthly: "प्रति माह", unitAnnually: "प्रति वर्ष",
      takeHomeNote: "हाथ में वेतन।",
      takeHomeBody: "दिखाया गया गरिमा वेतन वह अनुमानित शुद्ध राशि है जो एक मज़दूर को वैधानिक कटौती (PF, ESIC, लागू कर) के बाद प्राप्त होनी चाहिए। यह जीवन-यापन की वास्तविक लागत को दर्शाता है — भोजन, आवास, ऊर्जा, स्वास्थ्य सेवा, परिवहन, सामाजिक भागीदारी और अवकाश। नियोक्ता का CTC इससे अधिक होगा।",
      forRefOnly: "केवल संदर्भ के लिए।",
      forRefBody: "यह परिणाम एक वैज्ञानिक मॉडल द्वारा तैयार किया गया है और यह कानूनी रूप से बाध्यकारी वेतन दर, सरकारी अधिसूचना या कानूनी सलाह नहीं है। अपने क्षेत्र में लागू वैधानिक न्यूनतम वेतन के लिए सरकारी अधिसूचनाओं का संदर्भ लें।",
      selectIndustry: "उद्योग चुनें…",
      kg_pro: "ज्ञान और पेशेवर", svc_mid: "सेवाएं और मध्य-स्तर", inf_pri: "अनौपचारिक और प्राथमिक",
      langLabel: "हिं",
      maslowBasket: "मास्लो टोकरी", legalMinShort: "कानूनी न्यूनतम", prevailingShort: "प्रचलित",
      ladderNote: "मास्लो टोकरी आदर्श मानक है; कानूनी न्यूनतम वैधानिक न्यूनतम है; प्रचलित वेतन निदान है",
      tierGuideTitle: "प्राथमिकता स्तरों को समझें",
      priorityOrderLabel: "प्राथमिकता क्रम:",
      // Result panel
      operativeFloor1: "प्रभावी न्यूनतम: मास्लो टोकरी",
      operativeFloor2: "प्रभावी न्यूनतम: कानूनी न्यूनतम",
      operativeFloor4: "टोकरी और कानूनी न्यूनतम — दोनों अपूर्ण",
      modelConfidence: "मॉडल विश्वास",
      priorityOrder: "प्राथमिकता क्रम:",
      informality: "⚠ अनौपचारिकता पाई गई — प्रचलित वेतन कानूनी न्यूनतम से कम प्रतीत होता है",
      noData: "कोई डेटा नहीं", lowData: "कम डेटा", goodData: "अच्छा डेटा", modData: "मध्यम डेटा",
      dataLevel_none: "यह उद्योग इस क्षेत्र में सामान्यतः नहीं पाया जाता — परिणाम केवल अनुमानित हैं।",
      dataLevel_low: "इस उद्योग-क्षेत्र के लिए सीमित डेटा उपलब्ध है — सावधानी से उपयोग करें।",
      dataLevel_medium: "मध्यम डेटा कवरेज — क्षेत्रीय समकक्षों से अनुमान।",
      dataLevel_high: "इस उद्योग-क्षेत्र के लिए अच्छा डेटा कवरेज।",
      dataCovTitle: "डेटा कवरेज —",
      adjConf: "विश्वास समायोजित:",
      fromBase: "मॉडल आधार से।",
      familyOf: "परिवार में",
      // Tier labels
      tier1short: "गरिमा प्राप्त", tier1label: "स्तर 1 — गरिमा प्राप्त",
      tier2short: "कानून सुरक्षित", tier2label: "स्तर 2 — कानून सुरक्षित",
      tier3short: "टोकरी न्यूनतम", tier3label: "स्तर 3 — टोकरी न्यूनतम",
      tier4short: "गरिमा संकट", tier4label: "स्तर 4 — गरिमा संकट",
      // Region groups
      rg_metro: "प्रमुख शहर / शहरी", rg_tier1: "टियर 1 शहर और राज्य",
      rg_tier2: "टियर 2 शहर और राज्य", rg_tier3: "ग्रामीण / टियर 3",
      // Tier guide section
      tierGuideTitle: "प्राथमिकता स्तरों को समझें",
      tierGuideDesc: "गरिमा वेतन सूचकांक मास्लो टोकरी, कानूनी न्यूनतम वेतन और प्रचलित बाजार वेतन के बीच तीन-तरफा तुलना का उपयोग करता है।",
      // Tier guide cards
      t1headline: "मास्लो टोकरी प्रभावी न्यूनतम है",
      t1rule: "प्रचलित वेतन ≥ DWI टोकरी",
      t1meaning: "नियोक्ता गरिमा मानक पर या उससे ऊपर भुगतान कर रहे हैं।",
      t1action: "कोई हस्तक्षेप आवश्यक नहीं। परिवर्तन पर नज़र रखें।",
      t1example: "IT / सॉफ्टवेयर · बेंगलुरु",
      t2headline: "कानूनी न्यूनतम प्रभावी न्यूनतम है",
      t2rule: "कानूनी न्यूनतम ≥ मास्लो टोकरी",
      t2meaning: "कानून गरिमा टोकरी से अधिक की मांग करता है — श्रमिक कानूनी रूप से सुरक्षित हैं।",
      t2action: "सुनिश्चित करें कि कानूनी न्यूनतम वास्तव में लागू और भुगतान किया जा रहा है।",
      t2example: "बागान · हिमाचल प्रदेश",
      t3headline: "मास्लो टोकरी प्रभावी न्यूनतम है",
      t3rule: "मास्लो टोकरी > प्रचलित वेतन",
      t3meaning: "श्रमिक गरिमा मानक तक नहीं पहुंच रहे।",
      t3action: "DWI टोकरी पर या उससे ऊपर वेतन के लिए वकालत करें।",
      t3example: "वस्त्र / RMG · ढाका",
      t4headline: "टोकरी और कानूनी न्यूनतम — दोनों अपूर्ण",
      t4rule: "प्रचलित वेतन < DWI और < कानूनी न्यूनतम",
      t4meaning: "सबसे गंभीर स्थिति। श्रमिक गरिमा वेतन और कानूनी न्यूनतम दोनों से नीचे कमाते हैं।",
      t4action: "अत्यावश्यक: कानूनी प्रवर्तन और वेतन सुधार दोनों आवश्यक।",
      t4example: "कृषि · उत्तर प्रदेश",
      // Methodology section
      howItWorks: "यह कैसे काम करता है",
      methodologyH2: "पद्धति",
      methodologyIntro: "गरिमा वेतन सूचकांक एक तीन-चरणीय वैज्ञानिक मॉडल है जो प्रति-कर्मचारी टेक-होम वेतन का अनुमान लगाता है — जो गरिमा के साथ जीने के लिए आवश्यक है। यह मास्लो की मानवीय आवश्यकताओं के पदानुक्रम पर आधारित एक आदर्शात्मक मानक है, न कि केवल घरेलू व्यय डेटा पर।",
      s01title: "उद्योग जीवनशैली वर्गीकरण",
      s01body: "प्रत्येक उद्योग को 1-10 के पैमाने पर एक जीवनशैली स्कोर दिया जाता है। L<4.0 (बुनियादी स्तर — कृषि, निर्माण, ईंट भट्ठा) पर बाल देखभाल कोई सीधी नकद लागत नहीं है। L≥4.0 पर, परिवार में बच्चों की उपस्थिति में बाल देखभाल लागत जोड़ी जाती है।",
      s02title: "मास्लो लागत अनुमान",
      s02body: "नौ व्यय श्रेणियां — भोजन, ऊर्जा, आवास, स्वास्थ्य सेवा, परिवहन, मोबाइल/इंटरनेट, बाल देखभाल (जहां लागू हो), सामाजिक भागीदारी और अवकाश — मास्लो के पदानुक्रम से जोड़ी जाती हैं। कुल घरेलू लागत को प्रति-घर कमाने वाले सदस्यों की अनुमानित संख्या से विभाजित किया जाता है।",
      s03title: "आधार और निर्णय",
      s03body: "प्रति-कर्मचारी लागत की तुलना प्रचलित वेतन और कानूनी न्यूनतम वेतन से की जाती है। एक विशेष तंत्र अनौपचारिक क्षेत्रों में संरचनात्मक शोषण को लागत अधिक-अनुमान से अलग करता है — ताकि सबसे कमज़ोर श्रमिकों के वेतन अंतर को कम न आंका जाए।",
      interpretH3: "परिणामों की व्याख्या कैसे करें",
      interpretDesc: "प्रत्येक DWI परिणाम में पाँच मुख्य आउटपुट हैं: गरिमा वेतन (प्रति-कर्मचारी टेक-होम), कानूनी न्यूनतम वेतन, प्रचलित बाजार वेतन (P25/P50/P75), प्राथमिकता स्तर (1–4), और डेटा कवरेज के अनुसार मॉडल विश्वास स्कोर।",
      importantNote: "महत्वपूर्ण:",
      interpretNote: "गरिमा वेतन एक प्रति-कर्मचारी टेक-होम (शुद्ध) राशि है — जो परिवार को सहारा देने के लिए एक कमाने वाले को वैधानिक कटौती के बाद मिलनी चाहिए। यह सकल CTC नहीं है। नियोक्ताओं को PF (12%), ESIC (3.25%) और लागू आयकर जोड़कर सकल CTC निर्धारित करनी चाहिए।",
      dataSourcesH3: "डेटा स्रोत",
      dataSourcesDesc: "DWI अनुमान श्रम ब्यूरो, ASI, BBS, GSO और Numbeo के आधिकारिक डेटा पर आधारित हैं और वैश्विक जीवित वेतन गठबंधन के अंकर पद्धति बेंचमार्क के विरुद्ध मान्य हैं। न्यूनतम वेतन सीमाएं सरकारी अधिसूचनाओं से ली गई हैं और VDA संशोधन चक्रों के अनुसार अपडेट की जाती हैं।",
      methodValidated: "अंकर और अंकर (2017) वैश्विक जीवित वेतन गठबंधन बेंचमार्क के विरुद्ध मान्य",
      // Legal disclaimer
      legalDisclaimerTitle: "कानूनी अस्वीकरण।",
      legalDisclaimerBody: "गरिमा वेतन सूचकांक (DWI) एक स्वतंत्र वैज्ञानिक मॉडल का परिणाम है। यह कानूनी सलाह, सरकार द्वारा अनुमोदित वेतन सिफारिश, या भारत, बांग्लादेश, वियतनाम या किसी अन्य क्षेत्राधिकार में लागू किसी भी कानून के तहत वैधानिक न्यूनतम वेतन अधिसूचना का गठन नहीं करता है। परिणाम केवल संदर्भ और शोध उद्देश्यों के लिए प्रदान किए जाते हैं।",
      // Footer
      footerCredit: "गरिमा सूचकांक · निर्मित: प्रियंक मोहन · पेटेंट लंबित",
    },
  };
  const t = T[lang];

  // Reset region when country changes

  // Hindi labels for industries and regions
  const IND_HI = {
    IT_Software:"आईटी / सॉफ्टवेयर", Finance_Banking:"वित्त और बैंकिंग",
    Legal_Consulting:"कानूनी और परामर्श", Ecommerce:"ई-कॉमर्स",
    Media_Entertainment:"मीडिया और मनोरंजन", Pharmaceuticals:"फार्मास्यूटिकल्स",
    Healthcare_Private:"स्वास्थ्य सेवा (निजी)", Government_PSU:"सरकार / सार्वजनिक क्षेत्र",
    Education_Private:"शिक्षा (निजी)", Manufacturing_Heavy:"विनिर्माण (भारी)",
    Electronics_Assembly:"इलेक्ट्रॉनिक्स असेंबली", Mining:"खनन",
    Retail_Trade:"खुदरा और व्यापार", Transport_Logistics:"परिवहन और लॉजिस्टिक्स",
    Hospitality:"आतिथ्य और खाद्य सेवाएं", Manufacturing_Light:"विनिर्माण (हल्का)",
    Construction:"निर्माण", Textiles_Garment:"वस्त्र और परिधान",
    Footwear_Leather:"जूते और चमड़ा", Pottery_Handicraft:"मिट्टी के बर्तन और हस्तशिल्प",
    Plantations:"बागान (चाय/कॉफी)", Agriculture:"कृषि और खेती",
    Aquaculture_Seafood:"जलकृषि और समुद्री भोजन", Domestic_Workers:"घरेलू कामगार",
    Brick_Kiln:"ईंट भट्ठा", Salt_Farming:"नमक खेती",
    Beedi_Manufacturing:"बीड़ी निर्माण", Gems_Jewellery:"रत्न और आभूषण",
    Security_Services:"सुरक्षा सेवाएं", Auto_Components:"ऑटो कंपोनेंट्स",
    Fisheries:"मत्स्य पालन",
  };

  const REG_HI = {
    // India states
    Delhi:"दिल्ली", Maharashtra:"महाराष्ट्र", Karnataka:"कर्नाटक",
    Tamil_Nadu:"तमिल नाडु", Telangana:"तेलंगाना", Gujarat:"गुजरात",
    Haryana:"हरियाणा", Punjab:"पंजाब", Kerala:"केरल",
    Andhra_Pradesh:"आंध्र प्रदेश", West_Bengal:"पश्चिम बंगाल",
    Rajasthan:"राजस्थान", Uttar_Pradesh:"उत्तर प्रदेश",
    Madhya_Pradesh:"मध्य प्रदेश", Bihar:"बिहार",
    Odisha:"ओडिशा", Assam:"असम", Jharkhand:"झारखंड",
    Chhattisgarh:"छत्तीसगढ़", Uttarakhand:"उत्तराखंड",
    Goa:"गोवा", Himachal_Pradesh:"हिमाचल प्रदेश",
    Jammu_Kashmir:"जम्मू और कश्मीर", Ladakh:"लद्दाख",
    Puducherry:"पुडुचेरी", Chandigarh:"चंडीगढ़",
    Andaman_Nicobar:"अंडमान और निकोबार",
    Rural_UP:"ग्रामीण उत्तर प्रदेश", Rural_Bihar:"ग्रामीण बिहार",
    Rural_Rajasthan:"ग्रामीण राजस्थान", Rural_Gujarat:"ग्रामीण गुजरात",
    Rural_MP:"ग्रामीण मध्य प्रदेश", Rural_Odisha:"ग्रामीण ओडिशा",
    Rural_Assam:"ग्रामीण असम", Rural_WB:"ग्रामीण पश्चिम बंगाल",
    Rural_Maharashtra:"ग्रामीण महाराष्ट्र", Rural_Karnataka:"ग्रामीण कर्नाटक",
    Rural_TN:"ग्रामीण तमिल नाडु", Rural_AP:"ग्रामीण आंध्र प्रदेश",
    Rural_Jharkhand:"ग्रामीण झारखंड",
    // Bangladesh divisions
    Dhaka:"ढाका", Chittagong:"चटगांव", Sylhet:"सिलहट",
    Rajshahi:"राजशाही", Khulna:"खुलना", Barisal:"बारीसाल",
    Rangpur:"रंगपुर", Mymensingh:"मेमनसिंह",
    // Vietnam zones
    Hanoi:"हनोई", Ho_Chi_Minh:"हो ची मिन्ह",
    Da_Nang:"दा नांग", Can_Tho:"कान थो",
    Zone_I:"जोन I", Zone_II:"जोन II", Zone_III:"जोन III", Zone_IV:"जोन IV",
  };

  const getIndLabel = (ind) => lang==="hi" ? (IND_HI[ind.value]||ind.label) : ind.label;
  const getRegLabel = (reg) => lang==="hi" ? (REG_HI[reg.value]||reg.label) : reg.label;

  const handleCountryChange = (val) => { setCountry(val); setRegion(""); setResult(null); setError(""); };

  const regions = REGIONS_BY_COUNTRY[country] || [];
  const availableIndustries = INDUSTRIES.filter(i => i.available.includes(country));

  const industryGroups = useMemo(() => [
    { label:t.kg_pro||"Knowledge & Professional", items: availableIndustries.filter(i => i.lifestyle >= 7) },
    { label:t.svc_mid||"Services & Mid-tier", items: availableIndustries.filter(i => i.lifestyle >= 4 && i.lifestyle < 7) },
    { label:t.inf_pri||"Informal & Primary", items: availableIndustries.filter(i => i.lifestyle < 4) },
  ], [country]);

  const regionGroups = useMemo(() => {
    const grpMap = { metro:t.rg_metro||"Major Cities / Urban", tier1:t.rg_tier1||"Tier 1 Cities & States", tier2:t.rg_tier2||"Tier 2 Cities & States", tier3:t.rg_tier3||"Rural / Tier 3" };
    const groups = {};
    for (const r of regions) {
      if (!groups[r.tier]) groups[r.tier] = [];
      groups[r.tier].push(r);
    }
    return Object.entries(groups).map(([tier, items]) => ({ label: grpMap[tier]||tier, items }));
  }, [regions]);

  const countryInfo = COUNTRIES.find(c => c.value === country);

  const handleSubmit = useCallback(async (e, silent=false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!industry || !region) { setError(lang==="hi" ? "कृपया एक उद्योग और एक क्षेत्र दोनों चुनें।" : "Please select both an industry and a region."); return; }
    setError(""); setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/dwi", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ country, industry, region, familySize: parseInt(family) }),
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); }
      catch(e) { throw new Error(`Server returned an unexpected response (status ${res.status}). Please try again.`); }
      if (!res.ok) throw new Error(data.error || "Server error");
      setResult(data);
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [country, industry, region, family]);

  // Auto-recalculate when family size changes IF result already exists
  useEffect(() => {
    if (result && industry && region) {
      handleSubmit(null, true);
    }
  }, [family]); // eslint-disable-line react-hooks/exhaustive-deps


  return (
    <>
      <Head>
        <title>Dignity Index</title>
        <meta name="description" content="Estimate the monthly cost of a dignified life for any industry and region across India, Bangladesh, and Vietnam." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      {/* Nav */}
      <nav style={{ borderBottom:"1px solid rgba(15,35,54,0.1)", background:"#fff", position:"sticky", top:0, zIndex:100 }}>
        <div className="container" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", height:56, gap:12, flexWrap:"wrap" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
            <div style={{ width:30, height:30, background:"#0F2336", borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:12, fontWeight:700 }}>DW</div>
            <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:17, color:"#0F2336" }}>Dignity Index</span>
            <span style={{ fontSize:10, padding:"2px 6px", background:"#EEF3F8", color:"#4A6178", borderRadius:8, fontWeight:500 }}>v2</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:2, flexWrap:"wrap" }}>
            {/* Country selector in nav */}
            {COUNTRIES.map(c => (
              <button key={c.value} onClick={()=>handleCountryChange(c.value)}
                style={{ background:"none", border:"none", cursor:"pointer", fontSize:12,
                  color:country===c.value?"#0F2336":"#6B7F90", fontWeight:country===c.value?600:400,
                  padding:"4px 8px", borderRadius:6, fontFamily:"inherit",
                  borderBottom:country===c.value?"2px solid #0F2336":"2px solid transparent", whiteSpace:"nowrap" }}>
                {c.flag} {c.label}
              </button>
            ))}
            <span style={{ color:"rgba(15,35,54,0.2)", padding:"0 4px" }}>|</span>
            {/* Page nav links */}
            {[
              { id:"methodology", label:t.methodology },
              { id:"why-it-matters", label:t.whyItMatters },
            ].map(link => (
              <a key={link.id} href={`#${link.id}`}
                style={{ fontSize:12, color:"#4A6178", textDecoration:"none", padding:"4px 8px",
                  fontFamily:"inherit", whiteSpace:"nowrap",
                  borderBottom:"2px solid transparent" }}
                onMouseEnter={e=>e.target.style.color="#0F2336"}
                onMouseLeave={e=>e.target.style.color="#4A6178"}>
                {link.label}
              </a>
            ))}

            {["en","hi"].map(l => (
              <button key={l} onClick={()=>setLang(l)}
                style={{ background:"none", border:"none", cursor:"pointer", fontSize:12,
                  color:lang===l?"#0F2336":"#6B7F90", fontWeight:lang===l?700:400,
                  padding:"4px 6px", fontFamily:"inherit",
                  borderBottom:lang===l?"2px solid #0F2336":"2px solid transparent" }}>
                {T[l].langLabel}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ background:"#0F2336", color:"#fff", padding:"40px 0 36px" }}>
        <div className="container">
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,5vw,42px)", lineHeight:1.2, marginBottom:14, fontWeight:400 }}>
            What does it cost to live <em style={{ color:"#5BB8A0" }}>with dignity?</em>
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:520 }}>
            Dignity Index estimates what a dignified life actually costs — broken down by Maslow's hierarchy of needs, grounded in real cost-of-living data across India, Bangladesh, and Vietnam. Then it shows you how wages compare.
          </p>
        </div>
      </div>

      {/* Main content */}
      <div className="container" style={{ padding:"28px 16px 60px" }}>

        {/* ── Calculator form ── */}
        <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"22px 20px", marginBottom:24 }}>
          <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:"#0F2336", marginBottom:4 }}>{t.calculate}</h2>
          <p style={{ fontSize:12, color:"#6B7F90", marginBottom:20 }}>{t.calcSub} {COUNTRIES.find(c=>c.value===country)?.flag} {COUNTRIES.find(c=>c.value===country)?.label}</p>

          {/* Industry + Region side by side on wide, stacked on mobile */}
          <div className="form-row" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
            <div>
              <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>{t.industry}</label>
              <select value={industry} onChange={e=>setIndustry(e.target.value)}
                style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:13, color:industry?"#0F2336":"#9BA8B5", background:"#fff", fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}>
                <option value="">Select industry…</option>
                {industryGroups.map(g => (
                  <optgroup key={g.label} label={g.label}>
                    {g.items.map(i => <option key={i.value} value={i.value}>{getIndLabel(i)}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
                {country==="IN"?t.region_in:country==="BD"?t.region_bd:t.region_vn}
              </label>
              <select value={region} onChange={e=>setRegion(e.target.value)}
                style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:13, color:region?"#0F2336":"#9BA8B5", background:"#fff", fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}>
                <option value="">Select region…</option>
                {regionGroups.map(g => (
                  <optgroup key={g.label} label={g.label}>
                    {g.items.map(r => <option key={r.value} value={r.value}>{getRegLabel(r)}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          {/* Family size slider + Submit */}
          <div className="form-row" style={{ display:"grid", gridTemplateColumns:"1fr", gap:12 }}>
            <div>
              <label style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
                <span>{t.familySize}</span>
                <span style={{ fontSize:13, fontWeight:700, color:"#0F2336", textTransform:"none", letterSpacing:0 }}>
                  {family} {family==="1"?t.person:t.people}
                  {family==="3" && <span style={{ fontWeight:400, color:"#6B7F90", fontSize:11 }}> · Anker reference</span>}
                </span>
              </label>
              <div style={{ position:"relative", paddingBottom:16 }}>
                <input type="range" min="1" max="6" value={family} onChange={e=>setFamily(e.target.value)}
                  style={{ width:"100%", accentColor:"#0F2336", cursor:"pointer", height:4 }} />
                <div style={{ display:"flex", justifyContent:"space-between", marginTop:4 }}>
                  {["1","2","3","4","5","6"].map(n => (
                    <span key={n} style={{ fontSize:10, color:n===family?"#0F2336":"#9BA8B5", fontWeight:n===family?700:400, transition:"all 0.15s" }}>{n}</span>
                  ))}
                </div>
                {result && <div style={{ fontSize:10, color:"#6B7F90", marginTop:2, textAlign:"center" }}>{lang==="hi"?"↕ परिणाम अपडेट करने के लिए स्लाइड करें":"↕ Slide to update results"}</div>}
              </div>
            </div>
            <div>
              {error && <div style={{ fontSize:12, color:"#B33A2A", marginBottom:8, padding:"8px 12px", background:"#FEF2F0", borderRadius:8 }}>{error}</div>}
              <button onClick={(e)=>handleSubmit(e)} disabled={loading}
                style={{ width:"100%", height:40, borderRadius:10, background:loading?"#4A6178":"#0F2336", color:"#fff", border:"none", fontSize:14, fontWeight:500, cursor:loading?"not-allowed":"pointer", fontFamily:"inherit", transition:"background 0.2s", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                {loading
                  ? (<><span style={{ width:13, height:13, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:"50%", animation:"spin 0.7s linear infinite", display:"inline-block" }} />Computing…</>)
                  : (lang==="hi" ? "गरिमापूर्ण जीवन की लागत जानें →" : "Estimate Cost of Dignified Living →")}
              </button>
            </div>
          </div>
        </div>

        {/* ── Result panel ── */}
        {loading && (
          <div style={{ textAlign:"center", padding:"60px 0", color:"#6B7F90" }}>
            <div style={{ width:44, height:44, border:"3px solid #EEF3F8", borderTopColor:"#0F2336", borderRadius:"50%", animation:"spin 0.8s linear infinite", margin:"0 auto 16px" }} />
            <div style={{ fontSize:15, color:"#0F2336" }}>Calculating…</div>
          </div>
        )}
        {result && <ResultPanel result={result} t={t} />}

        {/* ── Priority Tier Guide — always visible ── */}
        <div style={{ marginTop:40, background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, overflow:"hidden" }}>
          <div style={{ background:"#0F2336", padding:"18px 22px" }}>
            <div style={{ fontSize:15, fontWeight:600, color:"#fff", marginBottom:4 }}>Understanding the Priority Tiers</div>
            <div style={{ fontSize:12, color:"#A8C4D8", lineHeight:1.6 }}>
              {t.tierGuideDesc||"Dignity Index uses a three-way comparison between the Maslow cost basket, the legal minimum wage, and the prevailing market wage to classify every result into one of four priority tiers."}
            </div>
          </div>

          {/* Tier cards */}
          <div className="tier-grid" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:0 }}>
            {[
              { num:1, short:t.tier1short||"Dignity Met", border:"#0E7C69", bg:"#F0F9F6", text:"#0A5C4D", numBg:"#0E7C69",
                headline:t.t1headline||"Maslow basket is the operative floor", rule:t.t1rule||"Prevailing wage ≥ DWI basket",
                meaning:t.t1meaning||"Employers are paying at or above the dignity standard.", action:t.t1action||"No intervention required.", example:t.t1example||"IT / Software · Bangalore" },
              { num:2, short:t.tier2short||"Law Protecting", border:"#1A4F7A", bg:"#EEF6FF", text:"#0C447C", numBg:"#1A4F7A",
                headline:t.t2headline||"Legal minimum is the operative floor", rule:t.t2rule||"Legal min ≥ Maslow basket",
                meaning:t.t2meaning||"The law already mandates more than bare needs require.", action:t.t2action||"Ensure legal minimum is enforced.", example:t.t2example||"Plantations · Himachal Pradesh" },
              { num:3, short:t.tier3short||"Basket Minimum", border:"#C47E17", bg:"#FFF8EC", text:"#8A5600", numBg:"#C47E17",
                headline:t.t3headline||"Maslow basket is the operative floor", rule:t.t3rule||"Prevailing wage < Dignified Living Cost",
                meaning:t.t3meaning||"Market wages fall below the dignity basket.", action:t.t3action||"Advocate for wages at or above the DWI basket.", example:t.t3example||"Textiles / RMG · Dhaka" },
              { num:4, short:t.tier4short||"Dignity Crisis", border:"#B33A2A", bg:"#FEF2F0", text:"#B33A2A", numBg:"#B33A2A",
                headline:t.t4headline||"Both basket and legal min are unmet", rule:t.t4rule||"Prevailing wage < basket AND < legal min",
                meaning:t.t4meaning||"Enforcement failure and wage inadequacy are both present.", action:t.t4action||"Urgent enforcement and structural reform required.", example:t.t4example||"Agriculture · Uttar Pradesh" },
            ].map((tier, idx) => (
              <div key={tier.num} style={{ borderTop:`3px solid ${tier.border}`, borderRight: idx < 3 ? "1px solid rgba(15,35,54,0.08)" : "none", padding:"18px 16px", background:tier.bg }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                  <div style={{ width:28, height:28, borderRadius:"50%", background:tier.numBg, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>{tier.num}</div>
                  <div>
                    <div style={{ fontSize:12, fontWeight:600, color:tier.text, textTransform:"uppercase", letterSpacing:"0.06em" }}>{tier.short}</div>
                  </div>
                </div>
                <div style={{ fontSize:12, fontWeight:500, color:tier.text, marginBottom:6 }}>{tier.headline}</div>
                <div style={{ fontSize:11, color:tier.text, background:`${tier.border}18`, borderRadius:6, padding:"4px 8px", marginBottom:10, fontFamily:"monospace" }}>{tier.rule}</div>
                <div style={{ fontSize:12, color:"#4A6178", lineHeight:1.6, marginBottom:8 }}>{tier.meaning}</div>
                <div style={{ fontSize:11, color:"#6B7F90", marginBottom:8 }}><strong style={{ color:"#0F2336" }}>Action:</strong> {tier.action}</div>
                <div style={{ fontSize:11, color:"#6B7F90" }}><strong style={{ color:"#0F2336" }}>Example:</strong> {tier.example}</div>
              </div>
            ))}
          </div>

          {/* Priority order footnote */}
          <div style={{ padding:"14px 22px", borderTop:"1px solid rgba(15,35,54,0.08)", background:"#F7F9FB", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
            <span style={{ fontSize:11, color:"#6B7F90" }}>DWI priority order:</span>
            {[
              { label:"Maslow basket", color:"#0E7C69" },
              { label:"Legal minimum", color:"#1A4F7A" },
              { label:"Prevailing wage", color:"#6B7F90" },
            ].map((item, i) => (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:4 }}>
                {i > 0 && <span style={{ color:"#9BA8B5", fontSize:12 }}>›</span>}
                <span style={{ fontSize:11, fontWeight:500, color:item.color, padding:"2px 8px", background:`${item.color}15`, borderRadius:10, border:`1px solid ${item.color}30` }}>{item.label}</span>
              </div>
            ))}
            <span style={{ fontSize:11, color:"#9BA8B5", marginLeft:4 }}>· Maslow basket is the normative ideal; legal minimum is the statutory floor; prevailing wage is the diagnostic</span>
          </div>
        </div>

      </div>

      {/* ── Methodology Section ── */}
      <div id="methodology" style={{ background:"#fff", borderTop:"4px solid #0F2336", padding:"56px 0" }}>
        <div className="container">
          <div style={{ maxWidth:800, margin:"0 auto" }}>
            <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", color:"#7FA8C8", marginBottom:10, background:"#0F2336", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8" }}>{t.howItWorks||"How It Works"}</div>
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,4vw,34px)", color:"#0F2336", marginBottom:8, fontWeight:400 }}>{t.methodologyH2||"Methodology"}</h2>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.8, marginBottom:32 }}>
              {t.methodologyIntro||"Dignity Index uses a three-stage scientific model to estimate what a dignified life costs."}
            </p>

            {/* Three stages */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:20, marginBottom:40 }}>
              {[
                { num:"01", color:"#1A4F7A" },
                { num:"02", color:"#0E7C69" },
                { num:"03", color:"#7B52AB" },
              ].map((s, i) => (
                <div key={s.num} style={{ background:"#F7F9FB", borderRadius:12, padding:"20px 18px", borderTop:`3px solid ${s.color}` }}>
                  <div style={{ fontSize:28, fontWeight:700, color:"rgba(15,35,54,0.12)", fontFamily:"'DM Serif Display',serif", marginBottom:8 }}>{s.num}</div>
                  <div style={{ fontSize:14, fontWeight:600, color:"#0F2336", marginBottom:8 }}>
                    {i===0 ? (t.s01title||"Industry Lifestyle Classification")
                           : i===1 ? (t.s02title||"Maslow Cost Estimation")
                           : (t.s03title||"Grounding & Verdict")}
                  </div>
                  <div style={{ fontSize:12, color:"#4A6178", lineHeight:1.7 }}>
                    {i===0 ? (t.s01body||"Every industry is assigned a lifestyle score (1–10). This also determines whether childcare is a direct cost: at Basic tier (construction, agriculture, brick kilns), children are cared for on-site or by family at no cash cost.")
                           : i===1 ? (t.s02body||"Nine spending categories — food, energy, housing, healthcare, transport, mobile/internet, childcare (where applicable), social, leisure — mapped to Maslow's hierarchy. The total household basket is divided by estimated earners per household to give a per-worker figure.")
                           : (t.s03body||"The per-worker cost is compared against prevailing wages (P25/P50/P75) and the legal minimum wage to produce a Priority Tier verdict (1–4) and a confidence score adjusted for data coverage.")}
                  </div>
                </div>
              ))}
            </div>

            {/* How to interpret results */}
            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", marginBottom:16, fontWeight:400 }}>{t.interpretH3||"How to Interpret Results"}</h3>
            <p style={{ fontSize:13, color:"#4A6178", lineHeight:1.8, marginBottom:16 }}>
              {t.interpretDesc||"Every result shows five outputs: the Dignified Cost of Living (per-earner monthly estimate), the Legal Minimum Wage, the Prevailing Market Wage (P25/P50/P75), a Priority Tier (1–4), and a confidence score adjusted for data coverage."}
            </p>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:12, marginBottom:32 }}>
              {[
                { tier:t.tier1short||"Tier 1", label:t.tier1label||"Dignity Met", color:"#0E7C69", bg:"#F0F9F6", body:t.t1meaning||"Prevailing wages meet or exceed the DWI." },
                { tier:t.tier2short||"Tier 2", label:t.tier2label||"Law Protecting", color:"#1A4F7A", bg:"#EEF6FF", body:t.t2meaning||"The legal minimum exceeds the Maslow basket." },
                { tier:t.tier3short||"Tier 3", label:t.tier3label||"Basket Minimum", color:"#8A5600", bg:"#FFF8EC", body:t.t3meaning||"Prevailing wages fall below the DWI." },
                { tier:t.tier4short||"Tier 4", label:t.tier4label||"Dignity Crisis", color:"#B33A2A", bg:"#FEF2F0", body:t.t4meaning||"Prevailing wages fall below both the DWI and the legal minimum." },
              ].map(t => (
                <div key={t.tier} style={{ background:t.bg, borderRadius:10, padding:"14px 14px", borderLeft:`3px solid ${t.color}` }}>
                  <div style={{ fontSize:11, fontWeight:700, color:t.color, letterSpacing:"0.06em", marginBottom:4 }}>{t.tier} — {t.label}</div>
                  <div style={{ fontSize:11, color:"#4A6178", lineHeight:1.6 }}>{t.body}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.7, padding:"12px 16px", background:"#F7F9FB", borderRadius:8, marginBottom:40 }}>
              <strong style={{ color:'#4A6178' }}>{t.importantNote||'Important:'}</strong> {t.interpretNote||'The Dignified Cost of Living is a per-earner, post-tax monthly figure. Employers should gross up by ~24% for payroll contributions to find the CTC.'}
            </p>

            {/* Data sources */}
            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", marginBottom:16, fontWeight:400 }}>{t.dataSourcesH3||"Data Sources"}</h3>
            <p style={{ fontSize:13, color:"#4A6178", lineHeight:1.8, marginBottom:20 }}>
              {t.dataSourcesDesc||"DWI cost baskets are calibrated from authoritative national sources and validated against the Anker Methodology benchmarks. Minimum wage floors are sourced from official government notifications and updated biannually."}
            </p>
            {[
              {
                flag:"🇮🇳", country:"India",
                sources:[
                  { label:"CLC Central Sphere — VDA Revision April 2026", desc:"Official minimum wage notification, CPI-IW 424.80, effective 01/04/2026. File Nos. 1/6(1)–1/6(7)/2025-LS-II.", url:"https://clc.gov.in/clc/min-wages" },
                  { label:"State Government Minimum Wage Notifications 2024–25", desc:"All 28 states + 8 Union Territories, covering industry-specific and area-specific rates.", url:"https://labour.gov.in/wagecell" },
                  { label:"Annual Survey of Industries (ASI) 2022–23", desc:"Industry-level wage distribution data (P25, P50, P75) from Ministry of Statistics.", url:"https://mospi.gov.in/web/mospi/annual-survey-of-industries" },
                  { label:"Code on Wages, 2019", desc:"Statutory framework for minimum wages, overtime, piece-rate floors, and wage definitions.", url:"https://labour.gov.in/sites/default/files/TheCodeonWages2019.pdf" },
                ]
              },
              {
                flag:"🇧🇩", country:"Bangladesh",
                sources:[
                  { label:"Bangladesh Minimum Wage Board — RMG Sector 2023", desc:"BDT 12,500/month (Dec 2023) + 9% increment (Dec 2024) = BDT 13,625/month effective.", url:"https://mole.gov.bd" },
                  { label:"BBS Household Income and Expenditure Survey 2022", desc:"Base cost of living calibration for the Dhaka and divisional cost baskets.", url:"https://bbs.gov.bd" },
                  { label:"Fair Labor Association Wage Trends 2024", desc:"Independent wage benchmarks for the garment and export manufacturing sectors.", url:"https://www.fairlabor.org" },
                ]
              },
              {
                flag:"🇻🇳", country:"Vietnam",
                sources:[
                  { label:"Decree 293/2025/ND-CP — Regional Minimum Wages", desc:"Four-zone structure effective January 2026. Zone I (Ho Chi Minh, Hanoi): VND 5,310,000/month.", url:"https://vanban.chinhphu.vn" },
                  { label:"GSO Living Standards Survey 2022", desc:"General Statistics Office household expenditure and living cost data for regional calibration.", url:"https://www.gso.gov.vn" },
                ]
              },
              {
                flag:"🌐", country:"Methodology Reference",
                sources:[
                  { label:"Anker & Anker (2017) — Living Wages Around the World", desc:"The Global Living Wage Coalition (GLWC) Anker Methodology. The DWI is validated against GLWC published benchmarks for India (rural UP, urban Tamil Nadu), Bangladesh (Dhaka), and Vietnam.", url:"https://www.globallivingwage.org/anker-methodology/" },
                  { label:"MIT Living Wage Institute (2026) — Living Wage Benchmark Series", desc:"Technical framework for cost component selection (childcare, civic engagement, healthcare, housing, mobile/internet, transportation). Informed the DWI's addition of mobile/internet and childcare as separate basket components.", url:"https://livingwage.mit.edu" },
                  { label:"Maslow, A.H. (1943) — A Theory of Human Motivation", desc:"Theoretical foundation for the DWI cost basket structure and lifestyle amplification model.", url:"https://psychclassics.yorku.ca/Maslow/motivation.htm" },
                  { label:"ILO ILOSTAT — Sectoral Wage Data", desc:"International Labour Organization wage statistics used for cross-country validation.", url:"https://ilostat.ilo.org/topics/wages/" },
                  { label:"Code on Wages, 2019 — India", desc:"Statutory framework governing minimum wages, overtime, piece-rate floors, and wage definitions across all sectors. The DWI operates as a reference tool complementary to enforcement of this Code.", url:"https://labour.gov.in/sites/default/files/TheCodeonWages2019.pdf" },
                ]
              },
            ].map(section => (
              <div key={section.country} style={{ marginBottom:24 }}>
                <div style={{ fontSize:14, fontWeight:600, color:"#0F2336", marginBottom:10, display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:20 }}>{section.flag}</span> {section.country}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {section.sources.map(s => (
                    <div key={s.label} style={{ padding:"12px 14px", background:"#F7F9FB", borderRadius:8, borderLeft:"2px solid rgba(15,35,54,0.15)" }}>
                      <a href={s.url} target="_blank" rel="noreferrer"
                        style={{ fontSize:12, fontWeight:600, color:"#1A4F7A", textDecoration:"none", display:"block", marginBottom:3 }}>
                        {s.label} ↗
                      </a>
                      <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.6 }}>{s.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Why It Matters Section ── */}
      <div id="why-it-matters" style={{ background:"#fff", borderTop:"4px solid #5BB8A0", padding:"56px 0" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>
            
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,4vw,38px)", color:"#0F2336", marginBottom:8, fontWeight:400, lineHeight:1.2 }}>
              {lang==="hi"?"जो खाई दिखती नहीं, वो बंद नहीं होती":"The wage gap you cannot see is the one you cannot close"}
            </h2>


            <p style={{ fontSize:16, color:"#0F2336", lineHeight:1.9, marginBottom:24, fontWeight:400 }}>
              In 2023, a garment worker in Dhaka earned BDT 12,500 a month — the legal minimum set by the Bangladesh
              Minimum Wage Board. Independent researchers at the Global Living Wage Coalition estimated that a dignified
              life in Dhaka required BDT 23,254 a month. The worker was earning 54 cents for every dollar of dignity.
              And yet, on paper, her employer was fully compliant with the law.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:24 }}>
              This is not a story about a lawbreaker. It is a story about a law that was never designed to be enough.
              And it is not a story unique to Bangladesh. In India's agricultural heartland — Uttar Pradesh, Bihar,
              Rajasthan — prevailing wages for unskilled agricultural workers frequently fall below even the statutory
              minimum wage, itself a figure that has not kept pace with the actual cost of living. In Vietnam's
              electronics assembly zones, a Zone IV worker earning VND 3,700,000 a month is technically above the
              regional minimum — and almost certainly below any credible definition of a dignity wage.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>
              The frameworks exist. The gap persists.
            </h3>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The academic and policy community has not been idle. Richard and Martha Anker spent over a decade
              developing a rigorous, peer-reviewed methodology for estimating living wages — the Anker Methodology,
              now adopted by the Global Living Wage Coalition and used by organisations like Fairtrade International,
              Rainforest Alliance, and the Forest Stewardship Council. The ILO publishes ILOSTAT. National statistics
              offices publish household expenditure surveys. The data exists.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              But a single Anker Methodology living wage study costs between $20,000 and $50,000, takes months to
              complete, and produces a PDF report. A PDF that a brick kiln contractor in Jharkhand will never read.
              A PDF that a supply chain compliance officer at a mid-size apparel brand cannot query against
              a live supplier database. A PDF that becomes outdated the moment the Consumer Price Index changes.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The frameworks are robust. The access is not. And access — not research — is where the gap lives.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>
              Compliance is not the same as dignity.
            </h3>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The most stubborn feature of India's informal economy is not lawlessness. It is something subtler:
              the coexistence of technical compliance with genuine deprivation. An agricultural labourer in Rural
              Uttar Pradesh may receive the central government's notified minimum wage for unskilled work — ₹478
              per day as of April 2026 — while spending more than that on food alone for a family of three, with
              nothing left for healthcare, transport, or any margin against a medical emergency or a crop failure.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              In the salt farming regions of Kutch, piece-rate workers earn between ₹4,000 and ₹7,000 a month
              during the harvest season — wages set by informal convention, not statute, and rarely challenged
              because neither the worker nor the contractor has access to any tool that tells them what a
              dignified wage would actually look like for that location, that family, that time of year.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              This is the problem that no law alone can solve. Awareness must precede advocacy. A worker who does
              not know she is underpaid cannot negotiate. An employer who has never seen a living wage benchmark
              for his sector cannot act on one. A journalist who cannot query a public API cannot write the story
              that puts the number in front of a policymaker.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>
              Supply chains need more than annual audits.
            </h3>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The past decade has seen a genuine shift in corporate responsibility. Multinational brands across
              garments, food, electronics, and commodities have adopted living wage commitments in their supplier
              codes of conduct. ESG reporting now asks companies to disclose whether their Tier 1 and Tier 2
              suppliers pay a living wage. This is meaningful progress.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              But the infrastructure to support these commitments has not kept pace. Compliance audits are
              typically annual, cover Tier 1 suppliers, and use static benchmark data that may be years out of
              date. A garment manufacturer in Dhaka that passed a living wage audit in 2022 may be paying
              significantly below the 2025 living wage after two years of inflation — with no automated flag,
              no real-time benchmark, and no mechanism for continuous monitoring short of commissioning an
              entirely new Anker study.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>
              What we are doing about it.
            </h3>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The Dignity Wage Index is an independent research initiative. We are not a government body, a
              certification authority, or a legal representative. We do not enforce wage laws. We do not audit
              employers. We are researchers and technologists who believe that access to credible, real-time,
              location-specific wage information is a foundational prerequisite for everything else — advocacy,
              accountability, policy, and negotiation.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              We built a scientific model — grounded in Maslow's hierarchy of human needs, calibrated against
              statutory minimum wages and real wage data, and validated against the Anker Methodology's published
              benchmarks — that can produce a dignified living cost estimate for any industry-region combination in under
              ten seconds, for free, updated twice yearly as government notifications change. We built it as a
              public web tool. We built it as an open API. We built it in Hindi, because the workers who need it
              most do not read English.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:32 }}>
              The Dignity Wage Index does not replace the Anker Methodology. It does not replace government wage
              policy. It does not replace labour unions or legal enforcement. It does exactly one thing: it makes
              the number visible. Because you cannot close a gap you cannot see.
            </p>

            <div style={{ borderLeft:"3px solid #5BB8A0", paddingLeft:20, marginBottom:0 }}>
              <p style={{ fontSize:15, fontStyle:"italic", color:"#0F2336", lineHeight:1.9, margin:0 }}>
                "Necessitous men are not free men."
              </p>
              <p style={{ fontSize:12, color:"#6B7F90", marginTop:6, margin:"6px 0 0" }}>— Franklin D. Roosevelt, 1944. Quoted in Anker & Anker (2017), Living Wages Around the World.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Legal disclaimer banner */}
      <div style={{ background:"#F7F9FB", borderTop:"1px solid rgba(15,35,54,0.08)", padding:"16px 0" }}>
        <div className="container">
          <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.8, textAlign:"center", maxWidth:760, margin:"0 auto" }}>
            <strong style={{ color:"#4A6178" }}>Legal Disclaimer.</strong>{" "}
            {t.legalDisclaimerBody||'The Dignity Wage Index is an independent scientific model. Results are for reference only.'}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop:"1px solid rgba(15,35,54,0.1)", background:"#fff", padding:"16px 0" }}>
        <div className="container" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
          <div style={{ fontSize:11, color:"#6B7F90" }}>{t.footerCredit||"Dignity Index · Built by Priyank Mohan · Patent Pending"}</div>

        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        select:focus { outline: 2px solid #1A4F7A; outline-offset: 2px; }
        @media (max-width: 640px) {
          .form-row { grid-template-columns: 1fr !important; }
          .tier-grid { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 400px) {
          .tier-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}
