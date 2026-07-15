// pages/index.js
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Head from "next/head";
import { INDUSTRIES, REGIONS_BY_COUNTRY } from "../lib/industries";

// India is the only active country
const COUNTRY = "IN";
const SYM = "₹";

const fmt = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));

// ── Session tracking ──────────────────────────────────────────────────────────
function genUUID() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function sendAudit(payload) {
  try {
    await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch { /* fire and forget */ }
}

// ── Priority Hierarchy ───────────────────────────────────────────────────────
const HIERARCHY_TIER = {
  1: { number:1, label:"Tier 1 — Dignity Met",      shortLabel:"DIGNITY MET",      bg:"#F0F9F6", border:"#0E7C69", text:"#0A5C4D", badge:"#0E7C69", description:"Prevailing wages meet or exceed the dignity standard. Workers can meet all Maslow needs at their lifestyle tier." },
  2: { number:2, label:"Tier 2 — Law Protecting",   shortLabel:"LAW PROTECTING",   bg:"#EEF6FF", border:"#1A4F7A", text:"#0C447C", badge:"#1A4F7A", description:"The legal minimum wage exceeds the Maslow basket — the law already mandates more than bare needs require. Dignity is met by statute." },
  3: { number:3, label:"Tier 3 — Basket Minimum",   shortLabel:"BASKET MINIMUM",   bg:"#FFF8EC", border:"#C47E17", text:"#8A5600", badge:"#C47E17", description:"Prevailing wages fall below the dignity basket. The Maslow basket is the operative floor — workers cannot meet their full needs at this lifestyle tier." },
  4: { number:4, label:"Tier 4 — Dignity Crisis",   shortLabel:"DIGNITY CRISIS",   bg:"#FEF2F0", border:"#B33A2A", text:"#B33A2A", badge:"#B33A2A", description:"Prevailing wages fall below both the dignity basket and the legal minimum. Enforcement failure and wage inadequacy are both present." },
};

function getHierarchyTier(result) {
  const prevailing = result.wages.realWageP50;
  const legalMin   = result.wages.effectiveMinWage;
  const dwi        = result.dwi.monthly;
  const basket     = result.costBasket.totalWithBuffer;
  if (legalMin >= basket && prevailing >= legalMin) return 2;
  if (legalMin >= basket && prevailing < legalMin)  return 4;
  if (prevailing >= dwi) return 1;
  if (prevailing < basket && prevailing < legalMin) return 4;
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
  const pct   = (score / 10) * 100;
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

function CostBar({ label, icon, value, total, maslow }) {
  const pct   = total > 0 ? (value / total) * 100 : 0;
  const color = MASLOW_COLORS[maslow] || "#1A4F7A";
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:14 }}>{icon}</span>
          <span style={{ fontSize:13, color:"#4A6178" }}>{label}</span>
          <span style={{ fontSize:10, padding:"1px 6px", borderRadius:8, background:`${color}18`, color, fontWeight:500 }}>{maslow}</span>
        </div>
        <span style={{ fontSize:13, fontWeight:500, color:"#0F2336" }}>{SYM}{fmt(value)}</span>
      </div>
      <div style={{ height:5, background:"#EEF3F8", borderRadius:3, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:3, transition:"width 0.8s ease" }} />
      </div>
    </div>
  );
}

function MaslowPyramid({ maslowTierShares, spendingShares }) {
  const AX=140, AY=14, BLX=14, BRX=266, BY=214;
  const H = BY - AY, BANDS = 4, BH = H / BANDS;
  const edgeX = (f) => ({ l: AX - f*(AX-BLX), r: AX + f*(BRX-AX) });
  const TIER_DEFS = [
    { key:'Esteem',        label:'Esteem',        color:'#7B52AB' },
    { key:'Belonging',     label:'Belonging',      color:'#C47E17' },
    { key:'Safety',        label:'Safety',         color:'#0E7C69' },
    { key:'Physiological', label:'Physiological',  color:'#1A4F7A' },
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
      <svg width="100%" viewBox="0 0 260 220" style={{ display:'block', marginBottom:16 }}>
        {TIER_DEFS.map((tier, i) => {
          const f0 = i/BANDS, f1 = (i+1)/BANDS;
          const y0 = AY+f0*H, y1 = AY+f1*H;
          const {l:l0,r:r0} = edgeX(f0), {l:l1,r:r1} = edgeX(f1);
          const pts = i===0
            ? `${AX},${AY} ${r1},${y1} ${l1},${y1}`
            : `${l0},${y0} ${r0},${y0} ${r1},${y1} ${l1},${y1}`;
          return (
            <g key={tier.key}>
              <polygon points={pts} fill={tier.color} stroke="white" strokeWidth="2.5"/>
              <text x={AX} y={(AY+f0*H+AY+f1*H)/2} textAnchor="middle" dominantBaseline="central"
                fill="white" fontSize={i===0?"8":"10"} fontWeight="600"
                fontFamily="'DM Serif Display', Georgia, serif">
                {tier.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
        {CAT_ORDER.map((item, i) => {
          const share      = spendingShares[item.cat] || 0;
          const prevTier   = i > 0 ? CAT_ORDER[i-1].tier : null;
          const showTierLbl = item.tier !== prevTier;
          return (
            <div key={item.cat}>
              {showTierLbl && (
                <div style={{ fontSize:10, fontWeight:500, color:item.color, textTransform:'uppercase', letterSpacing:'0.06em', marginTop:i===0?0:8, marginBottom:4, borderLeft:`2px solid ${item.color}`, paddingLeft:6 }}>
                  {item.tier}
                </div>
              )}
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:5 }}>
                <div style={{ fontSize:11, color:'#6B7F90', width:76, flexShrink:0 }}>{item.label}</div>
                <div style={{ flex:1, height:6, background:'#EEF3F8', borderRadius:3, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:maxCatShare>0?`${(share/maxCatShare)*100}%`:'0%', background:item.color, borderRadius:3, transition:'width 0.6s ease' }}/>
                </div>
                <div style={{ fontSize:11, fontWeight:500, color:'#0F2336', width:34, textAlign:'right' }}>{share}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WageComparison({ wages, dwi, toUnit, unitLabel }) {
  const convert = toUnit || ((v) => v);
  const lbl     = unitLabel || "/mo";
  const max     = Math.max(wages.realWageP75, dwi.monthly) * 1.1;
  const bars    = [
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
            <span style={{ fontWeight:500, color:"#0F2336" }}>{SYM}{fmt(convert(b.value))}{lbl}</span>
          </div>
          <div style={{ height:10, background:"#EEF3F8", borderRadius:5, overflow:"hidden" }}>
            <div style={{ height:"100%", width:`${(b.value/max)*100}%`, background:b.color, borderRadius:5, transition:"width 0.8s ease" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ResultPanel({ result, t }) {
  const [unit, setUnit] = useState("monthly");
  const ht = HIERARCHY_TIER[getHierarchyTier(result)] || HIERARCHY_TIER[3];

  const toUnit = (monthly) => {
    if (unit === "hourly")   return monthly / 208;
    if (unit === "annually") return monthly * 12;
    return monthly;
  };
  const unitLabel  = unit === "hourly" ? "/hr" : unit === "annually" ? "/yr" : "/mo";
  const unitFmt    = (monthly) => `${SYM}${fmt(toUnit(monthly))}${unitLabel}`;
  const dwiValue   = unitFmt(result.dwi.monthly);
  const hierarchyTier = getHierarchyTier(result);

  return (
    <div style={{ animation:"fadeUp 0.4s ease" }}>
      {/* Verdict banner */}
      <div style={{ background:ht.bg, border:`1.5px solid ${ht.border}`, borderRadius:14, padding:"20px 24px", marginBottom:24 }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:16, flexWrap:"wrap" }}>
          <div style={{ width:44, height:44, borderRadius:"50%", background:ht.border, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize:20, color:"#fff", fontWeight:700 }}>{hierarchyTier}</div>
          <div style={{ flex:1, minWidth:200 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:6 }}>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"#fff", background:ht.badge, padding:"3px 12px", borderRadius:20 }}>{ht.shortLabel}</span>
              <span style={{ fontSize:12, fontWeight:500, color:ht.text }}>{ht.label}</span>
              <span style={{ fontSize:12, color:"#6B7F90" }}>· 🇮🇳 India · Family of {result.input.familySize}</span>
            </div>
            <p style={{ fontSize:13, color:ht.text, lineHeight:1.7, marginBottom:6 }}>{ht.description}</p>
            <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.6 }}>{result.verdict.policy}</p>
            {result.wages.informality && (
              <p style={{ fontSize:13, color:"#B33A2A", marginTop:8, fontWeight:500 }}>⚠ Informality detected — prevailing wages appear below the legal minimum</p>
            )}
          </div>
          <div style={{ textAlign:"right", flexShrink:0 }}>
            <div style={{ fontSize:11, color:"#6B7F90", marginBottom:2 }}>Model confidence</div>
            <div style={{ fontSize:20, fontWeight:600, color:ht.text }}>{Math.round(result.verdict.confidence*100)}%</div>
            {result.dataCoverage && (
              <div style={{ marginTop:6, fontSize:10, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase", padding:"2px 8px", borderRadius:8, background:result.dataCoverage.level==='none'?"#FEF2F0":result.dataCoverage.level==='low'?"#FFF8EC":result.dataCoverage.level==='high'?"#F0F9F6":"#EEF3F8", color:result.dataCoverage.level==='none'?"#B33A2A":result.dataCoverage.level==='low'?"#8A5600":result.dataCoverage.level==='high'?"#0A5C4D":"#0F2336" }}>
                {result.dataCoverage.level==='none'?'No data':result.dataCoverage.level==='low'?'Low data':result.dataCoverage.level==='high'?'Good data':'Moderate data'}
              </div>
            )}
          </div>
        </div>
        <div style={{ marginTop:16, paddingTop:14, borderTop:`1px solid ${ht.border}30`, display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
          <span style={{ fontSize:11, color:"#6B7F90", marginRight:4 }}>Priority order:</span>
          {[
            { label:`Maslow basket ${unitFmt(result.dwi.monthly)}`, active:hierarchyTier===1||hierarchyTier===3, color:"#0F2336" },
            { label:`Legal min ${unitFmt(result.wages.effectiveMinWage)}`, active:hierarchyTier===2, color:"#1A4F7A" },
            { label:`Prevailing ${unitFmt(result.wages.realWageP50)}`, active:false, color:"#6B7F90" },
          ].map((item, i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:4 }}>
              {i > 0 && <span style={{ color:"#9BA8B5", fontSize:12 }}>›</span>}
              <span style={{ fontSize:11, fontWeight:item.active?600:400, color:item.active?item.color:"#9BA8B5", padding:"2px 8px", borderRadius:12, background:item.active?`${item.color}15`:"transparent", border:item.active?`1px solid ${item.color}40`:"1px solid transparent" }}>{item.label}</span>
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
        <StatCard label="Dignified Cost of Living" value={dwiValue} sub="Monthly · per earner · after tax" accent="#0F2336" />
        <StatCard label="Legal Minimum Wage" value={unitFmt(result.wages.effectiveMinWage)} sub="Statutory floor — state or central" accent="#1A4F7A" />
        <StatCard label="Prevailing Wage (P50)" value={unitFmt(result.wages.realWageP50)} sub={`Range ${SYM}${fmt(toUnit(result.wages.realWageP25))} – ${SYM}${fmt(toUnit(result.wages.realWageP75))}${unitLabel}`} accent="#0E7C69" />
        <div style={{ background:"#fff", border:`2px solid ${ht.border}`, borderRadius:14, padding:"16px 18px" }}>
          <div style={{ fontSize:11, color:"#6B7F90", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Priority Tier</div>
          <div style={{ fontSize:22, fontWeight:700, color:ht.text, marginBottom:4 }}>Tier {hierarchyTier}</div>
          <div style={{ fontSize:11, fontWeight:500, color:ht.badge, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:6 }}>{ht.shortLabel}</div>
          <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.5 }}>
            {hierarchyTier===1&&"Operative floor: Maslow basket"}
            {hierarchyTier===2&&"Operative floor: Legal minimum"}
            {hierarchyTier===3&&"Operative floor: Maslow basket"}
            {hierarchyTier===4&&"Both basket & legal min unmet"}
          </div>
        </div>
        {result.dataCoverage && result.dataCoverage.level !== 'high' && (
          <div style={{ marginTop:10, padding:"8px 12px", background:"rgba(0,0,0,0.06)", borderRadius:8, fontSize:12, color:ht.text, lineHeight:1.5 }}>
            <strong>Data coverage — {result.dataCoverage.level}:</strong> {result.dataCoverage.note}
          </div>
        )}
      </div>

      {/* Household norm note */}
      {result.householdNorm && (
        <div style={{ margin:"0 0 10px", padding:"10px 14px", background:"#EEF3F8", borderRadius:8, fontSize:11, color:"#4A6178", lineHeight:1.8 }}>
          <strong style={{ color:"#0F2336" }}>This is a diagnostic benchmark, not a family-size wage formula.</strong>{" "}
          The Dignified Cost of Living shown is the industry and region estimate for a reference household of {result.householdNorm.familySize}.
          The family size slider is a research tool — it shows how the dignity gap shifts with household composition. It is not a recommendation that employers pay more for larger families.
        </div>
      )}

      {/* Take-home note */}
      <div style={{ margin:"0 0 12px", padding:"9px 14px", background:"#F0F9F6", borderRadius:8 }}>
        <div style={{ fontSize:11, color:"#0A5C4D", lineHeight:1.7 }}>
          <strong>Take-home wage.</strong>{" "}
          The Dignified Cost of Living shown is the estimated monthly spend needed in this industry and region after statutory deductions (PF, ESIC, tax where applicable). The gross CTC an employer must pay will be higher once employer-side payroll contributions are added.
        </div>
      </div>

      {/* Tier 2 explanation */}
      {hierarchyTier === 2 && (
        <div style={{ marginBottom:20, padding:"14px 18px", background:"#EEF6FF", border:"1px solid #B5D4F4", borderRadius:12, display:"flex", gap:12, alignItems:"flex-start" }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:"#1A4F7A", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>2</div>
          <div>
            <div style={{ fontSize:13, fontWeight:500, color:"#0C447C", marginBottom:4 }}>Tier 2 — Law Protecting: why the Dignified Living Cost equals the Legal Minimum</div>
            <div style={{ fontSize:12, color:"#185FA5", lineHeight:1.7 }}>
              The Maslow basket for a <strong>{result.lifestyle.tier.toLowerCase()}-tier</strong> worker here computes to <strong>{unitFmt(result.costBasket.totalWithBuffer)}</strong>. The legal minimum wage (<strong>{unitFmt(result.wages.effectiveMinWage)}</strong>) already exceeds this — so the DWI floors at the statutory level.
            </div>
          </div>
        </div>
      )}

      {/* Tier 3 explanation */}
      {hierarchyTier === 3 && (
        <div style={{ marginBottom:20, padding:"14px 18px", background:"#FFF8EC", border:"1px solid #F0C070", borderRadius:12, display:"flex", gap:12, alignItems:"flex-start" }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:"#C47E17", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>3</div>
          <div>
            <div style={{ fontSize:13, fontWeight:500, color:"#8A5600", marginBottom:4 }}>Tier 3 — Basket Minimum: the Maslow basket is the operative floor</div>
            <div style={{ fontSize:12, color:"#8A5600", lineHeight:1.7 }}>
              Prevailing wages (<strong>{unitFmt(result.wages.realWageP50)}</strong>) fall below the dignity basket (<strong>{unitFmt(result.costBasket.totalWithBuffer)}</strong>). Workers cannot meet their full needs at the prevailing rate.
            </div>
          </div>
        </div>
      )}

      {/* Detail panels */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }} className="detail-grid">
        <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px" }}>
          <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom:4 }}>Cost Breakdown</div>
          <div style={{ fontSize:12, color:"#6B7F90", marginBottom:16 }}>Family of {result.input.familySize} · INR · shown {unit}</div>
          {Object.entries(MASLOW_META).map(([key, meta]) => (
            <CostBar key={key} label={meta.label} icon={meta.icon} value={toUnit(result.costBasket[key])} total={toUnit(result.costBasket.totalWithBuffer)} maslow={meta.maslow} />
          ))}
          <div style={{ marginTop:12, paddingTop:12, borderTop:"1px solid rgba(15,35,54,0.1)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontSize:13, color:"#4A6178" }}>Maslow basket + 15% buffer</span>
            <span style={{ fontSize:15, fontWeight:700, color:"#0F2336" }}>{unitFmt(result.costBasket.totalWithBuffer)}</span>
          </div>
        </div>

        <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px" }}>
          <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom:4 }}>Maslow Pyramid</div>
          <div style={{ fontSize:12, color:"#6B7F90", marginBottom:16 }}>Spending distribution · {result.lifestyle.tier} tier worker</div>
          <MaslowPyramid maslowTierShares={result.maslowTierShares} spendingShares={result.spendingShares} />
          <div style={{ marginTop:16, padding:"12px 16px", background:"#F7F9FB", borderRadius:10 }}>
            <div style={{ fontSize:12, color:"#6B7F90", marginBottom:6 }}>Pyramid interpretation</div>
            <div style={{ fontSize:12, color:"#0F2336", lineHeight:1.6 }}>
              {result.lifestyle.score < 4
                ? `At lifestyle score ${result.lifestyle.score.toFixed(1)}, physiological needs dominate — ${result.maslowTierShares.Physiological}% of spending is on food and energy.`
                : result.lifestyle.score >= 7
                ? `At lifestyle score ${result.lifestyle.score.toFixed(1)}, the pyramid is tall. Esteem spending (leisure) takes ${result.maslowTierShares.Esteem}%.`
                : `At lifestyle score ${result.lifestyle.score.toFixed(1)}, spending is balanced. Safety needs (${result.maslowTierShares.Safety}%) are the largest single category.`}
            </div>
          </div>
        </div>
      </div>

      {/* Wage comparison */}
      <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px", marginTop:20 }}>
        <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom:4 }}>Wage comparison</div>
        <div style={{ fontSize:12, color:"#6B7F90", marginBottom:16 }}>INR shown {unit} — dignity need vs market reality</div>
        <WageComparison wages={result.wages} dwi={result.dwi} toUnit={toUnit} unitLabel={unitLabel} />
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

      {/* Code on Wages compliance notes */}
      {(result.wages.isPieceRate || result.wages.ctcDistortionRisk || result.wages.overtimeRisk) && (
        <div style={{ marginTop:16, background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"16px 20px" }}>
          <div style={{ fontSize:12, fontWeight:500, color:"#0F2336", marginBottom:10 }}>Code on Wages 2019 — compliance notes for this industry</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {result.wages.isPieceRate && (
              <div style={{ padding:"8px 12px", background:"#FFF8EC", borderRadius:8, borderLeft:"3px solid #C47E17" }}>
                <div style={{ fontSize:11, color:"#8A5600", lineHeight:1.6 }}>
                  <strong>Piece-rate industry.</strong> Workers are paid per unit produced. Under Code on Wages 2019 Section 12, they must receive at least the time-rate minimum — but enforcement is weak in informal piece-rate work.
                </div>
              </div>
            )}
            {result.wages.ctcDistortionRisk && (
              <div style={{ padding:"8px 12px", background:"#EEF6FF", borderRadius:8, borderLeft:"3px solid #1A4F7A" }}>
                <div style={{ fontSize:11, color:"#0C447C", lineHeight:1.6 }}>
                  <strong>CTC structure risk.</strong> Under Code on Wages 2019 Section 2, statutory wages (basic + DA) must form at least 50% of total CTC. The gross market wage shown may overstate effective purchasing power by 30–50%.
                </div>
              </div>
            )}
            {result.wages.overtimeRisk && (
              <div style={{ padding:"8px 12px", background:"#F0F9F6", borderRadius:8, borderLeft:"3px solid #0E7C69" }}>
                <div style={{ fontSize:11, color:"#0A5C4D", lineHeight:1.6 }}>
                  <strong>Overtime risk.</strong> This industry commonly involves working hours exceeding 8 hours/day. Under Code on Wages 2019 Section 14, overtime must be paid at twice the normal rate.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline disclaimer */}
      <div style={{ marginTop:16, padding:"10px 14px", background:"#F7F9FB", borderRadius:8 }}>
        <div style={{ fontSize:10, color:"#9BA8B5", lineHeight:1.7 }}>
          <strong style={{ color:"#6B7F90" }}>For reference only.</strong>{" "}
          This result is produced by a scientific model and does not constitute a legally binding wage rate, government notification, or legal advice. Always refer to official government notifications for statutory minimum wages applicable in your jurisdiction.
        </div>
      </div>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

// ── Burger Menu ───────────────────────────────────────────────────────────────

function BurgerMenu({ open, onClose, lang, setLang }) {
  const scrollTo = (id) => {
    onClose();
    if (!id) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 220);
  };

  const items = [
    { icon: "🏠", label: "Home",             labelHi: "होम",                action: () => scrollTo(null) },
    { icon: "📖", label: "Our Methodology",  labelHi: "हमारी पद्धति",        action: () => scrollTo("methodology") },
    { icon: "💡", label: "Why It Matters",   labelHi: "यह क्यों मायने रखता है", action: () => scrollTo("why-it-matters") },
  ];

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", zIndex:200, opacity:open?1:0, pointerEvents:open?"auto":"none", transition:"opacity 0.25s ease" }} />

      {/* Drawer */}
      <div style={{ position:"fixed", top:0, left:0, height:"100%", width:270, background:"#fff", zIndex:201, transform:open?"translateX(0)":"translateX(-100%)", transition:"transform 0.25s ease", display:"flex", flexDirection:"column", boxShadow:"4px 0 20px rgba(0,0,0,0.15)" }}>
        {/* Header */}
        <div style={{ background:"#0F2336", padding:"18px 20px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:28, height:28, background:"rgba(255,255,255,0.15)", borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:11, fontWeight:700 }}>DW</div>
            <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:15, color:"#fff" }}>Dignity Index</span>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"#A8C4D8", fontSize:20, cursor:"pointer", padding:"0 4px", lineHeight:1 }} aria-label="Close menu">✕</button>
        </div>

        {/* Nav items */}
        <nav style={{ flex:1, padding:"12px 0" }}>
          {items.map((item) => (
            <button key={item.label} onClick={item.action}
              style={{ width:"100%", display:"flex", alignItems:"center", gap:14, padding:"14px 22px", background:"none", border:"none", textAlign:"left", cursor:"pointer", fontFamily:"inherit", borderBottom:"1px solid rgba(15,35,54,0.06)", transition:"background 0.15s" }}
              onMouseEnter={e=>e.currentTarget.style.background="#F7F9FB"}
              onMouseLeave={e=>e.currentTarget.style.background="none"}>
              <span style={{ fontSize:18, width:24, textAlign:"center", flexShrink:0 }}>{item.icon}</span>
              <div>
                <div style={{ fontSize:14, color:"#0F2336", fontWeight:500 }}>{lang==="hi"?item.labelHi:item.label}</div>
              </div>
            </button>
          ))}
        </nav>

        {/* Language toggle */}
        <div style={{ padding:"16px 22px", borderTop:"1px solid rgba(15,35,54,0.08)" }}>
          <div style={{ fontSize:11, color:"#6B7F90", marginBottom:8, textTransform:"uppercase", letterSpacing:"0.06em" }}>Language</div>
          <div style={{ display:"flex", gap:8 }}>
            {["en","hi"].map(l => (
              <button key={l} onClick={()=>setLang(l)}
                style={{ flex:1, padding:"8px 0", borderRadius:8, border:"1px solid", borderColor:lang===l?"#0F2336":"rgba(15,35,54,0.2)", background:lang===l?"#0F2336":"transparent", color:lang===l?"#fff":"#4A6178", fontSize:13, fontWeight:lang===l?600:400, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s" }}>
                {l==="en"?"EN":"हिं"}
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:"12px 22px", borderTop:"1px solid rgba(15,35,54,0.08)", background:"#F7F9FB" }}>
          <div style={{ fontSize:10, color:"#9BA8B5", lineHeight:1.6 }}>Dignity Index · 🇮🇳 India<br/>Patent Pending · Built by Priyank Mohan</div>
        </div>
      </div>
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [lang,       setLang]       = useState("en");
  const [industry,   setIndustry]   = useState("");
  const [region,     setRegion]     = useState("");
  const [family,     setFamily]     = useState("3");
  const [loading,    setLoading]    = useState(false);
  const [result,     setResult]     = useState(null);
  const [error,      setError]      = useState("");
  const [menuOpen,   setMenuOpen]   = useState(false);
  const sessionRef   = useRef(null);
  const sessionStart = useRef(null);

  // ── Session audit ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    let sid = sessionStorage.getItem("dwi_session_id");
    if (!sid) { sid = genUUID(); sessionStorage.setItem("dwi_session_id", sid); }
    sessionRef.current = sid;
    sessionStart.current = new Date().toISOString();
    sendAudit({ session_id: sid, event_type: "session_start", session_started_at: sessionStart.current });

    const onUnload = () => {
      navigator.sendBeacon("/api/audit", JSON.stringify({ session_id: sid, event_type: "session_end", session_started_at: sessionStart.current }));
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  // Close menu on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Translations
  const T = {
    en: {
      kg_pro: "Knowledge & Professional", svc_mid: "Services & Mid-tier", inf_pri: "Informal & Primary",
      rg_metro: "Major Cities / Urban", rg_tier1: "Tier 1 Cities & States",
      rg_tier2: "Tier 2 Cities & States", rg_tier3: "Rural / Tier 3",
    },
    hi: {
      kg_pro: "ज्ञान और पेशेवर", svc_mid: "सेवाएं और मध्य-स्तर", inf_pri: "अनौपचारिक और प्राथमिक",
      rg_metro: "प्रमुख शहर / शहरी", rg_tier1: "टियर 1 शहर और राज्य",
      rg_tier2: "टियर 2 शहर और राज्य", rg_tier3: "ग्रामीण / टियर 3",
    },
  };
  const t = T[lang];

  const IND_HI = {
    IT_Software:"आईटी / सॉफ्टवेयर", Finance_Banking:"वित्त और बैंकिंग",
    Legal_Consulting:"कानूनी और परामर्श", Ecommerce:"ई-कॉमर्स",
    Media_Entertainment:"मीडिया और मनोरंजन", Pharmaceuticals:"फार्मास्यूटिकल्स",
    Healthcare_Private:"स्वास्थ्य सेवा (निजी)", Government_PSU:"सरकार / सार्वजनिक क्षेत्र",
    Education_Private:"शिक्षा (निजी)", Manufacturing_Heavy:"विनिर्माण (भारी)",
    Mining:"खनन", Retail_Trade:"खुदरा और व्यापार",
    Transport_Logistics:"परिवहन और लॉजिस्टिक्स", Hospitality:"आतिथ्य और खाद्य सेवाएं",
    Manufacturing_Light:"विनिर्माण (हल्का)", Construction:"निर्माण",
    Textiles_Garment:"वस्त्र और परिधान", Pottery_Handicraft:"मिट्टी के बर्तन और हस्तशिल्प",
    Aquaculture_Seafood:"जलकृषि और समुद्री भोजन", Domestic_Workers:"घरेलू कामगार",
    Brick_Kiln:"ईंट भट्ठा", Salt_Farming:"नमक खेती", Beedi_Manufacturing:"बीड़ी निर्माण",
    Gems_Jewellery:"रत्न और आभूषण", Security_Services:"सुरक्षा सेवाएं",
    Auto_Components:"ऑटो कंपोनेंट्स", Agriculture:"कृषि और खेती", Plantations:"बागान (चाय/कॉफी)",
  };

  const REG_HI = {
    Delhi:"दिल्ली", Maharashtra:"महाराष्ट्र", Karnataka:"कर्नाटक",
    Tamil_Nadu:"तमिल नाडु", Telangana:"तेलंगाना", Gujarat:"गुजरात",
    Haryana:"हरियाणा", Punjab:"पंजाब", Kerala:"केरल",
    Andhra_Pradesh:"आंध्र प्रदेश", West_Bengal:"पश्चिम बंगाल",
    Rajasthan:"राजस्थान", Uttar_Pradesh:"उत्तर प्रदेश",
    Madhya_Pradesh:"मध्य प्रदेश", Bihar:"बिहार", Odisha:"ओडिशा",
    Assam:"असम", Jharkhand:"झारखंड", Chhattisgarh:"छत्तीसगढ़",
    Uttarakhand:"उत्तराखंड", Goa:"गोवा", Himachal_Pradesh:"हिमाचल प्रदेश",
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
  };

  const getIndLabel = (ind) => lang==="hi" ? (IND_HI[ind.value]||ind.label) : ind.label;
  const getRegLabel = (reg) => lang==="hi" ? (REG_HI[reg.value]||reg.label) : reg.label;

  const regions = REGIONS_BY_COUNTRY[COUNTRY] || [];
  const availableIndustries = INDUSTRIES.filter(i => i.available.includes(COUNTRY));

  const industryGroups = useMemo(() => [
    { label: t.kg_pro,  items: availableIndustries.filter(i => i.lifestyle >= 7) },
    { label: t.svc_mid, items: availableIndustries.filter(i => i.lifestyle >= 4 && i.lifestyle < 7) },
    { label: t.inf_pri, items: availableIndustries.filter(i => i.lifestyle < 4) },
  ], [lang]);

  const regionGroups = useMemo(() => {
    const grpMap = { metro: t.rg_metro, tier1: t.rg_tier1, tier2: t.rg_tier2, tier3: t.rg_tier3 };
    const groups = {};
    for (const r of regions) {
      if (!groups[r.tier]) groups[r.tier] = [];
      groups[r.tier].push(r);
    }
    return Object.entries(groups).map(([tier, items]) => ({ label: grpMap[tier]||tier, items }));
  }, [lang]);

  const handleSubmit = useCallback(async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!industry || !region) {
      setError(lang==="hi" ? "कृपया एक उद्योग और एक क्षेत्र दोनों चुनें।" : "Please select both an industry and a region.");
      return;
    }
    setError(""); setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/dwi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country: COUNTRY, industry, region, familySize: parseInt(family) }),
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error(`Server returned an unexpected response (status ${res.status}).`); }
      if (!res.ok) throw new Error(data.error || "Server error");
      setResult(data);
      // Audit the query
      if (sessionRef.current) {
        sendAudit({ session_id: sessionRef.current, event_type: "query", industry, region, family_size: parseInt(family), session_started_at: sessionStart.current });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [industry, region, family, lang]);

  useEffect(() => {
    if (result && industry && region) handleSubmit(null);
  }, [family]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Head>
        <title>Dignity Index — India</title>
        <meta name="description" content="Estimate the monthly cost of a dignified life for any industry and state across India." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      {/* Burger Menu Drawer */}
      <BurgerMenu open={menuOpen} onClose={() => setMenuOpen(false)} lang={lang} setLang={setLang} />

      {/* Nav — single-row, no wrapping */}
      <nav style={{ borderBottom:"1px solid rgba(15,35,54,0.1)", background:"#fff", position:"sticky", top:0, zIndex:100 }}>
        <div className="container" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", height:52, gap:8 }}>

          {/* Left: hamburger + logo */}
          <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
            <button onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              style={{ width:36, height:36, border:"none", background:"none", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:5, padding:0, borderRadius:6 }}
              onMouseEnter={e=>e.currentTarget.style.background="#F0F4F8"}
              onMouseLeave={e=>e.currentTarget.style.background="none"}>
              <span style={{ display:"block", width:20, height:2, background:"#0F2336", borderRadius:2 }} />
              <span style={{ display:"block", width:20, height:2, background:"#0F2336", borderRadius:2 }} />
              <span style={{ display:"block", width:20, height:2, background:"#0F2336", borderRadius:2 }} />
            </button>
            <div style={{ width:28, height:28, background:"#0F2336", borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:11, fontWeight:700 }}>DW</div>
            <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:16, color:"#0F2336", whiteSpace:"nowrap" }}>Dignity Index</span>
            <span style={{ fontSize:10, padding:"2px 6px", background:"#EEF3F8", color:"#4A6178", borderRadius:8, fontWeight:500 }}>v2</span>
          </div>

          {/* Right: desktop nav links + language */}
          <div style={{ display:"flex", alignItems:"center", gap:2 }} className="nav-links">
            <a href="#methodology" className="nav-link"
              style={{ fontSize:12, color:"#4A6178", textDecoration:"none", padding:"4px 10px", whiteSpace:"nowrap", fontFamily:"inherit", borderRadius:6 }}>
              {lang==="hi"?"पद्धति":"Methodology"}
            </a>
            <a href="#why-it-matters" className="nav-link"
              style={{ fontSize:12, color:"#4A6178", textDecoration:"none", padding:"4px 10px", whiteSpace:"nowrap", fontFamily:"inherit", borderRadius:6 }}>
              {lang==="hi"?"यह क्यों मायने रखता है":"Why It Matters"}
            </a>
            <span style={{ color:"rgba(15,35,54,0.2)", padding:"0 4px" }}>|</span>
            {["en","hi"].map(l => (
              <button key={l} onClick={() => setLang(l)}
                style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, color:lang===l?"#0F2336":"#6B7F90", fontWeight:lang===l?700:400, padding:"4px 6px", fontFamily:"inherit", borderBottom:lang===l?"2px solid #0F2336":"2px solid transparent" }}>
                {l==="en"?"EN":"हिं"}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ background:"#0F2336", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,5vw,40px)", lineHeight:1.2, marginBottom:12, fontWeight:400 }}>
            What does it cost to live <em style={{ color:"#5BB8A0" }}>with dignity?</em>
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:520 }}>
            Dignity Index estimates what a dignified life actually costs — broken down by Maslow's hierarchy of needs, grounded in real cost-of-living data across India. Then it shows you how wages compare.
          </p>
          <div style={{ marginTop:12, display:"flex", alignItems:"center", gap:8 }}>
            <span style={{ fontSize:12, color:"#5BB8A0", fontWeight:500 }}>🇮🇳 India</span>
            <span style={{ fontSize:12, color:"rgba(168,196,216,0.5)" }}>·</span>
            <span style={{ fontSize:12, color:"#A8C4D8" }}>Minimum wages updated April 2026</span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="container" style={{ padding:"24px 16px 60px" }}>

        {/* Calculator form */}
        <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"22px 20px", marginBottom:24 }}>
          <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:"#0F2336", marginBottom:4 }}>
            {lang==="hi"?"गणना करें":"Calculate"}
          </h2>
          <p style={{ fontSize:12, color:"#6B7F90", marginBottom:20 }}>
            {lang==="hi"?"उद्योग और राज्य चुनें · गरिमापूर्ण जीवन की लागत जानें":"Select an industry and state to estimate the cost of a dignified life"}
          </p>

          <div className="form-row" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
            <div>
              <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
                {lang==="hi"?"उद्योग":"Industry"}
              </label>
              <select value={industry} onChange={e => setIndustry(e.target.value)}
                style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:13, color:industry?"#0F2336":"#9BA8B5", background:"#fff", fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}>
                <option value="">{lang==="hi"?"उद्योग चुनें…":"Select industry…"}</option>
                {industryGroups.map(g => (
                  <optgroup key={g.label} label={g.label}>
                    {g.items.map(i => <option key={i.value} value={i.value}>{getIndLabel(i)}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
                {lang==="hi"?"राज्य":"State"}
              </label>
              <select value={region} onChange={e => setRegion(e.target.value)}
                style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:13, color:region?"#0F2336":"#9BA8B5", background:"#fff", fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}>
                <option value="">{lang==="hi"?"राज्य चुनें…":"Select state…"}</option>
                {regionGroups.map(g => (
                  <optgroup key={g.label} label={g.label}>
                    {g.items.map(r => <option key={r.value} value={r.value}>{getRegLabel(r)}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row" style={{ display:"grid", gridTemplateColumns:"1fr", gap:12 }}>
            <div>
              <label style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11, fontWeight:600, color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
                <span>{lang==="hi"?"परिवार का आकार":"Family Size"}</span>
                <span style={{ fontSize:13, fontWeight:700, color:"#0F2336", textTransform:"none", letterSpacing:0 }}>
                  {family} {family==="1"?(lang==="hi"?"व्यक्ति":"person"):(lang==="hi"?"लोग":"people")}
                  {family==="3" && <span style={{ fontWeight:400, color:"#6B7F90", fontSize:11 }}> · Anker reference</span>}
                </span>
              </label>
              <div style={{ position:"relative", paddingBottom:16 }}>
                <input type="range" min="1" max="6" value={family} onChange={e => setFamily(e.target.value)}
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
              <button onClick={handleSubmit} disabled={loading}
                style={{ width:"100%", height:44, borderRadius:10, background:loading?"#4A6178":"#0F2336", color:"#fff", border:"none", fontSize:14, fontWeight:500, cursor:loading?"not-allowed":"pointer", fontFamily:"inherit", transition:"background 0.2s", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                {loading
                  ? (<><span style={{ width:13, height:13, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:"50%", animation:"spin 0.7s linear infinite", display:"inline-block" }} />{lang==="hi"?"गणना हो रही है…":"Computing…"}</>)
                  : (lang==="hi" ? "गरिमापूर्ण जीवन की लागत जानें →" : "Estimate Cost of Dignified Living →")}
              </button>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign:"center", padding:"60px 0", color:"#6B7F90" }}>
            <div style={{ width:44, height:44, border:"3px solid #EEF3F8", borderTopColor:"#0F2336", borderRadius:"50%", animation:"spin 0.8s linear infinite", margin:"0 auto 16px" }} />
            <div style={{ fontSize:15, color:"#0F2336" }}>Calculating…</div>
          </div>
        )}

        {result && <ResultPanel result={result} t={t} />}

        {/* Priority Tier Guide */}
        <div style={{ marginTop:40, background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, overflow:"hidden" }}>
          <div style={{ background:"#0F2336", padding:"18px 22px" }}>
            <div style={{ fontSize:15, fontWeight:600, color:"#fff", marginBottom:4 }}>
              {lang==="hi"?"प्राथमिकता स्तरों को समझें":"Understanding the Priority Tiers"}
            </div>
            <div style={{ fontSize:12, color:"#A8C4D8", lineHeight:1.6 }}>
              {lang==="hi"
                ? "गरिमा सूचकांक मास्लो टोकरी, कानूनी न्यूनतम वेतन और प्रचलित बाजार वेतन के बीच तीन-तरफा तुलना का उपयोग करता है।"
                : "Dignity Index uses a three-way comparison between the Maslow cost basket, the legal minimum wage, and the prevailing market wage to classify every result into one of four priority tiers."}
            </div>
          </div>
          <div className="tier-grid" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:0 }}>
            {[
              { num:1, short:"Dignity Met",    border:"#0E7C69", bg:"#F0F9F6", text:"#0A5C4D", numBg:"#0E7C69", headline:"Maslow basket is the operative floor", rule:"Prevailing wage ≥ DWI basket",           meaning:"Employers are paying at or above the dignity standard.", action:"No intervention required. Monitor for drift.", example:"IT / Software · Bangalore" },
              { num:2, short:"Law Protecting", border:"#1A4F7A", bg:"#EEF6FF", text:"#0C447C", numBg:"#1A4F7A", headline:"Legal minimum is the operative floor", rule:"Legal min ≥ Maslow basket",              meaning:"The law already mandates more than bare needs require.", action:"Ensure legal minimum is actually enforced and paid.", example:"Plantations · Himachal Pradesh" },
              { num:3, short:"Basket Minimum", border:"#C47E17", bg:"#FFF8EC", text:"#8A5600", numBg:"#C47E17", headline:"Maslow basket is the operative floor", rule:"Maslow basket > Prevailing wage",         meaning:"Market wages fall below the dignity basket.", action:"Advocate for wages at or above the DWI basket.", example:"Textiles · Madhya Pradesh" },
              { num:4, short:"Dignity Crisis", border:"#B33A2A", bg:"#FEF2F0", text:"#B33A2A", numBg:"#B33A2A", headline:"Both basket and legal min are unmet",  rule:"Prevailing < basket AND < legal min",     meaning:"The most critical outcome. Enforcement failure and wage inadequacy coexist.", action:"Urgent: legal enforcement AND wage reform needed.", example:"Agriculture · Uttar Pradesh" },
            ].map((tier, idx) => (
              <div key={tier.num} style={{ borderTop:`3px solid ${tier.border}`, borderRight:idx<3?"1px solid rgba(15,35,54,0.08)":"none", padding:"18px 16px", background:tier.bg }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                  <div style={{ width:28, height:28, borderRadius:"50%", background:tier.numBg, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 }}>{tier.num}</div>
                  <div style={{ fontSize:12, fontWeight:600, color:tier.text, textTransform:"uppercase", letterSpacing:"0.06em" }}>{tier.short}</div>
                </div>
                <div style={{ fontSize:12, fontWeight:500, color:tier.text, marginBottom:6 }}>{tier.headline}</div>
                <div style={{ fontSize:11, color:tier.text, background:`${tier.border}18`, borderRadius:6, padding:"4px 8px", marginBottom:10, fontFamily:"monospace" }}>{tier.rule}</div>
                <div style={{ fontSize:12, color:"#4A6178", lineHeight:1.6, marginBottom:8 }}>{tier.meaning}</div>
                <div style={{ fontSize:11, color:"#6B7F90", marginBottom:8 }}><strong style={{ color:"#0F2336" }}>Action:</strong> {tier.action}</div>
                <div style={{ fontSize:11, color:"#6B7F90" }}><strong style={{ color:"#0F2336" }}>Example:</strong> {tier.example}</div>
              </div>
            ))}
          </div>
          <div style={{ padding:"14px 22px", borderTop:"1px solid rgba(15,35,54,0.08)", background:"#F7F9FB", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
            <span style={{ fontSize:11, color:"#6B7F90" }}>DWI priority order:</span>
            {[{label:"Maslow basket",color:"#0E7C69"},{label:"Legal minimum",color:"#1A4F7A"},{label:"Prevailing wage",color:"#6B7F90"}].map((item,i) => (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:4 }}>
                {i>0 && <span style={{ color:"#9BA8B5", fontSize:12 }}>›</span>}
                <span style={{ fontSize:11, fontWeight:500, color:item.color, padding:"2px 8px", background:`${item.color}15`, borderRadius:10, border:`1px solid ${item.color}30` }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Methodology Section */}
      <div id="methodology" style={{ background:"#fff", borderTop:"4px solid #0F2336", padding:"56px 0" }}>
        <div className="container">
          <div style={{ maxWidth:800, margin:"0 auto" }}>
            <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"#0F2336", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8", marginBottom:10 }}>How It Works</div>
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,4vw,34px)", color:"#0F2336", marginBottom:8, fontWeight:400 }}>
              {lang==="hi"?"पद्धति":"Methodology"}
            </h2>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.8, marginBottom:32 }}>
              {lang==="hi"
                ? "गरिमा वेतन सूचकांक एक तीन-चरणीय वैज्ञानिक मॉडल है जो प्रति-कर्मचारी टेक-होम वेतन का अनुमान लगाता है।"
                : "Dignity Index uses a three-stage scientific model to estimate what a dignified life actually costs — industry by industry, state by state. Rather than starting from wages (what people are paid), it starts from needs (what people must spend) and works backward to what income is required to meet those needs."}
            </p>

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:20, marginBottom:40 }}>
              {[
                { num:"01", color:"#1A4F7A", title:"Industry Lifestyle Classification", body:"Every industry is assigned a lifestyle score (1–10) reflecting the typical standard of living of workers in that sector. This also determines whether childcare is a direct cost: below L=4.0 (Basic tier — agriculture, construction, brick kilns), childcare is not a market expense." },
                { num:"02", color:"#0E7C69", title:"Maslow Cost Estimation", body:"Nine spending categories — food, energy, housing, healthcare, transport, mobile/internet, childcare (where applicable), social, leisure — mapped to Maslow's hierarchy. The total household basket is divided by estimated earners per household to give a per-worker figure." },
                { num:"03", color:"#7B52AB", title:"Grounding & Verdict", body:"The per-worker cost basket is compared against prevailing wages (P25/P50/P75) and the applicable legal minimum wage to produce a Priority Tier verdict (1–4) and a confidence score adjusted for data coverage." },
              ].map((s) => (
                <div key={s.num} style={{ background:"#F7F9FB", borderRadius:12, padding:"20px 18px", borderTop:`3px solid ${s.color}` }}>
                  <div style={{ fontSize:28, fontWeight:700, color:"rgba(15,35,54,0.12)", fontFamily:"'DM Serif Display',serif", marginBottom:8 }}>{s.num}</div>
                  <div style={{ fontSize:14, fontWeight:600, color:"#0F2336", marginBottom:8 }}>{s.title}</div>
                  <div style={{ fontSize:12, color:"#4A6178", lineHeight:1.7 }}>{s.body}</div>
                </div>
              ))}
            </div>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", marginBottom:16, fontWeight:400 }}>How to Interpret Results</h3>
            <p style={{ fontSize:13, color:"#4A6178", lineHeight:1.8, marginBottom:16 }}>
              Every result shows five outputs: the Dignified Cost of Living (per-earner monthly estimate), the Legal Minimum Wage, the Prevailing Market Wage (P25/P50/P75), a Priority Tier (1–4), and a model confidence score adjusted for data coverage.
            </p>
            <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.7, padding:"12px 16px", background:"#F7F9FB", borderRadius:8, marginBottom:40 }}>
              <strong style={{ color:"#4A6178" }}>Important:</strong> The Dignified Cost of Living is a per-earner, post-tax monthly figure — what one earning member must actually receive to cover the household's needs at their lifestyle level. It is not a gross CTC. Employers should add ~24% for employer-side PF (12%) and ESIC (3.25%) plus applicable income tax.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", marginBottom:16, fontWeight:400 }}>Data Sources</h3>
            <p style={{ fontSize:13, color:"#4A6178", lineHeight:1.8, marginBottom:20 }}>
              DWI cost baskets are calibrated from authoritative national data sources and validated against the Anker Methodology living wage benchmarks published by the Global Living Wage Coalition. Minimum wage floors are sourced from official government notifications and updated biannually following Central Government VDA revision cycles.
            </p>
            {[
              { flag:"🇮🇳", country:"India", sources:[
                { label:"CLC Central Sphere — VDA Revision April 2026", desc:"Official minimum wage notification, CPI-IW 424.80, effective 01/04/2026.", url:"https://clc.gov.in/clc/min-wages" },
                { label:"State Government Minimum Wage Notifications 2025–26", desc:"All 28 states + 8 Union Territories, covering industry-specific and area-specific rates.", url:"https://labour.gov.in/wagecell" },
                { label:"Annual Survey of Industries (ASI) 2022–23", desc:"Industry-level wage distribution data (P25, P50, P75) from Ministry of Statistics.", url:"https://mospi.gov.in/web/mospi/annual-survey-of-industries" },
                { label:"Code on Wages, 2019", desc:"Statutory framework for minimum wages, overtime, piece-rate floors, and wage definitions.", url:"https://labour.gov.in/sites/default/files/TheCodeonWages2019.pdf" },
              ]},
              { flag:"🌐", country:"Methodology Reference", sources:[
                { label:"Anker & Anker (2017) — Living Wages Around the World", desc:"The Global Living Wage Coalition (GLWC) Anker Methodology. The DWI is validated against GLWC published benchmarks for India.", url:"https://www.globallivingwage.org/anker-methodology/" },
                { label:"MIT Living Wage Institute (2026) — Living Wage Benchmark Series", desc:"Technical framework for cost component selection. Informed the DWI's addition of mobile/internet and childcare as separate basket components.", url:"https://livingwage.mit.edu" },
                { label:"Maslow, A.H. (1943) — A Theory of Human Motivation", desc:"Theoretical foundation for the DWI cost basket structure and lifestyle amplification model.", url:"https://psychclassics.yorku.ca/Maslow/motivation.htm" },
                { label:"ILO ILOSTAT — Sectoral Wage Data", desc:"International Labour Organization wage statistics used for cross-country validation.", url:"https://ilostat.ilo.org/topics/wages/" },
              ]},
            ].map(section => (
              <div key={section.country} style={{ marginBottom:24 }}>
                <div style={{ fontSize:14, fontWeight:600, color:"#0F2336", marginBottom:10, display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:20 }}>{section.flag}</span> {section.country}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {section.sources.map(s => (
                    <div key={s.label} style={{ padding:"12px 14px", background:"#F7F9FB", borderRadius:8, borderLeft:"2px solid rgba(15,35,54,0.15)" }}>
                      <a href={s.url} target="_blank" rel="noreferrer" style={{ fontSize:12, fontWeight:600, color:"#1A4F7A", textDecoration:"none", display:"block", marginBottom:3 }}>{s.label} ↗</a>
                      <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.6 }}>{s.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Why It Matters Section */}
      <div id="why-it-matters" style={{ background:"#fff", borderTop:"4px solid #5BB8A0", padding:"56px 0" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,4vw,38px)", color:"#0F2336", marginBottom:8, fontWeight:400, lineHeight:1.2 }}>
              {lang==="hi" ? "जो खाई दिखती नहीं, वो बंद नहीं होती" : "The wage gap you cannot see is the one you cannot close"}
            </h2>

            <p style={{ fontSize:16, color:"#0F2336", lineHeight:1.9, marginBottom:24, fontWeight:400 }}>
              In India's agricultural heartland — Uttar Pradesh, Bihar, Rajasthan — prevailing wages for unskilled agricultural workers frequently fall below even the statutory minimum wage, itself a figure that has not historically kept pace with the actual cost of living. A worker may receive the notified minimum wage and still be unable to afford food, healthcare, and transport for a family of three.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:24 }}>
              This is not a story about a lawbreaker. It is a story about a law that was never designed to be enough.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>The frameworks exist. The gap persists.</h3>
            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              Richard and Martha Anker spent over a decade developing a rigorous, peer-reviewed methodology for estimating living wages — the Anker Methodology, now adopted by the Global Living Wage Coalition and used by organisations like Fairtrade International, Rainforest Alliance, and the Forest Stewardship Council. The ILO publishes ILOSTAT. National statistics offices publish household expenditure surveys. The data exists.
            </p>
            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              But a single Anker Methodology living wage study costs between $20,000 and $50,000, takes months to complete, and produces a PDF report. A PDF that a brick kiln contractor in Jharkhand will never read. A PDF that a supply chain compliance officer at a mid-size apparel brand cannot query against a live supplier database. The frameworks are robust. The access is not.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>Compliance is not the same as dignity.</h3>
            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The most stubborn feature of India's informal economy is the coexistence of technical compliance with genuine deprivation. In the salt farming regions of Kutch, piece-rate workers earn between ₹4,000 and ₹7,000 a month during the harvest season — wages set by informal convention, not statute, and rarely challenged because neither the worker nor the contractor has access to any tool that tells them what a dignified wage would actually look like for that location, that family, that time of year.
            </p>
            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              This is the problem that no law alone can solve. Awareness must precede advocacy. A worker who does not know she is underpaid cannot negotiate. An employer who has never seen a living wage benchmark for his sector cannot act on one.
            </p>

            <h3 style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", margin:"36px 0 14px", fontWeight:400 }}>What we are doing about it.</h3>
            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:20 }}>
              The Dignity Wage Index is an independent research initiative. We are researchers and technologists who believe that access to credible, real-time, location-specific wage information is a foundational prerequisite for everything else — advocacy, accountability, policy, and negotiation.
            </p>
            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.9, marginBottom:32 }}>
              We built a scientific model — grounded in Maslow's hierarchy of human needs, calibrated against statutory minimum wages and real wage data, and validated against the Anker Methodology's published benchmarks — that can produce a dignified living cost estimate for any industry-state combination in under ten seconds, for free, updated twice yearly as government notifications change. We built it in Hindi, because the workers who need it most do not read English.
            </p>

            <div style={{ borderLeft:"3px solid #5BB8A0", paddingLeft:20, marginBottom:0 }}>
              <p style={{ fontSize:15, fontStyle:"italic", color:"#0F2336", lineHeight:1.9, margin:0 }}>
                "Necessitous men are not free men."
              </p>
              <p style={{ fontSize:12, color:"#6B7F90", marginTop:6, margin:"6px 0 0" }}>— Franklin D. Roosevelt, 1944. Quoted in Anker &amp; Anker (2017), Living Wages Around the World.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Legal disclaimer */}
      <div style={{ background:"#F7F9FB", borderTop:"1px solid rgba(15,35,54,0.08)", padding:"16px 0" }}>
        <div className="container">
          <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.8, textAlign:"center", maxWidth:760, margin:"0 auto" }}>
            <strong style={{ color:"#4A6178" }}>Legal Disclaimer.</strong>{" "}
            The Dignity Index (DWI) is the output of an independent scientific model based on Maslow's hierarchy of human needs, publicly available wage data, and cost-of-living indices. It does not constitute legal advice, a government-approved wage recommendation, or a statutory minimum wage notification under the Code on Wages, 2019 or any other legislation. Results are for reference and research purposes only. Always refer to official government notifications for legally binding wage rates.
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop:"1px solid rgba(15,35,54,0.1)", background:"#fff", padding:"16px 0" }}>
        <div className="container" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
          <div style={{ fontSize:11, color:"#6B7F90" }}>
            {lang==="hi" ? "गरिमा सूचकांक · निर्मित: प्रियंक मोहन · पेटेंट लंबित" : "Dignity Index · Built by Priyank Mohan · Patent Pending"}
          </div>
          <div style={{ fontSize:11, color:"#9BA8B5" }}>🇮🇳 India · Minimum wages April 2026</div>
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        select:focus { outline: 2px solid #1A4F7A; outline-offset: 2px; }
        .nav-link:hover { color: #0F2336 !important; background: #F0F4F8; }

        /* Mobile: stack form, collapse tier grid, hide desktop nav links */
        @media (max-width: 640px) {
          .form-row { grid-template-columns: 1fr !important; }
          .tier-grid { grid-template-columns: 1fr 1fr !important; }
          .detail-grid { grid-template-columns: 1fr !important; }
          .nav-links { display: none !important; }
        }
        @media (max-width: 400px) {
          .tier-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}
