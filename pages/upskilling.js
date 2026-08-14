// pages/upskilling.js
// Standalone reference page: which Sector Skill Council owns a trade, and how a
// worker gets certified for skill they already have.
//
// Deliberately NOT wired to the calculator result. Nothing here is presented as
// a response to a wage verdict — a Tier 4 outcome is an enforcement and wage
// adequacy failure, not evidence that the worker lacks a certificate. The
// industry selector pre-populates from the calculator only as a convenience.

import { useState, useEffect, useMemo } from "react";
import Head from "next/head";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { useLanguage } from "../components/LanguageProvider";
import { INDUSTRIES, INDUSTRY_SESSION_KEY } from "../lib/industries";
import {
  getUpskilling,
  hasUpskilling,
  SKILL_INDIA_HUB,
  NCVET_URL,
} from "../lib/sectorSkillCouncils";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
  .up-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  @media (max-width: 640px) { .up-grid { grid-template-columns: 1fr !important; } }
`;

const IND_HI = {
  Pottery_Handicraft: "मिट्टी के बर्तन और हस्तशिल्प",
  Textiles_Garment: "वस्त्र और परिधान",
  Agriculture: "कृषि और खेती",
  Plantations: "बागान (चाय/कॉफी)",
  Aquaculture_Seafood: "जलकृषि और समुद्री भोजन",
  Gems_Jewellery: "रत्न और आभूषण",
  Construction: "निर्माण",
  Domestic_Workers: "घरेलू कामगार",
  Transport_Logistics: "परिवहन और लॉजिस्टिक्स",
  Auto_Components: "ऑटो कंपोनेंट्स",
  Hospitality: "आतिथ्य और खाद्य सेवाएं",
  Retail_Trade: "खुदरा और व्यापार",
  Security_Services: "सुरक्षा सेवाएं",
  Mining: "खनन",
};

function Card({ children, accent = "#1A4F7A" }) {
  return (
    <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14,
      padding:"20px 22px", borderTop:`3px solid ${accent}` }}>
      {children}
    </div>
  );
}

function SectionTitle({ children, sub }) {
  return (
    <>
      <div style={{ fontWeight:600, fontSize:14, color:"#0F2336", marginBottom: sub ? 4 : 12 }}>{children}</div>
      {sub && <div style={{ fontSize:12, color:"#6B7F90", marginBottom:14, lineHeight:1.6 }}>{sub}</div>}
    </>
  );
}

export default function Upskilling() {
  const { lang } = useLanguage();
  const hi = lang === "hi";
  const [industry, setIndustry] = useState("");

  // Pre-populate from the calculator, but only if we actually have data for it.
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(INDUSTRY_SESSION_KEY);
      if (stored && hasUpskilling(stored)) setIndustry(stored);
    } catch {}
  }, []);

  // Only industries with a council mapping appear, grouped the same way as the
  // calculator so the two selectors feel like the same control.
  const groups = useMemo(() => {
    const eligible = INDUSTRIES.filter(i => i.available.includes("IN") && hasUpskilling(i.value));
    const bucket = [
      { label: hi ? "शिल्प और अनौपचारिक" : "Craft & Informal",   items: eligible.filter(i => i.lifestyle < 4) },
      { label: hi ? "सेवाएं और मध्य-स्तर" : "Services & Mid-tier", items: eligible.filter(i => i.lifestyle >= 4) },
    ];
    return bucket.filter(g => g.items.length > 0);
  }, [hi]);

  const data = useMemo(() => (industry ? getUpskilling(industry) : null), [industry]);
  const pending = data?.effectiveStatus === "pending";
  const subSectors = data ? (hi && data.subSectorsHi ? data.subSectorsHi : data.subSectors) : [];

  return (
    <>
      <Head>
        <title>{hi ? "कौशल उन्नयन — गरिमा सूचकांक" : "Upskilling — Dignity Index"}</title>
        <meta name="description" content={hi
          ? "अपने उद्योग के लिए क्षेत्र कौशल परिषद और मान्यता (RPL) की जानकारी।"
          : "Find the Sector Skill Council for your trade, and how to get certified for skill you already have."} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav />

      {/* Hero */}
      <div style={{ background:"#1A3A5C", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase",
            background:"rgba(255,255,255,0.12)", display:"inline-block", padding:"3px 10px",
            borderRadius:20, color:"#A8C4D8", marginBottom:12 }}>
            {hi ? "कौशल उन्नयन" : "Upskilling"}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,5vw,40px)",
            lineHeight:1.2, marginBottom:12, fontWeight:400, maxWidth:640 }}>
            {hi ? "जो आप पहले से करते हैं, उसकी मान्यता" : "Recognition for the skill you already have"}
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:600, margin:0 }}>
            {hi
              ? "भारत में हर व्यापार एक क्षेत्र कौशल परिषद के अंतर्गत आता है। पहला कदम आमतौर पर नया कौशल सीखना नहीं है — बल्कि पूर्व शिक्षा की मान्यता (RPL) के ज़रिए उस कौशल का प्रमाणपत्र लेना है जो आपके पास पहले से है।"
              : "Every trade in India sits under a Sector Skill Council. The first rung is usually not learning something new — it is Recognition of Prior Learning (RPL), which certifies the skill you already work with."}
          </p>
        </div>
      </div>

      <div style={{ background:"#F7F9FB", padding:"28px 0 64px", minHeight:"50vh" }}>
        <div className="container">

          {/* Selector */}
          <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14,
            padding:"20px 22px", marginBottom:20 }}>
            <label htmlFor="up-industry" style={{ display:"block", fontSize:11, fontWeight:600,
              color:"#4A6178", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
              {hi ? "उद्योग" : "Industry"}
            </label>
            <select
              id="up-industry"
              value={industry}
              onChange={e => setIndustry(e.target.value)}
              style={{ width:"100%", padding:"10px 12px", borderRadius:10,
                border:"1px solid rgba(15,35,54,0.2)", fontSize:13,
                color: industry ? "#0F2336" : "#9BA8B5", background:"#fff",
                fontFamily:"inherit", appearance:"none", cursor:"pointer", outline:"none" }}
            >
              <option value="">{hi ? "उद्योग चुनें…" : "Select industry…"}</option>
              {groups.map(g => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map(i => (
                    <option key={i.value} value={i.value}>
                      {hi ? (IND_HI[i.value] || i.label) : i.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div style={{ fontSize:11, color:"#6B7F90", marginTop:8, lineHeight:1.6 }}>
              {hi
                ? "केवल वे उद्योग दिखाए गए हैं जिनके लिए हमारे पास परिषद की जानकारी है। सूची में न होने का अर्थ है कि उस व्यापार के लिए कोई क्षेत्र कौशल परिषद नहीं है।"
                : "Only industries we hold council data for are listed. An absent trade means no Sector Skill Council owns it — not that we have yet to look."}
            </div>
          </div>

          {/* Empty state */}
          {!data && (
            <div style={{ background:"#fff", border:"1px dashed rgba(15,35,54,0.18)", borderRadius:14,
              padding:"40px 24px", textAlign:"center" }}>
              <div style={{ fontSize:26, marginBottom:10 }}>🎓</div>
              <div style={{ fontSize:14, color:"#4A6178", lineHeight:1.7, maxWidth:420, margin:"0 auto" }}>
                {hi
                  ? "अपने व्यापार की क्षेत्र कौशल परिषद और मान्यता के रास्ते देखने के लिए ऊपर एक उद्योग चुनें।"
                  : "Choose an industry above to see its Sector Skill Council and the route to getting certified."}
              </div>
            </div>
          )}

          {/* Content */}
          {data && (
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

              {/* Council */}
              <Card accent="#0E7C69">
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start",
                  gap:12, flexWrap:"wrap", marginBottom:10 }}>
                  <div style={{ flex:1, minWidth:220 }}>
                    <div style={{ fontSize:11, color:"#6B7F90", textTransform:"uppercase",
                      letterSpacing:"0.06em", marginBottom:6 }}>
                      {hi ? "क्षेत्र कौशल परिषद" : "Sector Skill Council"}
                    </div>
                    <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:20,
                      color:"#0F2336", lineHeight:1.3, marginBottom:4 }}>
                      {data.council.name}
                    </div>
                    <div style={{ fontSize:12, color:"#6B7F90" }}>{data.council.abbr}</div>
                  </div>
                  <span style={{ fontSize:10, fontWeight:700, letterSpacing:"0.06em",
                    textTransform:"uppercase", padding:"3px 10px", borderRadius:8,
                    background: pending ? "#FFF8EC" : "#F0F9F6",
                    color: pending ? "#8A5600" : "#0A5C4D",
                    border: `1px solid ${pending ? "#F0C070" : "#A8D5C8"}` }}>
                    {pending
                      ? (hi ? "सत्यापन बाकी" : "Pending verification")
                      : (hi ? "सत्यापित" : "Verified")}
                  </span>
                </div>

                <div style={{ fontSize:13, color:"#4A6178", lineHeight:1.7, marginBottom:14 }}>
                  {hi ? data.council.coversHi : data.council.covers}
                </div>

                {subSectors.length > 0 && (
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
                    {subSectors.map(s => (
                      <span key={s} style={{ fontSize:11, color:"#0A5C4D", background:"#F0F9F6",
                        border:"1px solid #A8D5C8", borderRadius:20, padding:"3px 10px" }}>{s}</span>
                    ))}
                  </div>
                )}

                <a href={data.council.url} target="_blank" rel="noopener noreferrer"
                  style={{ display:"inline-flex", alignItems:"center", gap:6, fontSize:13,
                    color:"#1A4F7A", textDecoration:"underline", textUnderlineOffset:3 }}>
                  {hi ? "परिषद की आधिकारिक साइट" : "Council's official site"} ↗
                </a>

                {pending && (
                  <div style={{ marginTop:14, padding:"10px 14px", background:"#FFF8EC",
                    borderRadius:8, borderLeft:"3px solid #C47E17" }}>
                    <div style={{ fontSize:11, color:"#8A5600", lineHeight:1.7 }}>
                      {hi
                        ? "यह परिषद इस व्यापार की मालिक है, लेकिन हमने इसकी वेबसाइट और नौकरी-भूमिका सूची की जाँच अभी नहीं की है। विवरण के लिए सीधे परिषद से पुष्टि करें।"
                        : "This council owns the trade, but we have not yet checked its site or job-role catalogue against a primary source. Confirm details with the council directly."}
                    </div>
                  </div>
                )}
              </Card>

              <div className="up-grid">
                {/* RPL */}
                <Card accent="#0E7C69">
                  <SectionTitle sub={hi
                    ? "उस कौशल का प्रमाणपत्र जो आपके पास पहले से है"
                    : "Certification for skill you already work with"}>
                    {hi ? "पहला कदम — पूर्व शिक्षा की मान्यता (RPL)" : "First rung — Recognition of Prior Learning"}
                  </SectionTitle>
                  <p style={{ fontSize:13, color:"#4A6178", lineHeight:1.8, margin:"0 0 12px" }}>
                    {hi
                      ? "RPL कोई नया कोर्स नहीं है। यह एक मूल्यांकन है जो वर्षों के काम से अर्जित कौशल को औपचारिक, राष्ट्रीय स्तर पर मान्य प्रमाणपत्र में बदल देता है। कई कामगारों के लिए यही सबसे छोटा और सबसे उपयोगी कदम है।"
                      : "RPL is not a course. It is an assessment that converts skill built over years of work into a formal, nationally recognised certificate. For most workers this is the shortest and most useful step."}
                  </p>
                  {data.rplNote && (
                    <div style={{ fontSize:12, color:"#0A5C4D", background:"#F0F9F6",
                      borderRadius:8, padding:"10px 12px", lineHeight:1.7 }}>
                      {hi ? (data.rplNoteHi || data.rplNote) : data.rplNote}
                    </div>
                  )}
                </Card>

                {/* Progression */}
                <Card accent="#7B52AB">
                  <SectionTitle sub={hi
                    ? "उसी परिषद के अंतर्गत अगली NSQF भूमिका"
                    : "The next NSQF role within the same council"}>
                    {hi ? "दूसरा कदम — प्रगति" : "Second rung — Progression"}
                  </SectionTitle>
                  {data.jobRoles.length > 0 ? (
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {data.jobRoles.map(r => (
                        <div key={r.title} style={{ display:"flex", alignItems:"center", gap:10,
                          padding:"10px 12px", background:"#F7F9FB", borderRadius:8 }}>
                          <span style={{ fontSize:13, color:"#0F2336", flex:1 }}>
                            {hi ? (r.titleHi || r.title) : r.title}
                          </span>
                          {r.nsqf && (
                            <span style={{ fontSize:11, color:"#7B52AB", background:"#7B52AB18",
                              borderRadius:6, padding:"2px 8px" }}>NSQF {r.nsqf}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize:13, color:"#6B7F90", lineHeight:1.8, margin:0 }}>
                      {hi
                        ? "इस व्यापार के लिए नौकरी-भूमिकाओं की सूची अभी सत्यापित नहीं है। परिषद की योग्यता पैक सूची में वर्तमान भूमिकाएं देखें — हम यहाँ कोई भूमिका तब तक नहीं दिखाते जब तक उसकी पुष्टि न हो जाए।"
                        : "Job roles for this trade are not verified yet. Check the council's qualification pack listing for current roles — we do not show a role here until we have seen it at source."}
                    </p>
                  )}
                </Card>
              </div>

              {/* Availability caveat — the important one */}
              <div style={{ background:"#FFF8EC", border:"1px solid #F0C070", borderRadius:14,
                padding:"16px 20px", display:"flex", gap:12, alignItems:"flex-start" }}>
                <span style={{ fontSize:18, flexShrink:0, lineHeight:1.4 }}>⚠️</span>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:"#8A5600", marginBottom:5 }}>
                    {hi ? "हम यह नहीं बता सकते कि आपके पास कोई कार्यक्रम चल रहा है या नहीं।" : "We cannot tell you whether a programme is running near you."}
                  </div>
                  <div style={{ fontSize:12, color:"#8A5600", lineHeight:1.8 }}>
                    {hi
                      ? "RPL स्थान-विशिष्ट परियोजनाओं के रूप में चलता है, न कि लगातार खुले नामांकन के रूप में। बैच खुलते और बंद होते रहते हैं। आपके ज़िले में इस समय क्या उपलब्ध है, यह जानने के लिए नीचे दिए गए आधिकारिक स्रोतों की जाँच करें।"
                      : "RPL runs as location-specific projects, not standing open enrolment. Batches open and close. Check the official sources below for what is actually available in your district right now."}
                  </div>
                </div>
              </div>

              {/* Official links */}
              <Card accent="#1A4F7A">
                <SectionTitle sub={hi
                  ? "वर्तमान उपलब्धता केवल इन्हीं स्रोतों पर भरोसेमंद है"
                  : "Current availability is only reliable at source"}>
                  {hi ? "कहाँ देखें" : "Where to look"}
                </SectionTitle>
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  {[
                    { href: SKILL_INDIA_HUB,
                      label: hi ? "स्किल इंडिया डिजिटल हब" : "Skill India Digital Hub",
                      note:  hi ? "सरकार का केंद्रीय पोर्टल — पाठ्यक्रम, केंद्र और नामांकन" : "The government's central portal — courses, centres and enrolment" },
                    { href: data.council.url,
                      label: hi ? `${data.council.abbr} — परिषद की साइट` : `${data.council.abbr} — council site`,
                      note:  hi ? "इस व्यापार की भूमिकाएं, मूल्यांकन और मान्यता प्राप्त केंद्र" : "Job roles, assessments and affiliated centres for this trade" },
                    { href: NCVET_URL,
                      label: hi ? "NCVET" : "NCVET",
                      note:  hi ? "राष्ट्रीय नियामक — पुरस्कार निकायों की मान्यता जाँचें" : "The national regulator — verify awarding body recognition" },
                  ].map(l => (
                    <a key={l.href + l.label} href={l.href} target="_blank" rel="noopener noreferrer"
                      style={{ display:"block", padding:"12px 14px", background:"#F7F9FB",
                        borderRadius:10, textDecoration:"none", border:"1px solid rgba(15,35,54,0.08)" }}>
                      <div style={{ fontSize:13, color:"#1A4F7A", fontWeight:500, marginBottom:2 }}>{l.label} ↗</div>
                      <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.6 }}>{l.note}</div>
                    </a>
                  ))}
                </div>
              </Card>

              {/* Provenance footer */}
              <div style={{ padding:"12px 16px", background:"#EEF3F8", borderRadius:10 }}>
                <div style={{ fontSize:11, color:"#4A6178", lineHeight:1.8 }}>
                  {data.source
                    ? <><strong style={{ color:"#0F2336" }}>{hi ? "स्रोत:" : "Source:"}</strong> {data.source}
                        {data.verifiedDate && <> · {hi ? "सत्यापित" : "verified"} {data.verifiedDate}</>}</>
                    : (hi
                        ? "इस प्रविष्टि के लिए अभी कोई प्राथमिक स्रोत दर्ज नहीं है।"
                        : "No primary source is recorded for this entry yet.")}
                </div>
              </div>

              {/* Framing note */}
              <div style={{ padding:"12px 16px", background:"#fff", border:"1px solid rgba(15,35,54,0.1)",
                borderRadius:10 }}>
                <div style={{ fontSize:11, color:"#6B7F90", lineHeight:1.8 }}>
                  {hi
                    ? "यह पृष्ठ एक संदर्भ है, सिफ़ारिश नहीं। कम वेतन का कारण आमतौर पर प्रमाणपत्र की कमी नहीं, बल्कि कानून के प्रवर्तन और वेतन की अपर्याप्तता है। प्रमाणन उस ढांचागत समस्या का विकल्प नहीं है।"
                    : "This page is a reference, not a recommendation. Low pay is usually a matter of enforcement and wage adequacy, not a missing certificate. Certification is not a substitute for that structural problem."}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
