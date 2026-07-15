// pages/methodology.js
import { useState } from "react";
import Head from "next/head";
import SiteNav from "../components/SiteNav";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
  .nav-link:hover { color: #0F2336 !important; background: #F0F4F8; }
  @media (max-width: 640px) { .nav-links { display: none !important; } }
`;

export default function Methodology() {
  const [lang, setLang] = useState("en");

  return (
    <>
      <Head>
        <title>Methodology — Dignity Index</title>
        <meta name="description" content="How the Dignity Index estimates the cost of a dignified life using Maslow's hierarchy of needs." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav lang={lang} setLang={setLang} />

      {/* Hero */}
      <div style={{ background:"#0F2336", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(255,255,255,0.1)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8", marginBottom:12 }}>
            How It Works
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(26px,5vw,42px)", lineHeight:1.2, marginBottom:12, fontWeight:400 }}>
            {lang==="hi" ? "पद्धति" : "Methodology"}
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:560, margin:0 }}>
            {lang==="hi"
              ? "गरिमा वेतन सूचकांक एक तीन-चरणीय वैज्ञानिक मॉडल है जो प्रति-कर्मचारी टेक-होम वेतन का अनुमान लगाता है।"
              : "A three-stage scientific model that estimates what a dignified life actually costs — industry by industry, state by state — starting from human needs, not wages."}
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ background:"#fff", padding:"48px 0 64px" }}>
        <div className="container">
          <div style={{ maxWidth:800, margin:"0 auto" }}>

            <p style={{ fontSize:15, color:"#4A6178", lineHeight:1.9, marginBottom:36 }}>
              {lang==="hi"
                ? "गरिमा वेतन सूचकांक एक तीन-चरणीय वैज्ञानिक मॉडल है। यह मास्लो की मानवीय आवश्यकताओं के पदानुक्रम पर आधारित एक आदर्शात्मक मानक है — केवल घरेलू व्यय डेटा पर नहीं। यह वेतन (जो लोग पाते हैं) से शुरू करने के बजाय जरूरतों (जो लोगों को खर्च करना होगा) से शुरू करता है।"
                : "Dignity Index uses a three-stage scientific model to estimate what a dignified life actually costs. Rather than starting from wages (what people are paid), it starts from needs (what people must spend) and works backward to what income is required to meet those needs. It is normative — grounded in Maslow's hierarchy of human needs — rather than descriptive. Unlike methodologies that calibrate against observed household spending (which encodes deprivation as the target), the DWI asks what workers should spend to meet their needs at their lifestyle level."}
            </p>

            {/* Three stages */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:20, marginBottom:48 }}>
              {[
                { num:"01", color:"#1A4F7A",
                  title: lang==="hi" ? "उद्योग जीवनशैली वर्गीकरण" : "Industry Lifestyle Classification",
                  body: lang==="hi"
                    ? "प्रत्येक उद्योग को 1–10 के पैमाने पर एक जीवनशैली स्कोर दिया जाता है। L<4.0 (बुनियादी स्तर — कृषि, निर्माण, ईंट भट्ठा) पर बाल देखभाल कोई सीधी नकद लागत नहीं है। L≥4.0 पर, परिवार में बच्चों की उपस्थिति में बाल देखभाल लागत जोड़ी जाती है।"
                    : "Every industry is assigned a lifestyle score (1–10) reflecting the typical standard of living and spending capacity of workers in that sector. A brick kiln worker and a software engineer require fundamentally different cost baskets — not just scaled-up amounts, but different proportions across Maslow's tiers. This score also determines whether childcare is included as a direct cost: below L=4.0 (Basic tier — agriculture, construction, informal labour), childcare is not a market expense, as children are typically cared for by family or on-site. Above L=4.0, a graduated childcare cost is added." },
                { num:"02", color:"#0E7C69",
                  title: lang==="hi" ? "मास्लो लागत अनुमान" : "Maslow Cost Estimation",
                  body: lang==="hi"
                    ? "नौ व्यय श्रेणियां — भोजन, ऊर्जा, आवास, स्वास्थ्य सेवा, परिवहन, मोबाइल/इंटरनेट, बाल देखभाल (जहां लागू हो), सामाजिक भागीदारी और अवकाश — मास्लो के पदानुक्रम से जोड़ी जाती हैं। कुल घरेलू लागत को प्रति-घर कमाने वाले सदस्यों की अनुमानित संख्या से विभाजित किया जाता है।"
                    : "Nine spending categories are computed and mapped to Maslow's hierarchy: food, energy, housing, healthcare, transport, and mobile/internet (Safety tier); social participation (Belonging); and leisure (Esteem). Childcare is added for Middle and higher lifestyle tiers when children are present. Each category is amplified by a lifestyle-specific function — higher-order needs scale more steeply than physiological needs, consistent with Engel's Law. The total household basket is then divided by the estimated number of earners per household (1.0 for Basic tier, 1.2 for Middle, 1.5 for Upper-Middle/Luxury) to derive the per-earner cost of dignified living." },
                { num:"03", color:"#7B52AB",
                  title: lang==="hi" ? "आधार और निर्णय" : "Grounding & Verdict",
                  body: lang==="hi"
                    ? "प्रति-कर्मचारी लागत की तुलना प्रचलित वेतन और कानूनी न्यूनतम वेतन से की जाती है। एक विशेष तंत्र अनौपचारिक क्षेत्रों में संरचनात्मक शोषण को लागत अधिक-अनुमान से अलग करता है।"
                    : "The per-worker cost basket is compared against real prevailing wages (P25, P50, P75) and the applicable legal minimum wage to produce a Priority Tier verdict (1–4). A novel dignity crisis detection mechanism uses the lifestyle score as a discriminating feature to distinguish structural wage exploitation in informal sectors from model overestimation — preventing the systematic understatement of wage gaps for the most vulnerable workers. A separate informality flag is raised when prevailing wages fall below 75% of the legal minimum, indicating both a dignity gap and an enforcement failure." },
              ].map((s) => (
                <div key={s.num} style={{ background:"#F7F9FB", borderRadius:12, padding:"24px 20px", borderTop:`3px solid ${s.color}` }}>
                  <div style={{ fontSize:32, fontWeight:700, color:"rgba(15,35,54,0.1)", fontFamily:"'DM Serif Display',serif", marginBottom:10 }}>{s.num}</div>
                  <div style={{ fontSize:15, fontWeight:600, color:"#0F2336", marginBottom:10 }}>{s.title}</div>
                  <div style={{ fontSize:13, color:"#4A6178", lineHeight:1.8 }}>{s.body}</div>
                </div>
              ))}
            </div>

            {/* How to interpret */}
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, color:"#0F2336", marginBottom:16, fontWeight:400 }}>
              {lang==="hi" ? "परिणामों की व्याख्या कैसे करें" : "How to Interpret Results"}
            </h2>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.8, marginBottom:16 }}>
              {lang==="hi"
                ? "प्रत्येक DWI परिणाम में पाँच मुख्य आउटपुट हैं: गरिमा वेतन (प्रति-कर्मचारी टेक-होम), कानूनी न्यूनतम वेतन, प्रचलित बाजार वेतन (P25/P50/P75), प्राथमिकता स्तर (1–4), और डेटा कवरेज के अनुसार मॉडल विश्वास स्कोर।"
                : "Every result shows five outputs: the Dignified Cost of Living (per-earner monthly estimate), the Legal Minimum Wage (statutory floor), the Prevailing Market Wage (P25/P50/P75), a Priority Tier (1–4), and a model confidence score adjusted for data coverage. The household note shows how total family cost is divided by estimated earners to reach the per-person figure."}
            </p>

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:12, marginBottom:32 }}>
              {[
                { tier:"Tier 1", label:"Dignity Met",    color:"#0E7C69", bg:"#F0F9F6", body:"Prevailing wages meet or exceed the DWI." },
                { tier:"Tier 2", label:"Law Protecting", color:"#1A4F7A", bg:"#EEF6FF", body:"The legal minimum already exceeds the Maslow basket." },
                { tier:"Tier 3", label:"Basket Minimum", color:"#8A5600", bg:"#FFF8EC", body:"Prevailing wages fall below the DWI basket." },
                { tier:"Tier 4", label:"Dignity Crisis", color:"#B33A2A", bg:"#FEF2F0", body:"Prevailing wages fall below both the DWI and the legal minimum." },
              ].map(t => (
                <div key={t.tier} style={{ background:t.bg, borderRadius:10, padding:"14px 14px", borderLeft:`3px solid ${t.color}` }}>
                  <div style={{ fontSize:11, fontWeight:700, color:t.color, letterSpacing:"0.06em", marginBottom:4 }}>{t.tier} — {t.label}</div>
                  <div style={{ fontSize:12, color:"#4A6178", lineHeight:1.6 }}>{t.body}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize:13, color:"#6B7F90", lineHeight:1.7, padding:"14px 18px", background:"#F7F9FB", borderRadius:8, marginBottom:48 }}>
              <strong style={{ color:"#4A6178" }}>Important:</strong> The Dignified Cost of Living is a per-earner, post-tax monthly figure — what one earning member must actually receive to cover the household's needs at their lifestyle level. It is not a gross CTC. Employers should add ~24% for employer-side PF (12%) and ESIC (3.25%) plus applicable income tax to arrive at the gross CTC.
            </div>

            {/* Data sources */}
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, color:"#0F2336", marginBottom:16, fontWeight:400 }}>
              {lang==="hi" ? "डेटा स्रोत" : "Data Sources"}
            </h2>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.8, marginBottom:24 }}>
              {lang==="hi"
                ? "DWI अनुमान श्रम ब्यूरो, ASI, और Numbeo के आधिकारिक डेटा पर आधारित हैं और वैश्विक जीवित वेतन गठबंधन के अंकर पद्धति बेंचमार्क के विरुद्ध मान्य हैं।"
                : "DWI cost baskets are calibrated from authoritative national data sources and validated against the Anker Methodology living wage benchmarks published by the Global Living Wage Coalition. Minimum wage floors are sourced from official government notifications and updated biannually following Central Government VDA revision cycles (April and October)."}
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
              <div key={section.country} style={{ marginBottom:28 }}>
                <div style={{ fontSize:15, fontWeight:600, color:"#0F2336", marginBottom:12, display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:20 }}>{section.flag}</span> {section.country}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {section.sources.map(s => (
                    <div key={s.label} style={{ padding:"12px 16px", background:"#F7F9FB", borderRadius:8, borderLeft:"2px solid rgba(15,35,54,0.15)" }}>
                      <a href={s.url} target="_blank" rel="noreferrer" style={{ fontSize:13, fontWeight:600, color:"#1A4F7A", textDecoration:"none", display:"block", marginBottom:4 }}>{s.label} ↗</a>
                      <div style={{ fontSize:12, color:"#6B7F90", lineHeight:1.6 }}>{s.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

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
    </>
  );
}
