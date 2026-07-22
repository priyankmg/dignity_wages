// pages/about.js
import { useState } from "react";
import Head from "next/head";
import SiteNav from "../components/SiteNav";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
`;

export default function About() {
  const [lang, setLang] = useState("en");
  const hi = lang === "hi";

  return (
    <>
      <Head>
        <title>{hi ? "परिचय — गरिमा सूचकांक" : "About — Dignity Index"}</title>
        <meta name="description" content={hi
          ? "गरिमा सूचकांक प्रियंक मोहन की सोच का परिणाम है — तकनीक को सही दिशा में लगाकर जटिल समस्याओं को सुलझाने का प्रयास।"
          : "Dignity Index is the brainchild of Priyank Mohan — a technologist using technology to make the cost of a dignified life visible."} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav lang={lang} setLang={setLang} />

      <div style={{ background:"#1A3A5C", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(255,255,255,0.12)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8", marginBottom:12 }}>
            {hi ? "परिचय" : "About"}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(26px,5vw,42px)", lineHeight:1.2, marginBottom:12, fontWeight:400, maxWidth:640 }}>
            {hi ? "गरिमा सूचकांक के पीछे" : "Behind the Dignity Index"}
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:560, margin:0 }}>
            {hi
              ? "एक विचार से एक उपकरण तक — गरिमापूर्ण जीवन की लागत को दृश्यमान बनाना।"
              : "From an idea to a tool — making the cost of a dignified life visible."}
          </p>
        </div>
      </div>

      <div style={{ background:"#fff", padding:"48px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>
            <p style={{ fontSize:17, color:"#0F2336", lineHeight:1.95, marginBottom:24 }}>
              {hi ? (
                <>
                  गरिमा सूचकांक (DI){" "}
                  <a href="https://www.linkedin.com/in/priyankmohan/" target="_blank" rel="noopener noreferrer"
                    style={{ color:"#1A4F7A", textDecoration:"underline", textUnderlineOffset:3 }}>
                    प्रियंक मोहन
                  </a>
                  {" "}की सोच का परिणाम है। प्रियंक एक प्रौद्योगिकीविद् हैं और दृढ़ता से मानते हैं कि तकनीक, जब सही दिशा में लगाई जाए, उन समस्याओं को भी सुलझा सकती है जो सतह पर अत्यधिक जटिल लगती हैं।
                </>
              ) : (
                <>
                  Dignity Index is the brainchild of{" "}
                  <a href="https://www.linkedin.com/in/priyankmohan/" target="_blank" rel="noopener noreferrer"
                    style={{ color:"#1A4F7A", textDecoration:"underline", textUnderlineOffset:3 }}>
                    Priyank Mohan
                  </a>
                  . Priyank is a technologist and a firm believer that technology, when put to the right use, can help solve problems that seem impossibly complex.
                </>
              )}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:24 }}>
              {hi
                ? "मानवाधिकार क्षेत्र में काम करते हुए उन्हें एक बात ने विशेष रूप से प्रभावित किया: अधिकांश कंपनियां अपनी सप्लाई चेन में कामकाजी परिस्थितियों की निगरानी पर हर साल लाखों डॉलर खर्च करती हैं, लेकिन कीमत निर्धारण और वेतन पर उतनी ही गंभीर चर्चा लगभग नहीं होती। कई कंपनियां श्रमिक स्थितियों में सुधार के लिए अतिरिक्त धन लगाने का वादा करती हैं, फिर भी ज़मीनी हकीकत नहीं बदलती — श्रमिक छोटे और सूक्ष्म उद्योग नियोक्ताओं की दया पर निर्भर रहते हैं, और बिना आवाज़ या लड़ने के साधन के, यह एक कठिन लड़ाई बनी रहती है।"
                : "During his work in the human rights space, he was struck by a quiet imbalance: most companies spend millions of dollars every year monitoring working conditions in their supply chains, yet there is rarely an equivalent conversation about pricing and wages. Many commit additional funds to improve worker conditions — and still the ground reality does not change. Workers remain at the mercy of small and micro-industry employers; without a voice or a means to push back, it is an uphill battle."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:0 }}>
              {hi
                ? "प्रियंक ने DI का विचार वेतन तक सीमित न रहकर जीवन की लागत को देखने के एक वैकल्पिक दृष्टिकोण के रूप में रखा — ताकि यह आंकड़ा उन लोगों तक पहुंचे जिन्हें इसकी सबसे अधिक आवश्यकता है। यह कोई लाभ-कमाई वाली पहल नहीं है — यह एक सार्वजनिक उपकरण है, जिसका उद्देश्य उन लोगों की मदद करना है जिन्हें इसकी ज़रूरत है।"
                : "Priyank conceived DI as an alternate lens for evaluating the cost of living — not wages alone — so that the number becomes visible to the people who need it most. This is not a profit-making initiative; it is a public tool intended to help those who need it."}
            </p>
          </div>
        </div>
      </div>

      <div style={{ borderTop:"1px solid rgba(15,35,54,0.1)", background:"#fff", padding:"16px 0" }}>
        <div className="container" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
          <div style={{ fontSize:11, color:"#6B7F90" }}>
            {hi ? "गरिमा सूचकांक · निर्मित: प्रियंक मोहन · पेटेंट लंबित" : "Dignity Index · Built by Priyank Mohan · Patent Pending"}
          </div>
          <div style={{ fontSize:11, color:"#9BA8B5" }}>🇮🇳 India</div>
        </div>
      </div>
    </>
  );
}
