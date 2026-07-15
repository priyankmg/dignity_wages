// pages/why-it-matters.js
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

export default function WhyItMatters() {
  const [lang, setLang] = useState("en");

  return (
    <>
      <Head>
        <title>Why It Matters — Dignity Index</title>
        <meta name="description" content="The wage gap you cannot see is the one you cannot close. Why access to living wage data matters for India's workers." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav lang={lang} setLang={setLang} />

      {/* Hero */}
      <div style={{ background:"#0A3D2E", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(91,184,160,0.2)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#5BB8A0", marginBottom:12 }}>
            Why It Matters
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,5vw,40px)", lineHeight:1.2, marginBottom:12, fontWeight:400, maxWidth:640 }}>
            {lang==="hi"
              ? "जो खाई दिखती नहीं, वो बंद नहीं होती"
              : "The wage gap you cannot see is the one you cannot close"}
          </h1>
          <p style={{ fontSize:14, color:"rgba(255,255,255,0.7)", lineHeight:1.7, maxWidth:520, margin:0 }}>
            {lang==="hi"
              ? "भारत के अनौपचारिक श्रमिकों के लिए गरिमा, अनुपालन और पहुंच पर।"
              : "On dignity, compliance, and access to information for India's informal workers."}
          </p>
        </div>
      </div>

      {/* Article */}
      <div style={{ background:"#fff", padding:"48px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>

            <p style={{ fontSize:17, color:"#0F2336", lineHeight:1.95, marginBottom:28, fontWeight:400 }}>
              In India's agricultural heartland — Uttar Pradesh, Bihar, Rajasthan — prevailing wages for unskilled agricultural workers frequently fall below even the statutory minimum wage, itself a figure that has not historically kept pace with the actual cost of living. A worker may receive the notified minimum wage and still be unable to afford food, healthcare, and transport for a family of three.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:24 }}>
              This is not a story about a lawbreaker. It is a story about a law that was never designed to be enough. And it is not unique to any one state. In the construction zones outside Pune, a daily-wage worker earning ₹500 per day — above the notified unskilled minimum — cannot afford a one-room flat, three meals, and a basic mobile plan for a family of four. The arithmetic of dignity does not close.
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              The frameworks exist. The gap persists.
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              Richard and Martha Anker spent over a decade developing a rigorous, peer-reviewed methodology for estimating living wages — the Anker Methodology, now adopted by the Global Living Wage Coalition and used by organisations like Fairtrade International, Rainforest Alliance, and the Forest Stewardship Council. The ILO publishes ILOSTAT. National statistics offices publish household expenditure surveys. The data exists.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              But a single Anker Methodology living wage study costs between $20,000 and $50,000, takes months to complete, and produces a PDF report. A PDF that a brick kiln contractor in Jharkhand will never read. A PDF that a supply chain compliance officer at a mid-size apparel brand cannot query against a live supplier database. A PDF that becomes outdated the moment the Consumer Price Index changes.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              The frameworks are robust. The access is not. And access — not research — is where the gap lives.
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              Compliance is not the same as dignity.
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              The most stubborn feature of India's informal economy is not lawlessness. It is something subtler: the coexistence of technical compliance with genuine deprivation. An agricultural labourer in Rural Uttar Pradesh may receive the central government's notified minimum wage for unskilled work while spending more than that on food alone for a family of three, with nothing left for healthcare, transport, or any margin against a medical emergency or a crop failure.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              In the salt farming regions of Kutch, piece-rate workers earn between ₹4,000 and ₹7,000 a month during the harvest season — wages set by informal convention, not statute, and rarely challenged because neither the worker nor the contractor has access to any tool that tells them what a dignified wage would actually look like for that location, that family, that time of year.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              This is the problem that no law alone can solve. Awareness must precede advocacy. A worker who does not know she is underpaid cannot negotiate. An employer who has never seen a living wage benchmark for his sector cannot act on one. A journalist who cannot query a public API cannot write the story that puts the number in front of a policymaker.
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              Supply chains need more than annual audits.
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              The past decade has seen a genuine shift in corporate responsibility. Multinational brands across garments, food, electronics, and commodities have adopted living wage commitments in their supplier codes of conduct. ESG reporting now asks companies to disclose whether their Tier 1 and Tier 2 suppliers pay a living wage. This is meaningful progress.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              But the infrastructure to support these commitments has not kept pace. Compliance audits are typically annual, cover Tier 1 suppliers, and use static benchmark data that may be years out of date. A garment manufacturer in Gujarat that passed a living wage audit in 2022 may be paying significantly below the 2026 living wage after four years of inflation — with no automated flag, no real-time benchmark, and no mechanism for continuous monitoring short of commissioning an entirely new Anker study.
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              What we are doing about it.
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              The Dignity Wage Index is an independent research initiative. We are not a government body, a certification authority, or a legal representative. We do not enforce wage laws. We do not audit employers. We are researchers and technologists who believe that access to credible, real-time, location-specific wage information is a foundational prerequisite for everything else — advocacy, accountability, policy, and negotiation.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              We built a scientific model — grounded in Maslow's hierarchy of human needs, calibrated against statutory minimum wages and real wage data, and validated against the Anker Methodology's published benchmarks — that can produce a dignified living cost estimate for any industry-state combination in under ten seconds, for free, updated twice yearly as government notifications change. We built it as a public web tool. We built it in Hindi, because the workers who need it most do not read English.
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:36 }}>
              The Dignity Wage Index does not replace the Anker Methodology. It does not replace government wage policy. It does not replace labour unions or legal enforcement. It does exactly one thing: it makes the number visible. Because you cannot close a gap you cannot see.
            </p>

            <div style={{ borderLeft:"3px solid #5BB8A0", paddingLeft:20, marginBottom:0 }}>
              <p style={{ fontSize:16, fontStyle:"italic", color:"#0F2336", lineHeight:1.9, margin:0 }}>
                "Necessitous men are not free men."
              </p>
              <p style={{ fontSize:12, color:"#6B7F90", marginTop:8, margin:"8px 0 0" }}>
                — Franklin D. Roosevelt, 1944. Quoted in Anker &amp; Anker (2017), <em>Living Wages Around the World</em>.
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop:"1px solid rgba(15,35,54,0.1)", background:"#fff", padding:"16px 0" }}>
        <div className="container" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
          <div style={{ fontSize:11, color:"#6B7F90" }}>
            {lang==="hi" ? "गरिमा सूचकांक · निर्मित: प्रियंक मोहन · पेटेंट लंबित" : "Dignity Index · Built by Priyank Mohan · Patent Pending"}
          </div>
          <div style={{ fontSize:11, color:"#9BA8B5" }}>🇮🇳 India</div>
        </div>
      </div>
    </>
  );
}
