// pages/index.js
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Head from "next/head";
import { INDUSTRIES, REGIONS_BY_COUNTRY } from "../lib/industries";
import SiteNav from "../components/SiteNav";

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
  try { await fetch("/api/audit", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), keepalive:true }); } catch {}
}

// ── Priority Hierarchy ────────────────────────────────────────────────────────
const HIERARCHY_TIER = {
  1: { number:1, bg:"#F0F9F6", border:"#0E7C69", text:"#0A5C4D", badge:"#0E7C69",
    en:{ label:"Tier 1 — Dignity Met",    short:"DIGNITY MET",    desc:"Prevailing wages meet or exceed the dignity standard. Workers can meet all Maslow needs at their lifestyle tier." },
    hi:{ label:"स्तर 1 — गरिमा प्राप्त",  short:"गरिमा प्राप्त",  desc:"प्रचलित वेतन गरिमा मानक के बराबर या उससे अधिक है। श्रमिक अपने जीवनशैली स्तर पर सभी मास्लो आवश्यकताएं पूरी कर सकते हैं।" } },
  2: { number:2, bg:"#EEF6FF", border:"#1A4F7A", text:"#0C447C", badge:"#1A4F7A",
    en:{ label:"Tier 2 — Law Protecting", short:"LAW PROTECTING", desc:"The legal minimum wage exceeds the Maslow basket — the law already mandates more than bare needs require. Dignity is met by statute." },
    hi:{ label:"स्तर 2 — कानून सुरक्षित", short:"कानून सुरक्षित", desc:"कानूनी न्यूनतम वेतन मास्लो टोकरी से अधिक है — कानून पहले से ही बुनियादी जरूरतों से ज्यादा की मांग करता है। गरिमा कानूनन सुरक्षित है।" } },
  3: { number:3, bg:"#FFF8EC", border:"#C47E17", text:"#8A5600", badge:"#C47E17",
    en:{ label:"Tier 3 — Basket Minimum", short:"BASKET MINIMUM", desc:"Prevailing wages fall below the dignity basket. The Maslow basket is the operative floor — workers cannot meet their full needs at this lifestyle tier." },
    hi:{ label:"स्तर 3 — टोकरी न्यूनतम",  short:"टोकरी न्यूनतम",  desc:"प्रचलित वेतन गरिमा टोकरी से नीचे है। मास्लो टोकरी प्रभावी न्यूनतम है — श्रमिक इस जीवनशैली स्तर पर अपनी पूरी जरूरतें पूरी नहीं कर सकते।" } },
  4: { number:4, bg:"#FEF2F0", border:"#B33A2A", text:"#B33A2A", badge:"#B33A2A",
    en:{ label:"Tier 4 — Dignity Crisis", short:"DIGNITY CRISIS", desc:"Prevailing wages fall below both the dignity basket and the legal minimum. Enforcement failure and wage inadequacy are both present." },
    hi:{ label:"स्तर 4 — गरिमा संकट",     short:"गरिमा संकट",    desc:"प्रचलित वेतन गरिमा टोकरी और कानूनी न्यूनतम दोनों से नीचे है। कानूनी उल्लंघन और वेतन अपर्याप्तता — दोनों मौजूद हैं।" } },
};

function getHierarchyTier(result) {
  const { realWageP50: p, effectiveMinWage: m } = result.wages;
  const dwi = result.dwi.monthly, basket = result.costBasket.totalWithBuffer;
  if (m >= basket && p >= m) return 2;
  if (m >= basket && p < m)  return 4;
  if (p >= dwi) return 1;
  if (p < basket && p < m) return 4;
  return 3;
}

const MASLOW_META = {
  food:       { label:"Food & Water",      icon:"🌾", maslow:"Physiological" },
  energy:     { label:"Energy",            icon:"⚡", maslow:"Physiological" },
  housing:    { label:"Housing",           icon:"🏠", maslow:"Safety"        },
  healthcare: { label:"Healthcare",        icon:"🏥", maslow:"Safety"        },
  transport:  { label:"Transport",         icon:"🚌", maslow:"Safety"        },
  social:     { label:"Social & Family",   icon:"👨‍👩‍👧", maslow:"Belonging"   },
  leisure:    { label:"Leisure & Culture", icon:"🎬", maslow:"Esteem"        },
};
const MASLOW_COLORS = { Physiological:"#0E7C69", Safety:"#1A4F7A", Belonging:"#C47E17", Esteem:"#7B52AB" };
const MASLOW_HI = { food:"भोजन और जल", energy:"ऊर्जा", housing:"आवास", healthcare:"स्वास्थ्य सेवा", transport:"परिवहन", social:"सामाजिक और परिवार", leisure:"अवकाश और संस्कृति" };
const MASLOW_TIER_HI = { Physiological:"शारीरिक", Safety:"सुरक्षा", Belonging:"सामाजिक", Esteem:"सम्मान" };

// ── Sub-components ────────────────────────────────────────────────────────────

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
  const pct = total > 0 ? (value/total)*100 : 0;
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
  const AX=140,AY=14,BLX=14,BRX=266,BY=214,H=BY-AY,BANDS=4;
  const edgeX=(f)=>({l:AX-f*(AX-BLX),r:AX+f*(BRX-AX)});
  const TIERS=[{key:"Esteem",label:"Esteem",color:"#7B52AB"},{key:"Belonging",label:"Belonging",color:"#C47E17"},{key:"Safety",label:"Safety",color:"#0E7C69"},{key:"Physiological",label:"Physiological",color:"#1A4F7A"}];
  const CATS=[
    {cat:"food",label:"Food & Water",color:"#1A4F7A",tier:"Physiological"},
    {cat:"energy",label:"Energy",color:"#1A4F7A",tier:"Physiological"},
    {cat:"housing",label:"Housing",color:"#0E7C69",tier:"Safety"},
    {cat:"healthcare",label:"Healthcare",color:"#0E7C69",tier:"Safety"},
    {cat:"transport",label:"Transport",color:"#0E7C69",tier:"Safety"},
    {cat:"mobile",label:"Mobile/Internet",color:"#0E7C69",tier:"Safety"},
    {cat:"childcare",label:"Childcare",color:"#0E7C69",tier:"Safety"},
    {cat:"social",label:"Social",color:"#C47E17",tier:"Belonging"},
    {cat:"leisure",label:"Leisure",color:"#7B52AB",tier:"Esteem"},
  ];
  const maxShare=Math.max(...CATS.map(c=>spendingShares[c.cat]||0));
  return (
    <div>
      <svg width="100%" viewBox="0 0 260 220" style={{display:"block",marginBottom:16}}>
        {TIERS.map((tier,i)=>{
          const f0=i/BANDS,f1=(i+1)/BANDS,y0=AY+f0*H,y1=AY+f1*H;
          const {l:l0,r:r0}=edgeX(f0),{l:l1,r:r1}=edgeX(f1);
          const pts=i===0?`${AX},${AY} ${r1},${y1} ${l1},${y1}`:`${l0},${y0} ${r0},${y0} ${r1},${y1} ${l1},${y1}`;
          return(<g key={tier.key}><polygon points={pts} fill={tier.color} stroke="white" strokeWidth="2.5"/><text x={AX} y={(y0+y1)/2} textAnchor="middle" dominantBaseline="central" fill="white" fontSize={i===0?"8":"10"} fontWeight="600" fontFamily="'DM Serif Display',Georgia,serif">{tier.label}</text></g>);
        })}
      </svg>
      <div style={{display:"flex",flexDirection:"column",gap:0}}>
        {CATS.map((item,i)=>{
          const share=spendingShares[item.cat]||0,prevTier=i>0?CATS[i-1].tier:null,showLbl=item.tier!==prevTier;
          return(<div key={item.cat}>{showLbl&&<div style={{fontSize:10,fontWeight:500,color:item.color,textTransform:"uppercase",letterSpacing:"0.06em",marginTop:i===0?0:8,marginBottom:4,borderLeft:`2px solid ${item.color}`,paddingLeft:6}}>{item.tier}</div>}<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}><div style={{fontSize:11,color:"#6B7F90",width:76,flexShrink:0}}>{item.label}</div><div style={{flex:1,height:6,background:"#EEF3F8",borderRadius:3,overflow:"hidden"}}><div style={{height:"100%",width:maxShare>0?`${(share/maxShare)*100}%`:"0%",background:item.color,borderRadius:3,transition:"width 0.6s ease"}}/></div><div style={{fontSize:11,fontWeight:500,color:"#0F2336",width:34,textAlign:"right"}}>{share}%</div></div></div>);
        })}
      </div>
    </div>
  );
}

function WageComparison({ wages, dwi, toUnit, unitLabel }) {
  const lbl=unitLabel||"/mo",max=Math.max(wages.realWageP75,dwi.monthly)*1.1;
  const bars=[
    {label:"DWI (Need)",value:dwi.monthly,color:"#0F2336"},
    {label:"Min Wage",value:wages.effectiveMinWage,color:"#1A4F7A"},
    {label:"P25 Wage",value:wages.realWageP25,color:"#C47E17"},
    {label:"P50 Wage",value:wages.realWageP50,color:"#0E7C69"},
    {label:"P75 Wage",value:wages.realWageP75,color:"#7B52AB"},
  ];
  return(
    <div style={{marginTop:8}}>
      {bars.map(b=>(
        <div key={b.label} style={{marginBottom:10}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
            <span style={{color:"#4A6178"}}>{b.label}</span>
            <span style={{fontWeight:500,color:"#0F2336"}}>{SYM}{fmt((toUnit||((v)=>v))(b.value))}{lbl}</span>
          </div>
          <div style={{height:10,background:"#EEF3F8",borderRadius:5,overflow:"hidden"}}>
            <div style={{height:"100%",width:`${(b.value/max)*100}%`,background:b.color,borderRadius:5,transition:"width 0.8s ease"}}/>
          </div>
        </div>
      ))}
    </div>
  );
}

function ResultPanel({ result, lang }) {
  const [unit, setUnit] = useState("monthly");
  const hi = lang === "hi";
  const isOA = result.employmentType === 'own_account_household';
  const tier = getHierarchyTier(result);
  const htBase = HIERARCHY_TIER[tier] || HIERARCHY_TIER[3];
  const htL = htBase[hi ? "hi" : "en"];
  const ht = { ...htBase, label:htL.label, shortLabel:htL.short, description:htL.desc };

  // ── Translations ─────────────────────────────────────────────────────────
  const s = {
    familyOf:          hi ? "परिवार में" : "Family of",
    modelConf:         hi ? "मॉडल विश्वास" : "Model confidence",
    noData:            hi ? "कोई डेटा नहीं" : "No data",
    lowData:           hi ? "कम डेटा" : "Low data",
    goodData:          hi ? "अच्छा डेटा" : "Good data",
    modData:           hi ? "मध्यम डेटा" : "Moderate data",
    priorityOrder:     hi ? "प्राथमिकता क्रम:" : "Priority order:",
    maslowBasket:      hi ? "मास्लो टोकरी" : "Maslow basket",
    legalMin:          hi ? "कानूनी न्यूनतम" : "Legal min",
    prevailing:        hi ? "प्रचलित" : "Prevailing",
    dwiLabel:          hi ? "गरिमापूर्ण जीवन लागत" : "Dignified Cost of Living",
    dwiSub:            hi ? "मासिक · प्रति कमाने वाला · कर के बाद" : "Monthly · per earner · after tax",
    legalMinLabel:     hi ? "कानूनी न्यूनतम वेतन" : "Legal Minimum Wage",
    legalMinSub:       hi ? "वैधानिक न्यूनतम — राज्य या केंद्र" : "Statutory floor — state or central",
    prevWage:          hi ? (isOA?"घरेलू उद्यम आय (प्रति कामगार)":"प्रचलित वेतन (P50)") : (isOA?"Household Enterprise Income / Worker":"Prevailing Wage (P50)"),
    priorityTier:      hi ? "प्राथमिकता स्तर" : "Priority Tier",
    opFloor:           tier===2 ? (hi?"प्रभावी न्यूनतम: कानूनी न्यूनतम":"Operative floor: Legal minimum") : tier===4 ? (hi?"टोकरी और कानूनी न्यूनतम — दोनों अपूर्ण":"Both basket & legal min unmet") : (hi?"प्रभावी न्यूनतम: मास्लो टोकरी":"Operative floor: Maslow basket"),
    informality:       hi ? "⚠ अनौपचारिकता पाई गई — प्रचलित वेतन कानूनी न्यूनतम से कम" : "⚠ Informality detected — prevailing wages appear below the legal minimum",
    diagnosticNote:    hi ? "यह एक शोध उपकरण है, परिवार-आकार वेतन सूत्र नहीं।" : "This is a diagnostic benchmark, not a family-size wage formula.",
    diagnosticBody:    hi ? `दिखाई गई गरिमापूर्ण जीवन लागत ${result.householdNorm?.familySize || 3} सदस्यों के परिवार के लिए है। स्लाइडर एक शोध उपकरण है — यह सुझाव नहीं देता कि नियोक्ता बड़े परिवारों के लिए अधिक भुगतान करें।` : `The Dignified Cost of Living shown is the estimate for a reference household of ${result.householdNorm?.familySize || 3}. The slider is a research tool — not a recommendation that employers pay more for larger families.`,
    takeHomeTitle:     hi ? "हाथ में वेतन।" : "Take-home wage.",
    takeHomeBody:      hi ? "दिखाई गई गरिमापूर्ण जीवन लागत वैधानिक कटौती (PF, ESIC, कर) के बाद आवश्यक अनुमानित मासिक खर्च है। नियोक्ता का सकल CTC इससे अधिक होगा।" : "The Dignified Cost of Living shown is the estimated monthly spend after statutory deductions (PF, ESIC, tax). Gross CTC will be higher once employer-side contributions are added.",
    costBreakdown:     hi ? "लागत विवरण" : "Cost Breakdown",
    costSub:           hi ? `परिवार में ${result.input.familySize} · INR · ${unit === "hourly" ? "प्रति घंटा" : unit === "annually" ? "प्रति वर्ष" : "प्रति माह"}` : `Family of ${result.input.familySize} · INR · shown ${unit}`,
    basketTotal:       hi ? "मास्लो टोकरी + 15% बफर" : "Maslow basket + 15% buffer",
    pyramidTitle:      hi ? "मास्लो पिरामिड" : "Maslow Pyramid",
    pyramidSub:        hi ? `व्यय वितरण · ${result.lifestyle.tier} स्तर का कामगार` : `Spending distribution · ${result.lifestyle.tier} tier worker`,
    pyramidInterp:     hi ? "पिरामिड व्याख्या" : "Pyramid interpretation",
    wageComp:          hi ? "वेतन तुलना" : "Wage comparison",
    wageCompSub:       hi ? `INR ${unit === "hourly" ? "प्रति घंटा" : unit === "annually" ? "वार्षिक" : "मासिक"} — गरिमा आवश्यकता बनाम बाजार वास्तविकता` : `INR shown ${unit} — dignity need vs market reality`,
    ratioLabel:        hi ? "वास्तविक / टोकरी अनुपात" : "Real / basket ratio",
    ratioSub:          hi ? "स्वस्थ: 0.85 – 1.5" : "healthy: 0.85 – 1.5",
    bufferLabel:       hi ? "टोकरी + 15% बफर" : "Basket + 15% buffer",
    bufferSub:         hi ? "मास्लो-गणित आवश्यकता" : "Maslow-computed need",
    dwiSub2:           hi ? "max(टोकरी, कानूनी न्यूनतम)" : "max(basket, legal min)",
    cowTitle:          hi ? "वेतन संहिता 2019 — इस उद्योग के लिए अनुपालन नोट" : "Code on Wages 2019 — compliance notes for this industry",
    pieceRate:         hi ? "टुकड़ा-दर उद्योग। श्रमिकों को प्रति इकाई भुगतान होता है। वेतन संहिता 2019 धारा 12 के तहत, उन्हें कम से कम समय-दर न्यूनतम मिलना चाहिए — अनौपचारिक कार्य में प्रवर्तन कमजोर है।" : "Piece-rate industry. Workers are paid per unit produced. Under Code on Wages 2019 S.12, they must receive at least the time-rate minimum — enforcement is weak in informal piece-rate work.",
    ctcRisk:           hi ? "CTC संरचना जोखिम। वेतन संहिता 2019 धारा 2 के तहत, वैधानिक वेतन (मूल + DA) कुल CTC का कम से कम 50% होना चाहिए। दिखाया गया बाजार वेतन वास्तविक क्रय शक्ति से 30–50% अधिक हो सकता है।" : "CTC structure risk. Under Code on Wages 2019 S.2, statutory wages (basic + DA) must form at least 50% of total CTC. The gross market wage shown may overstate purchasing power by 30–50%.",
    overtimeRisk:      hi ? "अतिरिक्त समय जोखिम। इस उद्योग में आमतौर पर 8 घंटे से अधिक काम होता है। वेतन संहिता 2019 धारा 14 के तहत, ओवरटाइम दोगुनी दर पर भुगतान किया जाना चाहिए।" : "Overtime risk. This industry commonly involves more than 8 hrs/day. Under Code on Wages 2019 S.14, overtime must be paid at twice the normal rate.",
    forRefOnly:        hi ? "केवल संदर्भ के लिए।" : "For reference only.",
    forRefBody:        hi ? "यह परिणाम एक वैज्ञानिक मॉडल द्वारा तैयार किया गया है और यह कानूनी रूप से बाध्यकारी वेतन दर, सरकारी अधिसूचना या कानूनी सलाह नहीं है।" : "This result is produced by a scientific model and does not constitute a legally binding wage rate, government notification, or legal advice.",
    t2callout:         hi ? `यहाँ एक <strong>${result.lifestyle.tier.toLowerCase()}-tier</strong> कामगार के लिए मास्लो टोकरी <strong>{uf}</strong> है। कानूनी न्यूनतम (<strong>{em}</strong>) इससे अधिक है — कानून अपना काम कर रहा है।` : null,
    t3callout:         hi ? `प्रचलित वेतन (<strong>{p50}</strong>) गरिमा टोकरी (<strong>{buf}</strong>) से नीचे है। श्रमिक प्रचलित दर पर अपनी पूरी जरूरतें पूरी नहीं कर सकते।` : null,
    hourly:            hi ? "प्रति घंटा" : "hourly",
    monthly:           hi ? "मासिक" : "monthly",
    annually:          hi ? "वार्षिक" : "annually",
  };
  const toUnit = (m) => unit==="hourly" ? m/208 : unit==="annually" ? m*12 : m;
  const ul = unit==="hourly" ? "/hr" : unit==="annually" ? "/yr" : "/mo";
  const uf = (m) => `${SYM}${fmt(toUnit(m))}${ul}`;
  const dwiVal = uf(result.dwi.monthly);

  const pyramidInterpText = result.lifestyle.score < 4
    ? (hi ? `जीवनशैली स्कोर ${result.lifestyle.score.toFixed(1)} पर, शारीरिक जरूरतें प्रमुख हैं — ${result.maslowTierShares.Physiological}% खर्च भोजन और ऊर्जा पर।` : `At lifestyle score ${result.lifestyle.score.toFixed(1)}, physiological needs dominate — ${result.maslowTierShares.Physiological}% on food and energy.`)
    : result.lifestyle.score >= 7
    ? (hi ? `जीवनशैली स्कोर ${result.lifestyle.score.toFixed(1)} पर, सम्मान व्यय (अवकाश) ${result.maslowTierShares.Esteem}% है।` : `At lifestyle score ${result.lifestyle.score.toFixed(1)}, esteem spending (leisure) takes ${result.maslowTierShares.Esteem}%.`)
    : (hi ? `जीवनशैली स्कोर ${result.lifestyle.score.toFixed(1)} पर, सुरक्षा जरूरतें (${result.maslowTierShares.Safety}%) सबसे बड़ी श्रेणी हैं।` : `At lifestyle score ${result.lifestyle.score.toFixed(1)}, safety needs (${result.maslowTierShares.Safety}%) are the largest category.`);

  return (
    <div style={{animation:"fadeUp 0.4s ease"}}>
      {/* Verdict banner */}
      <div style={{background:ht.bg,border:`1.5px solid ${ht.border}`,borderRadius:14,padding:"20px 24px",marginBottom:24}}>
        <div style={{display:"flex",alignItems:"flex-start",gap:16,flexWrap:"wrap"}}>
          <div style={{width:44,height:44,borderRadius:"50%",background:ht.border,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20,color:"#fff",fontWeight:700}}>{tier}</div>
          <div style={{flex:1,minWidth:200}}>
            <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:6}}>
              <span style={{fontSize:11,fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",color:"#fff",background:ht.badge,padding:"3px 12px",borderRadius:20}}>{ht.shortLabel}</span>
              <span style={{fontSize:12,fontWeight:500,color:ht.text}}>{ht.label}</span>
              <span style={{fontSize:12,color:"#6B7F90"}}>· 🇮🇳 {hi?"भारत":"India"} · {s.familyOf} {result.input.familySize}</span>
            </div>
            <p style={{fontSize:13,color:ht.text,lineHeight:1.7,marginBottom:6}}>{ht.description}</p>
            <p style={{fontSize:12,color:"#6B7F90",lineHeight:1.6}}>{result.verdict.policy}</p>
            {result.wages.informality === null
              ? <p style={{fontSize:12,color:"#6B7F90",marginTop:6,fontStyle:"italic"}}>{hi?"अनौपचारिकता संकेतक: स्व-नियोजित पर लागू नहीं।":"Informality flag: not applicable for self-employed."}</p>
              : result.wages.informality&&<p style={{fontSize:13,color:"#B33A2A",marginTop:8,fontWeight:500}}>{s.informality}</p>}
          </div>
          <div style={{textAlign:"right",flexShrink:0}}>
            <div style={{fontSize:11,color:"#6B7F90",marginBottom:2}}>{s.modelConf}</div>
            <div style={{fontSize:20,fontWeight:600,color:ht.text}}>{Math.round(result.verdict.confidence*100)}%</div>
            {result.dataCoverage&&<div style={{marginTop:6,fontSize:10,fontWeight:600,letterSpacing:"0.06em",textTransform:"uppercase",padding:"2px 8px",borderRadius:8,background:result.dataCoverage.level==="none"?"#FEF2F0":result.dataCoverage.level==="low"?"#FFF8EC":result.dataCoverage.level==="high"?"#F0F9F6":"#EEF3F8",color:result.dataCoverage.level==="none"?"#B33A2A":result.dataCoverage.level==="low"?"#8A5600":result.dataCoverage.level==="high"?"#0A5C4D":"#0F2336"}}>{result.dataCoverage.level==="none"?s.noData:result.dataCoverage.level==="low"?s.lowData:result.dataCoverage.level==="high"?s.goodData:s.modData}</div>}
          </div>
        </div>
        <div style={{marginTop:16,paddingTop:14,borderTop:`1px solid ${ht.border}30`,display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:11,color:"#6B7F90",marginRight:4}}>{s.priorityOrder}</span>
          {[
            {label:`${s.maslowBasket} ${uf(result.dwi.monthly)}`,active:tier===1||tier===3,color:"#0F2336"},
            {label:`${s.legalMin} ${uf(result.wages.effectiveMinWage)}`,active:tier===2,color:"#1A4F7A"},
            {label:`${s.prevailing} ${uf(result.wages.realWageP50)}`,active:false,color:"#6B7F90"},
          ].map((item,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
              {i>0&&<span style={{color:"#9BA8B5",fontSize:12}}>›</span>}
              <span style={{fontSize:11,fontWeight:item.active?600:400,color:item.active?item.color:"#9BA8B5",padding:"2px 8px",borderRadius:12,background:item.active?`${item.color}15`:"transparent",border:item.active?`1px solid ${item.color}40`:"1px solid transparent"}}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ASUSE context banner — own-account only */}
      {isOA && result.asuseContext && (
        <div style={{marginBottom:16,padding:"12px 16px",background:"#EEF6FF",border:"1px solid #B5D4F4",borderRadius:10,display:"flex",gap:10,alignItems:"flex-start"}}>
          <span style={{fontSize:16,flexShrink:0}}>🏺</span>
          <div>
            <div style={{fontSize:12,fontWeight:600,color:"#0C447C",marginBottom:3}}>
              {hi?"घरेलू उद्यम आय पथ — ASUSE 2023-24":"Household enterprise income path — ASUSE 2023-24"}
            </div>
            <div style={{fontSize:11,color:"#185FA5",lineHeight:1.6}}>
              {hi
                ? `आय अनुमान MoSPI के असंगठित उद्यम सर्वेक्षण (ASUSE) पर आधारित है। प्रति कामगार GVA में अवैतनिक पारिवारिक श्रम शामिल है। औसत ${result.asuseContext.avgEnterpriseWorkers} कामगार/उद्यम · ${result.asuseContext.coverageTier === 'asuse_state_match' ? 'राज्य स्तर डेटा' : 'राष्ट्रीय औसत (राज्य डेटा अनुपलब्ध)'}`
                : `Income estimated from MoSPI's survey of unincorporated enterprises. GVA per worker includes unpaid family labour. Avg ${result.asuseContext.avgEnterpriseWorkers} workers/enterprise · ${result.asuseContext.coverageTier === 'asuse_state_match' ? 'state-level data' : 'national average (state data unavailable)'}`}
            </div>
          </div>
        </div>
      )}

      {/* Unit toggle */}
      <div style={{display:"flex",gap:6,marginBottom:20}}>
        {[["hourly",s.hourly],["monthly",s.monthly],["annually",s.annually]].map(([u,lbl])=>(
          <button key={u} onClick={()=>setUnit(u)} style={{padding:"6px 16px",borderRadius:20,border:"1px solid",borderColor:unit===u?"#0F2336":"rgba(15,35,54,0.15)",background:unit===u?"#0F2336":"transparent",color:unit===u?"#fff":"#4A6178",fontSize:13,cursor:"pointer",fontFamily:"inherit",fontWeight:unit===u?500:400,transition:"all 0.2s"}}>
            {lbl.charAt(0).toUpperCase()+lbl.slice(1)}
          </button>
        ))}
      </div>

      {/* Stat cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))",gap:14,marginBottom:24}}>
        <StatCard label={s.dwiLabel} value={dwiVal} sub={s.dwiSub} accent="#0F2336"/>
        <StatCard label={s.legalMinLabel} value={uf(result.wages.effectiveMinWage)} sub={s.legalMinSub} accent="#1A4F7A"/>
        <StatCard label={s.prevWage} value={uf(result.wages.realWageP50)}
          sub={isOA
            ? (hi?`ASUSE 2023-24 · ${result.asuseContext?.coverageTier==='asuse_state_match'?'राज्य स्तर':'राष्ट्रीय औसत'}  · ${result.asuseContext?.avgEnterpriseWorkers} कामगार/उद्यम`:`ASUSE 2023-24 · ${result.asuseContext?.coverageTier==='asuse_state_match'?'state match':'national avg'} · ${result.asuseContext?.avgEnterpriseWorkers} workers/enterprise`)
            : `${hi?"रेंज":"Range"} ${SYM}${fmt(toUnit(result.wages.realWageP25))} – ${SYM}${fmt(toUnit(result.wages.realWageP75))}${ul}`}
          accent="#0E7C69"/>
        <div style={{background:"#fff",border:`2px solid ${ht.border}`,borderRadius:14,padding:"16px 18px"}}>
          <div style={{fontSize:11,color:"#6B7F90",marginBottom:6,textTransform:"uppercase",letterSpacing:"0.06em"}}>{s.priorityTier}</div>
          <div style={{fontSize:22,fontWeight:700,color:ht.text,marginBottom:4}}>{hi?"स्तर":"Tier"} {tier}</div>
          <div style={{fontSize:11,fontWeight:500,color:ht.badge,textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:6}}>{ht.shortLabel}</div>
          <div style={{fontSize:11,color:"#6B7F90",lineHeight:1.5}}>{s.opFloor}</div>
        </div>
      </div>

      {/* Notes */}
      {result.householdNorm&&<div style={{margin:"0 0 10px",padding:"10px 14px",background:"#EEF3F8",borderRadius:8,fontSize:11,color:"#4A6178",lineHeight:1.8}}><strong style={{color:"#0F2336"}}>{s.diagnosticNote}</strong> {s.diagnosticBody}</div>}
      <div style={{margin:"0 0 12px",padding:"9px 14px",background:"#F0F9F6",borderRadius:8}}>
        <div style={{fontSize:11,color:"#0A5C4D",lineHeight:1.7}}><strong>{s.takeHomeTitle}</strong> {s.takeHomeBody}</div>
      </div>

      {/* Tier 2 / 3 callouts */}
      {tier===2&&<div style={{marginBottom:20,padding:"14px 18px",background:"#EEF6FF",border:"1px solid #B5D4F4",borderRadius:12,display:"flex",gap:12,alignItems:"flex-start"}}><div style={{width:28,height:28,borderRadius:"50%",background:"#1A4F7A",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,flexShrink:0}}>2</div><div style={{fontSize:12,color:"#185FA5",lineHeight:1.7}}>{hi?<>यहाँ एक <strong>{result.lifestyle.tier.toLowerCase()}-tier</strong> कामगार के लिए मास्लो टोकरी <strong>{uf(result.costBasket.totalWithBuffer)}</strong> है। कानूनी न्यूनतम (<strong>{uf(result.wages.effectiveMinWage)}</strong>) इससे अधिक है — कानून अपना काम कर रहा है।</>:<>The Maslow basket for a <strong>{result.lifestyle.tier.toLowerCase()}-tier</strong> worker here computes to <strong>{uf(result.costBasket.totalWithBuffer)}</strong>. The legal minimum (<strong>{uf(result.wages.effectiveMinWage)}</strong>) already exceeds this — the law is doing its job.</>}</div></div>}
      {tier===3&&<div style={{marginBottom:20,padding:"14px 18px",background:"#FFF8EC",border:"1px solid #F0C070",borderRadius:12,display:"flex",gap:12,alignItems:"flex-start"}}><div style={{width:28,height:28,borderRadius:"50%",background:"#C47E17",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,flexShrink:0}}>3</div><div style={{fontSize:12,color:"#8A5600",lineHeight:1.7}}>{hi?<>प्रचलित वेतन (<strong>{uf(result.wages.realWageP50)}</strong>) गरिमा टोकरी (<strong>{uf(result.costBasket.totalWithBuffer)}</strong>) से नीचे है। श्रमिक प्रचलित दर पर अपनी पूरी जरूरतें पूरी नहीं कर सकते।</>:<>Prevailing wages (<strong>{uf(result.wages.realWageP50)}</strong>) fall below the dignity basket (<strong>{uf(result.costBasket.totalWithBuffer)}</strong>). Workers cannot meet their full needs at the prevailing rate.</>}</div></div>}

      {/* Detail panels */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}} className="detail-grid">
        <div style={{background:"#fff",border:"1px solid rgba(15,35,54,0.1)",borderRadius:14,padding:"20px 24px"}}>
          <div style={{fontWeight:600,fontSize:14,color:"#0F2336",marginBottom:4}}>{s.costBreakdown}</div>
          <div style={{fontSize:12,color:"#6B7F90",marginBottom:16}}>{s.costSub}</div>
          {Object.entries(MASLOW_META).map(([key,meta])=>(
            <CostBar key={key} label={hi?MASLOW_HI[key]||meta.label:meta.label} icon={meta.icon} value={toUnit(result.costBasket[key])} total={toUnit(result.costBasket.totalWithBuffer)} maslow={hi?MASLOW_TIER_HI[meta.maslow]||meta.maslow:meta.maslow}/>
          ))}
          <div style={{marginTop:12,paddingTop:12,borderTop:"1px solid rgba(15,35,54,0.1)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:13,color:"#4A6178"}}>{s.basketTotal}</span>
            <span style={{fontSize:15,fontWeight:700,color:"#0F2336"}}>{uf(result.costBasket.totalWithBuffer)}</span>
          </div>
        </div>
        <div style={{background:"#fff",border:"1px solid rgba(15,35,54,0.1)",borderRadius:14,padding:"20px 24px"}}>
          <div style={{fontWeight:600,fontSize:14,color:"#0F2336",marginBottom:4}}>{s.pyramidTitle}</div>
          <div style={{fontSize:12,color:"#6B7F90",marginBottom:16}}>{s.pyramidSub}</div>
          <MaslowPyramid maslowTierShares={result.maslowTierShares} spendingShares={result.spendingShares}/>
          <div style={{marginTop:16,padding:"12px 16px",background:"#F7F9FB",borderRadius:10}}>
            <div style={{fontSize:12,color:"#6B7F90",marginBottom:6}}>{s.pyramidInterp}</div>
            <div style={{fontSize:12,color:"#0F2336",lineHeight:1.6}}>{pyramidInterpText}</div>
          </div>
        </div>
      </div>

      {/* Wage comparison */}
      <div style={{background:"#fff",border:"1px solid rgba(15,35,54,0.1)",borderRadius:14,padding:"20px 24px",marginTop:20}}>
        <div style={{fontWeight:600,fontSize:14,color:"#0F2336",marginBottom:4}}>{s.wageComp}</div>
        <div style={{fontSize:12,color:"#6B7F90",marginBottom:16}}>{s.wageCompSub}</div>
        <WageComparison wages={result.wages} dwi={result.dwi} toUnit={toUnit} unitLabel={ul}/>
        <div style={{marginTop:16,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
          {[
            {label:s.ratioLabel, val:`${result.wages.ratio.toFixed(2)}×`, sub:s.ratioSub},
            {label:s.bufferLabel, val:uf(result.costBasket.totalWithBuffer), sub:s.bufferSub},
            {label:s.dwiLabel, val:dwiVal, sub:s.dwiSub2},
          ].map(c=>(
            <div key={c.label} style={{padding:"10px 12px",background:"#F7F9FB",borderRadius:8}}>
              <div style={{fontSize:11,color:"#6B7F90"}}>{c.label}</div>
              <div style={{fontSize:18,fontWeight:600,color:"#0F2336"}}>{c.val}</div>
              <div style={{fontSize:11,color:"#6B7F90"}}>{c.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Code on Wages notes */}
      {(result.wages.isPieceRate||result.wages.ctcDistortionRisk||result.wages.overtimeRisk)&&(
        <div style={{marginTop:16,background:"#fff",border:"1px solid rgba(15,35,54,0.1)",borderRadius:14,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:500,color:"#0F2336",marginBottom:10}}>{s.cowTitle}</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {result.wages.isPieceRate&&<div style={{padding:"8px 12px",background:"#FFF8EC",borderRadius:8,borderLeft:"3px solid #C47E17"}}><div style={{fontSize:11,color:"#8A5600",lineHeight:1.6}}>{s.pieceRate}</div></div>}
            {result.wages.ctcDistortionRisk&&<div style={{padding:"8px 12px",background:"#EEF6FF",borderRadius:8,borderLeft:"3px solid #1A4F7A"}}><div style={{fontSize:11,color:"#0C447C",lineHeight:1.6}}>{s.ctcRisk}</div></div>}
            {result.wages.overtimeRisk&&<div style={{padding:"8px 12px",background:"#F0F9F6",borderRadius:8,borderLeft:"3px solid #0E7C69"}}><div style={{fontSize:11,color:"#0A5C4D",lineHeight:1.6}}>{s.overtimeRisk}</div></div>}
          </div>
        </div>
      )}

      <div style={{marginTop:16,padding:"10px 14px",background:"#F7F9FB",borderRadius:8}}>
        <div style={{fontSize:10,color:"#9BA8B5",lineHeight:1.7}}><strong style={{color:"#6B7F90"}}>{s.forRefOnly}</strong> {s.forRefBody}</div>
      </div>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

// ── Feedback Panel ────────────────────────────────────────────────────────────

function FeedbackPanel({ result, lang, sessionId }) {
  const hi = lang === "hi";
  const [thumbs,    setThumbs]    = useState(null);   // 'up' | 'down' | null
  const [text,      setText]      = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");

  const canSubmit = (thumbs !== null || text.trim().length > 0) && !submitted;

  const handleClear = () => { setThumbs(null); setText(""); setError(""); };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id:  sessionId,
          thumbs,
          comment:     text.trim() || null,
          industry:    result.input.industry,
          region:      result.input.region,
          family_size: result.input.familySize,
          dwi_monthly: result.dwi.monthly,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Error"); }
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const s = {
    heading:     hi ? "क्या ये संख्याएं सही लगती हैं?" : "Do these numbers seem right to you?",
    subtext:     hi ? "आपकी प्रतिक्रिया हमारे समाधान को बेहतर बनाने में मदद करती है।" : "Your feedback helps improve our solution.",
    placeholder: hi ? "वैकल्पिक: अपनी राय लिखें — जो गलत लगा, या जो सही था…" : "Optional: share what seemed off, or what rang true…",
    submit:      hi ? "प्रतिक्रिया भेजें" : "Submit feedback",
    clear:       hi ? "साफ करें" : "Clear",
    thanks:      hi ? "धन्यवाद! आपकी प्रतिक्रिया दर्ज कर ली गई है।" : "Thank you — your feedback has been recorded.",
    agreeLabel:  hi ? "सहमत" : "Agree",
    disagreeLabel: hi ? "असहमत" : "Disagree",
  };

  if (submitted) {
    return (
      <div style={{ margin:"24px 0", padding:"18px 22px", background:"#F0F9F6", border:"1px solid #A8D5C8", borderRadius:14, display:"flex", alignItems:"center", gap:12 }}>
        <span style={{ fontSize:22 }}>✅</span>
        <span style={{ fontSize:13, color:"#0A5C4D", fontWeight:500 }}>{s.thanks}</span>
      </div>
    );
  }

  return (
    <div style={{ margin:"24px 0", background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"20px 24px" }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:16, flexWrap:"wrap", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:14, fontWeight:600, color:"#0F2336", marginBottom:4 }}>{s.heading}</div>
          <div style={{ fontSize:12, color:"#6B7F90" }}>{s.subtext}</div>
        </div>

        {/* Thumbs */}
        <div style={{ display:"flex", gap:8, flexShrink:0 }}>
          {[
            { val:"up",   icon:"👍", label:s.agreeLabel,    activeColor:"#0E7C69", activeBg:"#F0F9F6" },
            { val:"down", icon:"👎", label:s.disagreeLabel, activeColor:"#B33A2A", activeBg:"#FEF2F0" },
          ].map(btn => {
            const active = thumbs === btn.val;
            return (
              <button key={btn.val} onClick={() => setThumbs(active ? null : btn.val)}
                title={btn.label}
                style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, padding:"10px 16px", borderRadius:10, border:`1.5px solid ${active ? btn.activeColor : "rgba(15,35,54,0.15)"}`, background:active ? btn.activeBg : "#fff", cursor:"pointer", transition:"all 0.2s", minWidth:56 }}>
                <span style={{ fontSize:22, lineHeight:1 }}>{btn.icon}</span>
                <span style={{ fontSize:10, fontWeight:600, color:active ? btn.activeColor : "#9BA8B5", letterSpacing:"0.04em" }}>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text area */}
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={s.placeholder}
        rows={3}
        style={{ width:"100%", padding:"10px 12px", borderRadius:10, border:"1px solid rgba(15,35,54,0.2)", fontSize:13, color:"#0F2336", fontFamily:"inherit", resize:"vertical", outline:"none", boxSizing:"border-box", lineHeight:1.6, background:submitted?"#F7F9FB":"#fff" }}
        disabled={submitted}
      />

      {error && <div style={{ fontSize:12, color:"#B33A2A", marginTop:6 }}>{error}</div>}

      {/* Buttons */}
      <div style={{ display:"flex", gap:8, marginTop:10, justifyContent:"flex-end" }}>
        <button onClick={handleClear} disabled={!thumbs && !text.trim()}
          style={{ padding:"7px 18px", borderRadius:8, border:"1px solid rgba(15,35,54,0.2)", background:"transparent", color:"#4A6178", fontSize:13, cursor:(!thumbs && !text.trim())?"default":"pointer", fontFamily:"inherit", opacity:(!thumbs && !text.trim())?0.4:1, transition:"opacity 0.2s" }}>
          {s.clear}
        </button>
        <button onClick={handleSubmit} disabled={!canSubmit || loading}
          style={{ padding:"7px 22px", borderRadius:8, border:"none", background:canSubmit&&!loading?"#0F2336":"#9BA8B5", color:"#fff", fontSize:13, fontWeight:500, cursor:canSubmit&&!loading?"pointer":"default", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6, transition:"background 0.2s" }}>
          {loading && <span style={{ width:11, height:11, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:"50%", animation:"spin 0.7s linear infinite", display:"inline-block" }}/>}
          {s.submit}
        </button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [lang,           setLang]           = useState("en");
  const [industry,       setIndustry]       = useState("");
  const [region,         setRegion]         = useState("");
  const [family,         setFamily]         = useState("3");
  const [employmentType, setEmploymentType] = useState(null); // null = not yet chosen (for eligible industries)
  const [loading,        setLoading]        = useState(false);
  const [result,         setResult]         = useState(null);
  const [error,          setError]          = useState("");
  const sessionRef   = useRef(null);
  const sessionStart = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let sid = sessionStorage.getItem("dwi_session_id");
    if (!sid) { sid = genUUID(); sessionStorage.setItem("dwi_session_id", sid); }
    sessionRef.current = sid;
    sessionStart.current = new Date().toISOString();
    sendAudit({ session_id:sid, event_type:"session_start", session_started_at:sessionStart.current });
    const onUnload = () => navigator.sendBeacon("/api/audit", JSON.stringify({ session_id:sid, event_type:"session_end", session_started_at:sessionStart.current }));
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  const T = {
    en: { kg_pro:"Knowledge & Professional", svc_mid:"Services & Mid-tier", inf_pri:"Informal & Primary", rg_metro:"Major Cities / Urban", rg_tier1:"Tier 1 Cities & States", rg_tier2:"Tier 2 Cities & States", rg_tier3:"Rural / Tier 3" },
    hi: { kg_pro:"ज्ञान और पेशेवर", svc_mid:"सेवाएं और मध्य-स्तर", inf_pri:"अनौपचारिक और प्राथमिक", rg_metro:"प्रमुख शहर / शहरी", rg_tier1:"टियर 1 शहर और राज्य", rg_tier2:"टियर 2 शहर और राज्य", rg_tier3:"ग्रामीण / टियर 3" },
  };
  const t = T[lang];

  const IND_HI = { IT_Software:"आईटी / सॉफ्टवेयर",Finance_Banking:"वित्त और बैंकिंग",Legal_Consulting:"कानूनी और परामर्श",Ecommerce:"ई-कॉमर्स",Media_Entertainment:"मीडिया और मनोरंजन",Pharmaceuticals:"फार्मास्यूटिकल्स",Healthcare_Private:"स्वास्थ्य सेवा (निजी)",Government_PSU:"सरकार / सार्वजनिक क्षेत्र",Education_Private:"शिक्षा (निजी)",Manufacturing_Heavy:"विनिर्माण (भारी)",Mining:"खनन",Retail_Trade:"खुदरा और व्यापार",Transport_Logistics:"परिवहन और लॉजिस्टिक्स",Hospitality:"आतिथ्य और खाद्य सेवाएं",Manufacturing_Light:"विनिर्माण (हल्का)",Construction:"निर्माण",Textiles_Garment:"वस्त्र और परिधान",Pottery_Handicraft:"मिट्टी के बर्तन और हस्तशिल्प",Aquaculture_Seafood:"जलकृषि और समुद्री भोजन",Domestic_Workers:"घरेलू कामगार",Brick_Kiln:"ईंट भट्ठा",Salt_Farming:"नमक खेती",Beedi_Manufacturing:"बीड़ी निर्माण",Gems_Jewellery:"रत्न और आभूषण",Security_Services:"सुरक्षा सेवाएं",Auto_Components:"ऑटो कंपोनेंट्स",Agriculture:"कृषि और खेती",Plantations:"बागान (चाय/कॉफी)" };
  const REG_HI = {
    Delhi:"दिल्ली", Maharashtra:"महाराष्ट्र", Karnataka:"कर्नाटक", Tamil_Nadu:"तमिल नाडु", Telangana:"तेलंगाना",
    Gujarat:"गुजरात", Haryana:"हरियाणा", Punjab:"पंजाब", Kerala:"केरल", Andhra_Pradesh:"आंध्र प्रदेश",
    West_Bengal:"पश्चिम बंगाल", Rajasthan:"राजस्थान", Uttar_Pradesh:"उत्तर प्रदेश", Madhya_Pradesh:"मध्य प्रदेश",
    Bihar:"बिहार", Odisha:"ओडिशा", Assam:"असम", Jharkhand:"झारखंड", Chhattisgarh:"छत्तीसगढ़",
    Uttarakhand:"उत्तराखंड", Goa:"गोवा", Himachal_Pradesh:"हिमाचल प्रदेश",
    Tripura:"त्रिपुरा", Meghalaya:"मेघालय", Manipur:"मणिपुर", Nagaland:"नागालैंड",
    Mizoram:"मिज़ोरम", Arunachal_Pradesh:"अरुणाचल प्रदेश", Sikkim:"सिक्किम",
    Jammu_Kashmir:"जम्मू और कश्मीर", Ladakh:"लद्दाख", Puducherry:"पुडुचेरी",
    Chandigarh:"चंडीगढ़", Andaman_Nicobar:"अंडमान और निकोबार",
    Rural_UP:"ग्रामीण उत्तर प्रदेश", Rural_Bihar:"ग्रामीण बिहार", Rural_Rajasthan:"ग्रामीण राजस्थान",
    Rural_Gujarat:"ग्रामीण गुजरात", Rural_MP:"ग्रामीण मध्य प्रदेश", Rural_Odisha:"ग्रामीण ओडिशा",
    Rural_Assam:"ग्रामीण असम", Rural_WB:"ग्रामीण पश्चिम बंगाल", Rural_Maharashtra:"ग्रामीण महाराष्ट्र",
    Rural_Karnataka:"ग्रामीण कर्नाटक", Rural_TN:"ग्रामीण तमिल नाडु", Rural_AP:"ग्रामीण आंध्र प्रदेश",
    Rural_Jharkhand:"ग्रामीण झारखंड",
  };

  const regions = REGIONS_BY_COUNTRY[COUNTRY] || [];
  const availableIndustries = INDUSTRIES.filter(i => i.available.includes(COUNTRY));

  const industryGroups = useMemo(() => [
    { label:t.kg_pro,  items:availableIndustries.filter(i=>i.lifestyle>=7) },
    { label:t.svc_mid, items:availableIndustries.filter(i=>i.lifestyle>=4&&i.lifestyle<7) },
    { label:t.inf_pri, items:availableIndustries.filter(i=>i.lifestyle<4) },
  ], [lang]);

  const regionGroups = useMemo(() => {
    const grpMap = { metro:t.rg_metro, tier1:t.rg_tier1, tier2:t.rg_tier2, tier3:t.rg_tier3 };
    const groups = {};
    for (const r of regions) { if (!groups[r.tier]) groups[r.tier]=[]; groups[r.tier].push(r); }
    return Object.entries(groups).map(([tier,items])=>({label:grpMap[tier]||tier,items}));
  }, [lang]);

  const selectedIndustryMeta = useMemo(() => INDUSTRIES.find(i => i.value === industry), [industry]);
  const showEmpToggle = selectedIndustryMeta?.allows_own_account === true;
  // Reset employment type when industry changes (especially when switching to a non-eligible one)
  useEffect(() => {
    setEmploymentType(null);
    setResult(null);
    setError("");
  }, [industry]);

  const resolvedEmpType = showEmpToggle ? (employmentType ?? 'wage_employed') : 'wage_employed';

  const handleSubmit = useCallback(async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!industry || !region) { setError(lang==="hi"?"कृपया एक उद्योग और एक क्षेत्र दोनों चुनें।":"Please select both an industry and a region."); return; }
    if (showEmpToggle && employmentType === null) { setError(lang==="hi"?"कृपया रोजगार प्रकार चुनें।":"Please select an employment type."); return; }
    setError(""); setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/dwi", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({country:COUNTRY,industry,region,familySize:parseInt(family),employment_type:resolvedEmpType}) });
      const text = await res.text();
      let data; try { data=JSON.parse(text); } catch { throw new Error(`Server returned an unexpected response (status ${res.status}).`); }
      if (!res.ok) throw new Error(data.error||"Server error");
      setResult(data);
      if (sessionRef.current) sendAudit({session_id:sessionRef.current,event_type:"query",industry,region,family_size:parseInt(family),session_started_at:sessionStart.current});
    } catch(err) { setError(err.message); } finally { setLoading(false); }
  }, [industry, region, family, lang, resolvedEmpType, showEmpToggle, employmentType]);

  useEffect(() => { if (result && industry && region) handleSubmit(null); }, [family]); // eslint-disable-line

  return (
    <>
      <Head>
        <title>Dignity Index — India</title>
        <meta name="description" content="Estimate the monthly cost of a dignified life for any industry and state across India." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <SiteNav lang={lang} setLang={setLang} />

      {/* Hero */}
      <div style={{background:"#0F2336",color:"#fff",padding:"36px 0 32px"}}>
        <div className="container">
          <h1 style={{fontFamily:"'DM Serif Display',serif",fontSize:"clamp(22px,5vw,40px)",lineHeight:1.2,marginBottom:12,fontWeight:400}}>
            {lang==="hi"
              ? <>{`गरिमा के साथ जीने में `}<em style={{color:"#5BB8A0"}}>कितना खर्च होता है?</em></>
              : <>{"What does it cost to live "}<em style={{color:"#5BB8A0"}}>with dignity?</em></>}
          </h1>
          <p style={{fontSize:14,color:"#A8C4D8",lineHeight:1.7,maxWidth:520}}>
            {lang==="hi"
              ? "गरिमा सूचकांक यह अनुमान लगाता है कि एक गरिमापूर्ण जीवन में वास्तव में कितना खर्च होता है — मास्लो की आवश्यकताओं के पदानुक्रम के अनुसार, भारत के वास्तविक जीवन-यापन डेटा पर आधारित। फिर यह दिखाता है कि वेतन इसके मुकाबले कहाँ खड़ा है।"
              : "Dignity Index estimates what a dignified life actually costs — broken down by Maslow's hierarchy of needs, grounded in real cost-of-living data across India. Then it shows you how wages compare."}
          </p>
          <div style={{marginTop:12,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:12,color:"#5BB8A0",fontWeight:500}}>🇮🇳 {lang==="hi"?"भारत":"India"}</span>
            <span style={{fontSize:12,color:"rgba(168,196,216,0.5)"}}>·</span>
            <span style={{fontSize:12,color:"#A8C4D8"}}>{lang==="hi"?"न्यूनतम वेतन अप्रैल 2026 को अपडेट किया गया":"Minimum wages updated April 2026"}</span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="container" style={{padding:"24px 16px 60px"}}>

        {/* Calculator */}
        <div style={{background:"#fff",border:"1px solid rgba(15,35,54,0.1)",borderRadius:14,padding:"22px 20px",marginBottom:24}}>
          <h2 style={{fontFamily:"'DM Serif Display',serif",fontSize:18,color:"#0F2336",marginBottom:4}}>{lang==="hi"?"गणना करें":"Calculate"}</h2>
          <p style={{fontSize:12,color:"#6B7F90",marginBottom:20}}>{lang==="hi"?"उद्योग और राज्य चुनें · गरिमापूर्ण जीवन की लागत जानें":"Select an industry and state to estimate the cost of a dignified life"}</p>

          <div style={{marginBottom:16}}>
            <label style={{display:"block",fontSize:11,fontWeight:600,color:"#4A6178",letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:8}}>{lang==="hi"?"उद्योग":"Industry"}</label>
            <select value={industry} onChange={e=>setIndustry(e.target.value)} style={{width:"100%",padding:"10px 12px",borderRadius:10,border:"1px solid rgba(15,35,54,0.2)",fontSize:13,color:industry?"#0F2336":"#9BA8B5",background:"#fff",fontFamily:"inherit",appearance:"none",cursor:"pointer",outline:"none"}}>
              <option value="">{lang==="hi"?"उद्योग चुनें…":"Select industry…"}</option>
              {industryGroups.map(g=><optgroup key={g.label} label={g.label}>{g.items.map(i=><option key={i.value} value={i.value}>{lang==="hi"?(IND_HI[i.value]||i.label):i.label}</option>)}</optgroup>)}
            </select>
          </div>

          {/* Employment type toggle — appears right after industry, only for own-account eligible industries */}
          {showEmpToggle && (
            <div style={{marginBottom:16}}>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
                <span style={{fontSize:11,fontWeight:600,color:"#4A6178",letterSpacing:"0.06em",textTransform:"uppercase"}}>
                  {lang==="hi"?"रोजगार प्रकार":"Employment Type"}
                </span>
                <span title={lang==="hi"?"यह उद्योग में स्व-नियोजित (कारीगर, पारिवारिक उद्यम) और वेतनभोगी कामगार दोनों होते हैं। सही परिणाम के लिए एक चुनें।":"This industry has both wage-employed and self-employed household producers. Select the one that applies. Income for self-employed is estimated from ASUSE 2023-24 (MoSPI survey of unincorporated enterprises), which measures GVA per worker including unpaid family labour."}
                  style={{width:16,height:16,borderRadius:"50%",background:"#EEF3F8",border:"1px solid rgba(15,35,54,0.15)",fontSize:10,fontWeight:600,color:"#6B7F90",display:"inline-flex",alignItems:"center",justifyContent:"center",cursor:"help",flexShrink:0}}>
                  ⓘ
                </span>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}} className="form-row">
                {[
                  { val:"wage_employed",
                    icon:"🏭",
                    label: lang==="hi"?"नियोजित (वेतन या तनख्वाह)":"Employed (wage or salary)",
                    sub:   lang==="hi"?"नियोक्ता के लिए काम करता है":"Works for an employer" },
                  { val:"own_account_household",
                    icon:"🏺",
                    label: lang==="hi"?"स्व-नियोजित / पारिवारिक उद्यम":"Self-employed / family workshop",
                    sub:   lang==="hi"?"इसमें अवैतनिक पारिवारिक सहायक भी शामिल हैं।":"Includes unpaid family members contributing labour." },
                ].map(opt => {
                  const selected = employmentType === opt.val;
                  return (
                    <button key={opt.val} type="button" onClick={() => setEmploymentType(opt.val)}
                      style={{display:"flex",alignItems:"flex-start",gap:10,padding:"12px 14px",borderRadius:10,border:`2px solid ${selected?"#0F2336":"rgba(15,35,54,0.15)"}`,background:selected?"#0F2336":"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit",transition:"all 0.15s",width:"100%"}}>
                      <span style={{fontSize:20,lineHeight:1,marginTop:1,flexShrink:0}}>{opt.icon}</span>
                      <div>
                        <div style={{fontSize:13,fontWeight:600,color:selected?"#fff":"#0F2336",marginBottom:3,lineHeight:1.3}}>{opt.label}</div>
                        <div style={{fontSize:11,color:selected?"rgba(255,255,255,0.7)":"#6B7F90",lineHeight:1.4}}>{opt.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="form-row" style={{display:"grid",gridTemplateColumns:"1fr",gap:12,marginBottom:16}}>
            <div>
              <label style={{display:"block",fontSize:11,fontWeight:600,color:"#4A6178",letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:8}}>{lang==="hi"?"राज्य":"State"}</label>
              <select value={region} onChange={e=>setRegion(e.target.value)} style={{width:"100%",padding:"10px 12px",borderRadius:10,border:"1px solid rgba(15,35,54,0.2)",fontSize:13,color:region?"#0F2336":"#9BA8B5",background:"#fff",fontFamily:"inherit",appearance:"none",cursor:"pointer",outline:"none"}}>
                <option value="">{lang==="hi"?"राज्य चुनें…":"Select state…"}</option>
                {regionGroups.map(g=><optgroup key={g.label} label={g.label}>{g.items.map(r=><option key={r.value} value={r.value}>{lang==="hi"?(REG_HI[r.value]||r.label):r.label}</option>)}</optgroup>)}
              </select>
            </div>
          </div>

          <div className="form-row" style={{display:"grid",gridTemplateColumns:"1fr",gap:12}}>
            <div>
              <label style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:11,fontWeight:600,color:"#4A6178",letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:8}}>
                <span>{lang==="hi"?"परिवार का आकार":"Family Size"}</span>
                <span style={{fontSize:13,fontWeight:700,color:"#0F2336",textTransform:"none",letterSpacing:0}}>
                  {family} {family==="1"?(lang==="hi"?"व्यक्ति":"person"):(lang==="hi"?"लोग":"people")}
                  {family==="3"&&<span style={{fontWeight:400,color:"#6B7F90",fontSize:11}}> · Anker reference</span>}
                </span>
              </label>
              <div style={{position:"relative",paddingBottom:16}}>
                <input type="range" min="1" max="6" value={family} onChange={e=>setFamily(e.target.value)} style={{width:"100%",accentColor:"#0F2336",cursor:"pointer",height:4}}/>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
                  {["1","2","3","4","5","6"].map(n=><span key={n} style={{fontSize:10,color:n===family?"#0F2336":"#9BA8B5",fontWeight:n===family?700:400,transition:"all 0.15s"}}>{n}</span>)}
                </div>
                {result&&<div style={{fontSize:10,color:"#6B7F90",marginTop:2,textAlign:"center"}}>{lang==="hi"?"↕ परिणाम अपडेट करने के लिए स्लाइड करें":"↕ Slide to update results"}</div>}
              </div>
            </div>
            <div>
              {error&&<div style={{fontSize:12,color:"#B33A2A",marginBottom:8,padding:"8px 12px",background:"#FEF2F0",borderRadius:8}}>{error}</div>}
              <button onClick={handleSubmit} disabled={loading} style={{width:"100%",height:44,borderRadius:10,background:loading?"#4A6178":"#0F2336",color:"#fff",border:"none",fontSize:14,fontWeight:500,cursor:loading?"not-allowed":"pointer",fontFamily:"inherit",transition:"background 0.2s",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                {loading?(<><span style={{width:13,height:13,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin 0.7s linear infinite",display:"inline-block"}}/>{lang==="hi"?"गणना हो रही है…":"Computing…"}</>):(lang==="hi"?"गरिमापूर्ण जीवन की लागत जानें →":"Estimate Cost of Dignified Living →")}
              </button>
            </div>
          </div>
        </div>

        {loading&&<div style={{textAlign:"center",padding:"60px 0"}}><div style={{width:44,height:44,border:"3px solid #EEF3F8",borderTopColor:"#0F2336",borderRadius:"50%",animation:"spin 0.8s linear infinite",margin:"0 auto 16px"}}/><div style={{fontSize:15,color:"#0F2336"}}>Calculating…</div></div>}
        {result&&<ResultPanel result={result} lang={lang}/>}
        {result&&<FeedbackPanel result={result} lang={lang} sessionId={sessionRef.current}/>}

        {/* Priority Tier Guide */}
        <div style={{marginTop:40,background:"#fff",border:"1px solid rgba(15,35,54,0.1)",borderRadius:14,overflow:"hidden"}}>
          <div style={{background:"#0F2336",padding:"18px 22px"}}>
            <div style={{fontSize:15,fontWeight:600,color:"#fff",marginBottom:4}}>{lang==="hi"?"प्राथमिकता स्तरों को समझें":"Understanding the Priority Tiers"}</div>
            <div style={{fontSize:12,color:"#A8C4D8",lineHeight:1.6}}>{lang==="hi"?"गरिमा सूचकांक मास्लो टोकरी, कानूनी न्यूनतम वेतन और प्रचलित बाजार वेतन के बीच तीन-तरफा तुलना का उपयोग करता है।":"Dignity Index uses a three-way comparison between the Maslow cost basket, the legal minimum wage, and the prevailing market wage to classify every result into one of four priority tiers."}</div>
          </div>
          <div className="tier-grid" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:0}}>
            {[
              {num:1,border:"#0E7C69",bg:"#F0F9F6",text:"#0A5C4D",numBg:"#0E7C69",
                short:   lang==="hi"?"गरिमा प्राप्त":"Dignity Met",
                headline:lang==="hi"?"मास्लो टोकरी प्रभावी न्यूनतम है":"Maslow basket is the operative floor",
                rule:    lang==="hi"?"प्रचलित वेतन ≥ DWI टोकरी":"Prevailing wage ≥ DWI basket",
                meaning: lang==="hi"?"नियोक्ता गरिमा मानक पर या उससे ऊपर भुगतान कर रहे हैं।":"Employers are paying at or above the dignity standard.",
                action:  lang==="hi"?"कोई हस्तक्षेप आवश्यक नहीं। परिवर्तन पर नज़र रखें।":"No intervention required. Monitor for drift.",
                example: lang==="hi"?"IT / सॉफ्टवेयर · बेंगलुरु":"IT / Software · Bangalore"},
              {num:2,border:"#1A4F7A",bg:"#EEF6FF",text:"#0C447C",numBg:"#1A4F7A",
                short:   lang==="hi"?"कानून सुरक्षित":"Law Protecting",
                headline:lang==="hi"?"कानूनी न्यूनतम प्रभावी न्यूनतम है":"Legal minimum is the operative floor",
                rule:    lang==="hi"?"कानूनी न्यूनतम ≥ मास्लो टोकरी":"Legal min ≥ Maslow basket",
                meaning: lang==="hi"?"कानून पहले से ही बुनियादी जरूरतों से ज्यादा की मांग करता है।":"The law already mandates more than bare needs require.",
                action:  lang==="hi"?"सुनिश्चित करें कि कानूनी न्यूनतम वास्तव में लागू और भुगतान किया जा रहा है।":"Ensure legal minimum is actually enforced and paid.",
                example: lang==="hi"?"बागान · हिमाचल प्रदेश":"Plantations · Himachal Pradesh"},
              {num:3,border:"#C47E17",bg:"#FFF8EC",text:"#8A5600",numBg:"#C47E17",
                short:   lang==="hi"?"टोकरी न्यूनतम":"Basket Minimum",
                headline:lang==="hi"?"मास्लो टोकरी प्रभावी न्यूनतम है":"Maslow basket is the operative floor",
                rule:    lang==="hi"?"मास्लो टोकरी > प्रचलित वेतन":"Maslow basket > Prevailing wage",
                meaning: lang==="hi"?"बाजार वेतन गरिमा टोकरी से नीचे है।":"Market wages fall below the dignity basket.",
                action:  lang==="hi"?"DWI टोकरी पर या उससे ऊपर वेतन के लिए वकालत करें।":"Advocate for wages at or above the DWI basket.",
                example: lang==="hi"?"वस्त्र · मध्य प्रदेश":"Textiles · Madhya Pradesh"},
              {num:4,border:"#B33A2A",bg:"#FEF2F0",text:"#B33A2A",numBg:"#B33A2A",
                short:   lang==="hi"?"गरिमा संकट":"Dignity Crisis",
                headline:lang==="hi"?"टोकरी और कानूनी न्यूनतम — दोनों अपूर्ण":"Both basket and legal min are unmet",
                rule:    lang==="hi"?"प्रचलित < टोकरी और < कानूनी न्यूनतम":"Prevailing < basket AND < legal min",
                meaning: lang==="hi"?"सबसे गंभीर स्थिति। कानूनी उल्लंघन और वेतन अपर्याप्तता — दोनों मौजूद।":"The most critical outcome. Enforcement failure and wage inadequacy coexist.",
                action:  lang==="hi"?"अत्यावश्यक: कानूनी प्रवर्तन और वेतन सुधार दोनों आवश्यक।":"Urgent: legal enforcement AND wage reform needed.",
                example: lang==="hi"?"कृषि · उत्तर प्रदेश":"Agriculture · Uttar Pradesh"},
            ].map((tier,idx)=>(
              <div key={tier.num} style={{borderTop:`3px solid ${tier.border}`,borderRight:idx<3?"1px solid rgba(15,35,54,0.08)":"none",padding:"18px 16px",background:tier.bg}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                  <div style={{width:28,height:28,borderRadius:"50%",background:tier.numBg,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,flexShrink:0}}>{tier.num}</div>
                  <div style={{fontSize:12,fontWeight:600,color:tier.text,textTransform:"uppercase",letterSpacing:"0.06em"}}>{tier.short}</div>
                </div>
                <div style={{fontSize:12,fontWeight:500,color:tier.text,marginBottom:6}}>{tier.headline}</div>
                <div style={{fontSize:11,color:tier.text,background:`${tier.border}18`,borderRadius:6,padding:"4px 8px",marginBottom:10,fontFamily:"monospace"}}>{tier.rule}</div>
                <div style={{fontSize:12,color:"#4A6178",lineHeight:1.6,marginBottom:8}}>{tier.meaning}</div>
                <div style={{fontSize:11,color:"#6B7F90",marginBottom:8}}><strong style={{color:"#0F2336"}}>{lang==="hi"?"क्या करें:":"Action:"}</strong> {tier.action}</div>
                <div style={{fontSize:11,color:"#6B7F90"}}><strong style={{color:"#0F2336"}}>{lang==="hi"?"उदाहरण:":"Example:"}</strong> {tier.example}</div>
              </div>
            ))}
          </div>
          <div style={{padding:"14px 22px",borderTop:"1px solid rgba(15,35,54,0.08)",background:"#F7F9FB",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            <span style={{fontSize:11,color:"#6B7F90"}}>{lang==="hi"?"DWI प्राथमिकता क्रम:":"DWI priority order:"}</span>
            {[
              {label:lang==="hi"?"मास्लो टोकरी":"Maslow basket",color:"#0E7C69"},
              {label:lang==="hi"?"कानूनी न्यूनतम":"Legal minimum",color:"#1A4F7A"},
              {label:lang==="hi"?"प्रचलित वेतन":"Prevailing wage",color:"#6B7F90"},
            ].map((item,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
                {i>0&&<span style={{color:"#9BA8B5",fontSize:12}}>›</span>}
                <span style={{fontSize:11,fontWeight:500,color:item.color,padding:"2px 8px",background:`${item.color}15`,borderRadius:10,border:`1px solid ${item.color}30`}}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legal disclaimer */}
      <div style={{background:"#F7F9FB",borderTop:"1px solid rgba(15,35,54,0.08)",padding:"16px 0"}}>
        <div className="container">
          <div style={{fontSize:11,color:"#6B7F90",lineHeight:1.8,textAlign:"center",maxWidth:760,margin:"0 auto"}}>
            {lang==="hi"
              ? <><strong style={{color:"#4A6178"}}>कानूनी अस्वीकरण।</strong> गरिमा वेतन सूचकांक (DWI) एक स्वतंत्र वैज्ञानिक मॉडल का परिणाम है। यह कानूनी सलाह, सरकार द्वारा अनुमोदित वेतन सिफारिश, या वैधानिक न्यूनतम वेतन अधिसूचना नहीं है। परिणाम केवल संदर्भ और शोध उद्देश्यों के लिए हैं।</>
              : <><strong style={{color:"#4A6178"}}>Legal Disclaimer.</strong> The Dignity Index (DWI) is the output of an independent scientific model. It does not constitute legal advice, a government-approved wage recommendation, or a statutory minimum wage notification. Results are for reference and research purposes only.</>}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{borderTop:"1px solid rgba(15,35,54,0.1)",background:"#fff",padding:"16px 0"}}>
        <div className="container" style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
          <div style={{fontSize:11,color:"#6B7F90"}}>{lang==="hi"?"गरिमा सूचकांक · निर्मित: प्रियंक मोहन · पेटेंट लंबित":"Dignity Index · Built by Priyank Mohan · Patent Pending"}</div>
          <div style={{fontSize:11,color:"#9BA8B5"}}>🇮🇳 {lang==="hi"?"भारत · न्यूनतम वेतन अप्रैल 2026":"India · Minimum wages April 2026"}</div>
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        select:focus { outline: 2px solid #1A4F7A; outline-offset: 2px; }
        .nav-link:hover { color: #0F2336 !important; background: #F0F4F8; }
        @media (max-width: 640px) {
          .form-row { grid-template-columns: 1fr !important; }
          .tier-grid { grid-template-columns: 1fr 1fr !important; }
          .detail-grid { grid-template-columns: 1fr !important; }
          .nav-links { display: none !important; }
        }
        @media (max-width: 400px) { .tier-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </>
  );
}
