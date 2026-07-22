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
  const hi = lang === "hi";

  return (
    <>
      <Head>
        <title>{hi ? "यह क्यों मायने रखता है — गरिमा सूचकांक" : "Why It Matters — Dignity Index"}</title>
        <meta name="description" content={hi
          ? "जो वेतन अंतर दिखता नहीं, उसे बंद नहीं किया जा सकता। भारत के श्रमिकों के लिए जीवित वेतन डेटा तक पहुंच क्यों मायने रखती है।"
          : "The wage gap you cannot see is the one you cannot close. Why access to living wage data matters for India's workers."} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav lang={lang} setLang={setLang} />

      {/* Hero */}
      <div style={{ background:"#0A3D2E", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(91,184,160,0.2)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#5BB8A0", marginBottom:12 }}>
            {hi ? "यह क्यों मायने रखता है" : "Why It Matters"}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,5vw,40px)", lineHeight:1.2, marginBottom:12, fontWeight:400, maxWidth:640 }}>
            {hi
              ? "जो खाई दिखती नहीं, वो बंद नहीं होती"
              : "The wage gap you cannot see is the one you cannot close"}
          </h1>
          <p style={{ fontSize:14, color:"rgba(255,255,255,0.7)", lineHeight:1.7, maxWidth:520, margin:0 }}>
            {hi
              ? "भारत के अनौपचारिक श्रमिकों के लिए गरिमा, अनुपालन और जानकारी तक पहुंच पर।"
              : "On dignity, compliance, and access to information for India's informal workers."}
          </p>
        </div>
      </div>

      {/* Article */}
      <div style={{ background:"#fff", padding:"48px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>

            <p style={{ fontSize:17, color:"#0F2336", lineHeight:1.95, marginBottom:28, fontWeight:400 }}>
              {hi
                ? "भारत के कृषि हृदयक्षेत्र — उत्तर प्रदेश, बिहार, राजस्थान — में अकुशल कृषि श्रमिकों का प्रचलित वेतन अक्सर अधिसूचित न्यूनतम वेतन से भी नीचे रहता है, एक ऐसा आंकड़ा जो ऐतिहासिक रूप से वास्तविक जीवन लागत के साथ कदम नहीं मिला पाया है। एक श्रमिक अधिसूचित न्यूनतम वेतन पाकर भी तीन सदस्यों के परिवार के लिए भोजन, स्वास्थ्य सेवा और परिवहन का खर्च नहीं उठा सकता।"
                : "In India's agricultural heartland — Uttar Pradesh, Bihar, Rajasthan, prevailing wages for unskilled agricultural workers frequently fall below even the notified minimum wage, a figure that has not historically kept pace with the actual cost of living. A worker may receive the notified minimum wage and still be unable to afford food, healthcare, and transport for a family of three."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:24 }}>
              {hi
                ? "यह इस बात पर नहीं है कि न्यूनतम वेतन सही है या पर्याप्त है। न्यूनतम वेतन यह सुनिश्चित करने के लिए बनाया गया है कि हर श्रमिक जीवित रहने के लिए न्यूनतम राशि कमाए। लेकिन गरिमापूर्ण जीवन जीने के लिए वह पर्याप्त नहीं है। और यह किसी एक राज्य तक सीमित नहीं है। पुणे के बाहर निर्माण क्षेत्रों में, ₹500 प्रतिदिन कमाने वाला दिहाड़ी मजदूर — अधिसूचित अकुशल न्यूनतम से ऊपर — चार सदस्यों के परिवार के लिए एक कमरे का फ्लैट, तीन भोजन और एक बुनियादी मोबाइल प्लान का खर्च नहीं उठा सकता। गरिमा के साथ जीने के गणित में बड़ा अंतर है।"
                : "This is not about whether the minimum wage is correct or enough. The minimum wage is designed to ensure every worker earns a minimum amount to survive. But that is not sufficient to live a life of dignity. And it is not unique to any one state. In the construction zones outside Pune, a daily-wage worker earning ₹500 per day — above the notified unskilled minimum — cannot afford a one-room flat, three meals, and a basic mobile plan for a family of four. The math to live with dignity has a large gap."}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {hi ? "ढांचे मौजूद हैं। अंतर बना रहता है।" : "The frameworks exist. The gap persists."}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "रिचर्ड और मार्था अंकर ने जीवित वेतन का अनुमान लगाने के लिए एक कठोर, सहकर्मी-समीक्षित पद्धति विकसित करने में एक दशक से अधिक समय लगाया — अंकर पद्धति, जिसे अब वैश्विक जीवित वेतन गठबंधन ने अपनाया है और फेयरट्रेड इंटरनेशनल, रेनफॉरेस्ट अलायंस और फॉरेस्ट स्टीवर्डशिप काउंसिल जैसे संगठन उपयोग करते हैं। ILO, ILOSTAT प्रकाशित करता है। राष्ट्रीय सांख्यिकी कार्यालय घरेलू व्यय सर्वेक्षण प्रकाशित करते हैं। डेटा मौजूद है।"
                : "Richard and Martha Anker spent over a decade developing a rigorous, peer-reviewed methodology for estimating living wages — the Anker Methodology, now adopted by the Global Living Wage Coalition and used by organisations like Fairtrade International, Rainforest Alliance, and the Forest Stewardship Council. The ILO publishes ILOSTAT. National statistics offices publish household expenditure surveys. The data exists."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "लेकिन एक अंकर पद्धति जीवित वेतन अध्ययन की लागत $20,000 से $50,000 के बीच होती है, पूरा होने में महीनों लगते हैं, और एक PDF रिपोर्ट निकलती है। एक ऐसी PDF जिसे झारखंड का ईंट भट्ठा ठेकेदार कभी नहीं पढ़ेगा। एक ऐसी PDF जिसे मध्यम आकार के परिधान ब्रांड का सप्लाई चेन अनुपालन अधिकारी लाइव सप्लायर डेटाबेस के विरुद्ध क्वेरी नहीं कर सकता। एक ऐसी PDF जो उपभोक्ता मूल्य सूचकांक बदलते ही पुरानी हो जाती है।"
                : "But a single Anker Methodology living wage study costs between $20,000 and $50,000, takes months to complete, and produces a PDF report. A PDF that a brick kiln contractor in Jharkhand will never read. A PDF that a supply chain compliance officer at a mid-size apparel brand cannot query against a live supplier database. A PDF that becomes outdated the moment the Consumer Price Index changes."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "ढांचे मजबूत हैं। पहुंच नहीं है। और पहुंच ही वह जगह है जहाँ अंतर रहता है।"
                : "The frameworks are robust. The access is not. And access is where the gap lives."}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {hi ? "अनुपालन गरिमा के समान नहीं है।" : "Compliance is not the same as dignity."}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "भारत की अनौपचारिक अर्थव्यवस्था की सबसे जिद्दी विशेषता तकनीकी अनुपालन और वास्तविक वंचन का साथ-साथ होना है। ग्रामीण उत्तर प्रदेश का एक कृषि मजदूर अकुशल कार्य के लिए केंद्र सरकार का अधिसूचित न्यूनतम वेतन पा सकता है, जबकि तीन सदस्यों के परिवार के केवल भोजन पर उससे अधिक खर्च कर रहा हो — स्वास्थ्य सेवा, परिवहन, या चिकित्सा आपात/फसल विफलता के विरुद्ध किसी मार्जिन के लिए कुछ भी नहीं बचता।"
                : "The most stubborn feature of India's informal economy is the coexistence of technical compliance with genuine deprivation. An agricultural labourer in Rural Uttar Pradesh may receive the central government's notified minimum wage for unskilled work while spending more than that on food alone for a family of three, with nothing left for healthcare, transport, or any margin against a medical emergency or a crop failure."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "कच्छ के नमक खेती क्षेत्रों में, पीस-रेट मजदूर फसल मौसम में ₹4,000 से ₹7,000 प्रति माह कमाते हैं — वेतन अनौपचारिक प्रथा से तय होते हैं, कानून से नहीं, और शायद ही चुनौती दी जाती है क्योंकि न तो श्रमिक और न ही ठेकेदार के पास कोई ऐसा उपकरण है जो बताए कि उस स्थान, उस परिवार, उस मौसम के लिए गरिमापूर्ण वेतन वास्तव में कैसा दिखेगा।"
                : "In the salt farming regions of Kutch, piece-rate workers earn between ₹4,000 and ₹7,000 a month during the harvest season — wages set by informal convention, not statute, and rarely challenged because neither the worker nor the contractor has access to any tool that tells them what a dignified wage would actually look like for that location, that family, that time of year."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "यह वह समस्या है जिसे अकेला कोई कानून हल नहीं कर सकता। जागरूकता वकालत से पहले आनी चाहिए। जो श्रमिक नहीं जानती कि उसे कम भुगतान मिल रहा है, वह मोलभाव नहीं कर सकती। जिस नियोक्ता ने अपने क्षेत्र के लिए जीवित वेतन बेंचमार्क कभी नहीं देखा, वह उस पर कार्रवाई नहीं कर सकता। जो पत्रकार सार्वजनिक API क्वेरी नहीं कर सकता, वह वह कहानी नहीं लिख सकता जो आंकड़े को नीति निर्माता के सामने रखे।"
                : "This is the problem that no law alone can solve. Awareness must precede advocacy. A worker who does not know she is underpaid cannot negotiate. An employer who has never seen a living wage benchmark for his sector cannot act on one. A journalist who cannot query a public API cannot write the story that puts the number in front of a policymaker."}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {hi ? "सप्लाई चेन को वार्षिक ऑडिट से अधिक की जरूरत है।" : "Supply chains need more than annual audits."}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "पिछले दशक में कॉर्पोरेट जिम्मेदारी में वास्तविक बदलाव देखा गया है। परिधान, खाद्य, इलेक्ट्रॉनिक्स और कमोडिटीज में बहुराष्ट्रीय ब्रांडों ने अपने सप्लायर आचार संहिता में जीवित वेतन प्रतिबद्धताएं अपनाई हैं। ESG रिपोर्टिंग अब कंपनियों से पूछती है कि क्या उनके टियर 1 और टियर 2 सप्लायर जीवित वेतन देते हैं। यह सार्थक प्रगति है।"
                : "The past decade has seen a genuine shift in corporate responsibility. Multinational brands across garments, food, electronics, and commodities have adopted living wage commitments in their supplier codes of conduct. ESG reporting now asks companies to disclose whether their Tier 1 and Tier 2 suppliers pay a living wage. This is meaningful progress."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "लेकिन इन प्रतिबद्धताओं का समर्थन करने वाला ढांचा कदम नहीं मिला पाया। अनुपालन ऑडिट आमतौर पर वार्षिक होते हैं, टियर 1 सप्लायर को कवर करते हैं, और स्थिर बेंचमार्क डेटा उपयोग करते हैं जो वर्षों पुराना हो सकता है। गुजरात का एक परिधान निर्माता जिसने 2022 में जीवित वेतन ऑडिट पास किया, चार वर्षों की मुद्रास्फीति के बाद 2026 के जीवित वेतन से काफी नीचे भुगतान कर रहा हो सकता है — बिना किसी स्वचालित ध्वज, बिना रीयल-टाइम बेंचमार्क, और पूरी तरह नए अंकर अध्ययन के अलावा निरंतर निगरानी का कोई तंत्र नहीं।"
                : "But the infrastructure to support these commitments has not kept pace. Compliance audits are typically annual, cover Tier 1 suppliers, and use static benchmark data that may be years out of date. A garment manufacturer in Gujarat that passed a living wage audit in 2022 may be paying significantly below the 2026 living wage after four years of inflation — with no automated flag, no real-time benchmark, and no mechanism for continuous monitoring short of commissioning an entirely new Anker study."}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {hi ? "हम इसके बारे में क्या कर रहे हैं।" : "What we are doing about it."}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "गरिमा सूचकांक (DI) इन्हीं अंतरालों का परिणाम है जिन्हें हम लगातार देख रहे हैं। यह एक स्वतंत्र अनुसंधान पहल है। हम कोई सरकारी निकाय, प्रमाणन प्राधिकरण, या कानूनी प्रतिनिधि नहीं हैं। हम वेतन कानून लागू नहीं करते। हम नियोक्ताओं का ऑडिट नहीं करते। हम शोधकर्ता और प्रौद्योगिकीविद् हैं जो मानते हैं कि विश्वसनीय, रीयल-टाइम, स्थान-विशिष्ट वेतन जानकारी तक पहुंच वकालत, जवाबदेही, नीति और मोलभाव के लिए एक मूलभूत पूर्व शर्त है।"
                : "The Dignity Index (DI) is an outcome of these gaps which we continue to see. It is an independent research initiative. We are not a government body, a certification authority, or a legal representative. We do not enforce wage laws. We do not audit employers. We are researchers and technologists who believe that access to credible, real-time, location-specific wage information is a foundational prerequisite for advocacy, accountability, policy, and negotiation."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {hi
                ? "हमने एक वैज्ञानिक मॉडल बनाया — मास्लो की मानवीय आवश्यकताओं के पदानुक्रम पर आधारित, वैधानिक न्यूनतम वेतन और वास्तविक वेतन डेटा के विरुद्ध कैलिब्रेटेड, और अंकर पद्धति के प्रकाशित बेंचमार्क के विरुद्ध मान्य — जो किसी भी उद्योग-राज्य संयोजन के लिए दस सेकंड से कम में, मुफ्त में, गरिमापूर्ण जीवन लागत का अनुमान दे सकता है, और सरकारी अधिसूचनाओं के बदलने पर वर्ष में दो बार अपडेट होता है। हमने इसे एक सार्वजनिक वेब टूल के रूप में बनाया।"
                : "We built a scientific model — grounded in Maslow's hierarchy of human needs, calibrated against statutory minimum wages and real wage data, and validated against the Anker Methodology's published benchmarks — that can produce a dignified living cost estimate for any industry-state combination in under ten seconds, for free, updated twice yearly as government notifications change. We built it as a public web tool."}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:36 }}>
              {hi
                ? "गरिमा सूचकांक अंकर पद्धति का स्थान नहीं लेता। यह सरकारी वेतन नीति का स्थान नहीं लेता। यह श्रम संघों या कानूनी प्रवर्तन का स्थान नहीं लेता। यह ठीक एक काम करता है: यह आंकड़े को दृश्यमान बनाता है। क्योंकि जो अंतर दिखता नहीं, उसे बंद नहीं किया जा सकता।"
                : "The Dignity Index does not replace the Anker Methodology. It does not replace government wage policy. It does not replace labour unions or legal enforcement. It does exactly one thing: it makes the number visible. Because you cannot close a gap you cannot see."}
            </p>

            <div style={{ borderLeft:"3px solid #5BB8A0", paddingLeft:20, marginBottom:0 }}>
              <p style={{ fontSize:16, fontStyle:"italic", color:"#0F2336", lineHeight:1.9, margin:0 }}>
                {hi
                  ? '"जरूरतमंद मनुष्य स्वतंत्र मनुष्य नहीं होते।"'
                  : '"Necessitous men are not free men."'}
              </p>
              <p style={{ fontSize:12, color:"#6B7F90", marginTop:8, margin:"8px 0 0" }}>
                {hi
                  ? "— फ्रैंकलिन डी. रूज़वेल्ट, 1944। अंकर एवं अंकर (2017), Living Wages Around the World में उद्धृत।"
                  : "— Franklin D. Roosevelt, 1944. Quoted in Anker & Anker (2017), Living Wages Around the World."}
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* Footer */}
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
