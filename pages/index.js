// pages/index.js
import { useState, useMemo } from "react";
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
    { cat:'social',     label:'Social',        color:'#C47E17', tier:'Belonging'     },
    { cat:'leisure',    label:'Leisure',       color:'#7B52AB', tier:'Esteem'        },
  ];

  const maxCatShare = Math.max(...CAT_ORDER.map(c => spendingShares[c.cat] || 0));

  return (
    <div>
      <svg width="100%" viewBox="0 0 280 230" style={{ display:'block', marginBottom:12 }}>
        {TIER_DEFS.map((tier, i) => {
          const f0 = i / BANDS, f1 = (i+1) / BANDS;
          const y0 = AY + f0*H, y1 = AY + f1*H;
          const {l:l0,r:r0} = edgeX(f0), {l:l1,r:r1} = edgeX(f1);
          const share = maslowTierShares[tier.key] || 0;
          const midY = (y0+y1)/2;
          const pts = i===0
            ? `${AX},${AY} ${r1},${y1} ${l1},${y1}`
            : `${l0},${y0} ${r0},${y0} ${r1},${y1} ${l1},${y1}`;
          const tickX = i===0 ? (AX+r1)/2 : (r0+r1)/2;
          return (
            <g key={tier.key}>
              <polygon points={pts} fill={tier.color} stroke="white" strokeWidth="1.5"/>
              <text x={AX} y={midY-8} textAnchor="middle" dominantBaseline="central"
                fill="white" fontSize={i===0?"9":"11"} fontWeight="600" fontFamily="sans-serif">
                {tier.label}
              </text>
              <text x={AX} y={midY+9} textAnchor="middle" dominantBaseline="central"
                fill="rgba(255,255,255,0.95)" fontSize={i===0?"9":"12"} fontWeight="700" fontFamily="sans-serif">
                {share.toFixed(1)}%
              </text>
              <line x1={tickX+2} y1={midY} x2={tickX+7} y2={midY}
                stroke={tier.color} strokeWidth="1"/>
              <text x={tickX+9} y={midY} dominantBaseline="central"
                fill={tier.color} fontSize="8.5" fontWeight="500" fontFamily="sans-serif">
                {tier.sub}
              </text>
            </g>
          );
        })}
        <text x={AX} y="222" textAnchor="middle"
          fill="var(--color-text-tertiary)" fontSize="9" fontFamily="sans-serif">
          Lifestyle score {lifestyleScore.toFixed(1)} / 10
        </text>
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

function ResultPanel({ result }) {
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
              <span style={{ fontSize:12, color:"#6B7F90" }}>· {countryInfo?.flag} {countryInfo?.label} · Family of {result.input.familySize}</span>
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
            <div style={{ fontSize:11, color:"#6B7F90", marginBottom:2 }}>Model confidence</div>
            <div style={{ fontSize:20, fontWeight:600, color:ht.text }}>{Math.round(result.verdict.confidence*100)}%</div>
          </div>
        </div>

        {/* Hierarchy priority ladder — always visible */}
        <div style={{ marginTop:16, paddingTop:14, borderTop:`1px solid ${ht.border}30`, display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
          <span style={{ fontSize:11, color:"#6B7F90", marginRight:4 }}>Priority order:</span>
          {[
            { label:`DWI ${unitFmt(result.dwi.monthly)}`,           active: hierarchyTier === 1 || hierarchyTier === 3, color:"#0F2336" },
            { label:`Legal min ${unitFmt(result.wages.effectiveMinWage)}`, active: hierarchyTier === 2,              color:"#1A4F7A" },
            { label:`Prevailing ${unitFmt(result.wages.realWageP50)}`,     active: false,                            color:"#6B7F90" },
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
        <StatCard label="Dignity Wage (DWI)" value={dwiValue} sub="Need-based living floor" accent="#0F2336" />
        <StatCard label="Legal Minimum Wage" value={unitFmt(result.wages.effectiveMinWage)} sub="Statutory floor — state or central" accent="#1A4F7A" />
        <StatCard label="Prevailing Wage (P50)" value={unitFmt(result.wages.realWageP50)} sub={`Range ${sym}${fmt(toUnit(result.wages.realWageP25), result.country)} – ${sym}${fmt(toUnit(result.wages.realWageP75), result.country)}${unitLabel}`} accent="#0E7C69" />
        <div style={{ background:"#fff", border:`2px solid ${ht.border}`, borderRadius:14, padding:"16px 18px" }}>
          <div style={{ fontSize:11, color:"#6B7F90", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Priority Tier</div>
          <div style={{ fontSize:22, fontWeight:700, color:ht.text, marginBottom:4 }}>Tier {hierarchyTier}</div>
          <div style={{ fontSize:11, fontWeight:500, color:ht.badge, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:6 }}>{ht.shortLabel}</div>
          <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.5 }}>
            {hierarchyTier === 1 && "Operative floor: Maslow basket"}
            {hierarchyTier === 2 && "Operative floor: Legal minimum"}
            {hierarchyTier === 3 && "Operative floor: Maslow basket"}
            {hierarchyTier === 4 && "Both basket & legal min unmet"}
          </div>
        </div>
      </div>

      {/* Tier 2 explanation — legal min exceeds basket */}
      {hierarchyTier === 2 && (
        <div style={{ marginBottom:20, padding:"14px 18px", background:"#EEF6FF", border:"1px solid #B5D4F4", borderRadius:12, display:"flex", gap:12, alignItems:"flex-start" }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:"#1A4F7A", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>2</div>
          <div>
            <div style={{ fontSize:13, fontWeight:500, color:"#0C447C", marginBottom:4 }}>
              Tier 2 — Law Protecting: why the Dignity Wage equals the Legal Minimum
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
            <div style={{ fontSize:11, color:"#6B7F90" }}>Dignity Wage (DWI)</div>
            <div style={{ fontSize:18, fontWeight:600, color:"#0F2336" }}>{dwiValue}</div>
            <div style={{ fontSize:11, color:"#6B7F90" }}>max(basket, legal min)</div>
          </div>
        </div>
      </div>

      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [country,  setCountry]  = useState("IN");
  const [industry, setIndustry] = useState("");
  const [region,   setRegion]   = useState("");
  const [family,   setFamily]   = useState("3");
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState(null);
  const [error,    setError]    = useState("");

  // Reset region when country changes
  const handleCountryChange = (val) => { setCountry(val); setRegion(""); setResult(null); setError(""); };

  const regions = REGIONS_BY_COUNTRY[country] || [];
  const availableIndustries = INDUSTRIES.filter(i => i.available.includes(country));

  const industryGroups = useMemo(() => [
    { label:"Knowledge & Professional", items: availableIndustries.filter(i => i.lifestyle >= 7) },
    { label:"Services & Mid-tier",      items: availableIndustries.filter(i => i.lifestyle >= 4 && i.lifestyle < 7) },
    { label:"Informal & Primary",       items: availableIndustries.filter(i => i.lifestyle < 4) },
  ], [country]);

  const regionGroups = useMemo(() => {
    const grpMap = { metro:"Major Cities / Urban", tier1:"Tier 1 Cities & States", tier2:"Tier 2 Cities & States", tier3:"Rural / Tier 3" };
    const groups = {};
    for (const r of regions) {
      if (!groups[r.tier]) groups[r.tier] = [];
      groups[r.tier].push(r);
    }
    return Object.entries(groups).map(([tier, items]) => ({ label: grpMap[tier]||tier, items }));
  }, [regions]);

  const countryInfo = COUNTRIES.find(c => c.value === country);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!industry || !region) { setError("Please select both an industry and a region."); return; }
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
  }

  return (
    <>
      <Head>
        <title>Dignity Wage Index</title>
        <meta name="description" content="Determine how much a person should be paid to live a dignified life" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      {/* Nav */}
      <nav style={{ borderBottom:"1px solid rgba(15,35,54,0.1)", background:"#fff", position:"sticky", top:0, zIndex:100 }}>
        <div className="container" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", height:60 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, background:"#0F2336", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:14, fontWeight:700 }}>DW</div>
            <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:"#0F2336" }}>Dignity Wage Index</span>
            <span style={{ fontSize:11, padding:"2px 8px", background:"#EEF3F8", color:"#4A6178", borderRadius:10, marginLeft:4, fontWeight:500 }}>v2</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:16 }}>
            {COUNTRIES.map(c => (
              <button key={c.value} onClick={()=>handleCountryChange(c.value)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, color: country===c.value?"#0F2336":"#6B7F90", fontWeight: country===c.value?600:400, padding:"4px 8px", borderRadius:6, fontFamily:"inherit", borderBottom: country===c.value?"2px solid #0F2336":"2px solid transparent" }}>
                {c.flag} {c.label}
              </button>
            ))}
            <a href="https://github.com/priyankmg/dignity_wages" style={{ fontSize:13, color:"#4A6178", textDecoration:"none", display:"flex", alignItems:"center", gap:6 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
              GitHub
            </a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ background:"#0F2336", color:"#fff", padding:"56px 0 48px" }}>
        <div className="container">
          <div style={{ maxWidth:640 }}>
            <p style={{ fontSize:12, letterSpacing:"0.12em", textTransform:"uppercase", color:"#7FA8C8", marginBottom:16 }}>
              {COUNTRIES.map(c => `${c.flag} ${c.label}`).join("  ·  ")}
            </p>
            <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(28px,5vw,48px)", lineHeight:1.15, marginBottom:20, fontWeight:400 }}>
              What does it cost to live<br/>
              <em style={{ color:"#5BB8A0" }}>with dignity?</em>
            </h1>
            <p style={{ fontSize:16, color:"#A8C4D8", lineHeight:1.7, maxWidth:520 }}>
              Welcome to the Dignity Wage Index Calculator. Use this service to determine
              how much a person should be paid to live a dignified life — wherever they work.
            </p>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="container" style={{ padding:"40px 24px 80px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"340px 1fr", gap:32, alignItems:"start" }}>

          {/* Form */}
          <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:16, padding:"28px 24px", position:"sticky", top:80 }}>
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:20, color:"#0F2336", marginBottom:6 }}>Calculate</h2>
            <p style={{ fontSize:13, color:"#6B7F90", marginBottom:24 }}>Select a country, industry, and region to get a dignity wage estimate</p>

            <form onSubmit={handleSubmit}>
              {/* Country */}
              <div style={{ marginBottom:18 }}>
                <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>Country</label>
                <div style={{ display:"flex", gap:6 }}>
                  {COUNTRIES.map(c => (
                    <button key={c.value} type="button" onClick={()=>handleCountryChange(c.value)} style={{ flex:1, padding:"9px 4px", borderRadius:8, border:`1px solid ${country===c.value?"#0F2336":"rgba(15,35,54,0.2)"}`, background:country===c.value?"#0F2336":"transparent", color:country===c.value?"#fff":"#4A6178", fontSize:13, cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s", display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
                      <span style={{ fontSize:18 }}>{c.flag}</span>
                      <span style={{ fontSize:10 }}>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Industry */}
              <div style={{ marginBottom:18 }}>
                <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>Industry</label>
                <select value={industry} onChange={e=>setIndustry(e.target.value)} style={{ width:"100%", padding:"10px 14px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:14, color: industry?"#0F2336":"#9BA8B5", background:"#fff", fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}>
                  <option value="">Select an industry…</option>
                  {industryGroups.map(g => (
                    <optgroup key={g.label} label={g.label}>
                      {g.items.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Region */}
              <div style={{ marginBottom:18 }}>
                <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>{country==="IN"?"State":country==="BD"?"Division":"Province / City"}</label>
                <select value={region} onChange={e=>setRegion(e.target.value)} style={{ width:"100%", padding:"10px 14px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:14, color:region?"#0F2336":"#9BA8B5", background:"#fff", fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}>
                  <option value="">Select a region…</option>
                  {regionGroups.map(g => (
                    <optgroup key={g.label} label={g.label}>
                      {g.items.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Family size */}
              <div style={{ marginBottom:24 }}>
                <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>Family Size</label>
                <div style={{ display:"flex", gap:8 }}>
                  {["1","2","3","4","5"].map(n => (
                    <button key={n} type="button" onClick={()=>setFamily(n)} style={{ flex:1, padding:"8px 0", borderRadius:8, border:`1px solid ${family===n?"#0F2336":"rgba(15,35,54,0.2)"}`, background:family===n?"#0F2336":"transparent", color:family===n?"#fff":"#4A6178", fontSize:14, cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>{n}</button>
                  ))}
                </div>
                <div style={{ fontSize:11, color:"#6B7F90", marginTop:6 }}>1 earning adult + dependents</div>
              </div>

              {error && <div style={{ fontSize:13, color:"#B33A2A", marginBottom:16, padding:"10px 14px", background:"#FEF2F0", borderRadius:8 }}>{error}</div>}

              <button type="submit" disabled={loading} style={{ width:"100%", padding:"13px", borderRadius:10, background:loading?"#4A6178":"#0F2336", color:"#fff", border:"none", fontSize:15, fontWeight:500, cursor:loading?"not-allowed":"pointer", fontFamily:"inherit", transition:"background 0.2s", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                {loading ? (<><span style={{ width:14, height:14, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:"50%", animation:"spin 0.7s linear infinite", display:"inline-block" }} />Computing…</>) : "Calculate Dignity Wage →"}
              </button>
            </form>

            {/* Data note */}
            <div style={{ marginTop:20, paddingTop:16, borderTop:"1px solid rgba(15,35,54,0.08)" }}>
              <div style={{ fontSize:11, color:"#6B7F90", marginBottom:8 }}>Coverage</div>
              {COUNTRIES.map(c => (
                <div key={c.value} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                  <span style={{ fontSize:14 }}>{c.flag}</span>
                  <span style={{ fontSize:12, color:"#4A6178" }}>{c.label} · {c.currency}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Result */}
          <div>
            {!result && !loading && (
              <div style={{ border:"2px dashed rgba(15,35,54,0.12)", borderRadius:16, padding:"60px 40px", textAlign:"center", color:"#6B7F90" }}>
                <div style={{ fontSize:40, marginBottom:16 }}>🌏</div>
                <div style={{ fontSize:18, fontFamily:"'DM Serif Display',serif", color:"#0F2336", marginBottom:8 }}>Select your inputs to begin</div>
                <p style={{ fontSize:14, lineHeight:1.7, maxWidth:420, margin:"0 auto" }}>
                  Choose a country, industry, and region. The calculator will estimate a need-based
                  dignity wage, compare it against current prevailing wages, and surface a verdict
                  with relevant context.
                </p>
                <div style={{ marginTop:32, display:"flex", justifyContent:"center", gap:32 }}>
                  {[{label:"Countries",icon:"🌏",val:"3"},{label:"Industries",icon:"🏭",val:"23"},{label:"Regions",icon:"📍",val:"45+"}].map(p => (
                    <div key={p.label} style={{ textAlign:"center" }}>
                      <div style={{ fontSize:24, marginBottom:4 }}>{p.icon}</div>
                      <div style={{ fontSize:20, fontWeight:600, color:"#0F2336", fontFamily:"'DM Serif Display',serif" }}>{p.val}</div>
                      <div style={{ fontSize:12, color:"#4A6178" }}>{p.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div style={{ textAlign:"center", padding:"80px 0", color:"#6B7F90" }}>
                <div style={{ width:48, height:48, border:"3px solid #EEF3F8", borderTopColor:"#0F2336", borderRadius:"50%", animation:"spin 0.8s linear infinite", margin:"0 auto 20px" }} />
                <div style={{ fontSize:16, color:"#0F2336" }}>Calculating…</div>
              </div>
            )}

            {result && <ResultPanel result={result} />}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop:"1px solid rgba(15,35,54,0.1)", background:"#fff", padding:"24px 0" }}>
        <div className="container" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12 }}>
          <div style={{ fontSize:12, color:"#6B7F90" }}>
            India: Labour Bureau 2024 · Bangladesh: Minimum Wage Board 2023, FLA Wage Trends 2024 · Vietnam: Decree 74/2024, Decree 293/2025
          </div>
          <div style={{ fontSize:12, color:"#6B7F90" }}>
            MIT License · <a href="https://github.com/priyankmg/dignity_wages" style={{ color:"#1A4F7A" }}>GitHub</a>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}} select:focus{outline:2px solid #1A4F7A;outline-offset:2px} @media(max-width:768px){.container>div{grid-template-columns:1fr!important} div[style*="position:sticky"]{position:relative!important;top:0!important}}`}</style>
    </>
  );
}
