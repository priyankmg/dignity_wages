// pages/contact.js
import { useState } from "react";
import Head from "next/head";
import SiteNav from "../components/SiteNav";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
  input, textarea, button { font-family: inherit; }
`;

const fieldStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 8,
  border: "1px solid rgba(15,35,54,0.18)",
  fontSize: 14,
  color: "#0F2336",
  background: "#fff",
  outline: "none",
};

const labelStyle = {
  display: "block",
  fontSize: 11,
  fontWeight: 600,
  color: "#4A6178",
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  marginBottom: 8,
};

export default function Contact() {
  const [lang, setLang] = useState("en");
  const hi = lang === "hi";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = name.trim() && email.trim() && message.trim() && !loading && !done;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim() || null,
          message: message.trim(),
          lang,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || (hi ? "संदेश नहीं भेजा जा सका।" : "Could not send message."));
      setDone(true);
    } catch (err) {
      setError(err.message || (hi ? "कुछ गलत हुआ।" : "Something went wrong."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>{hi ? "संपर्क करें — गरिमा सूचकांक" : "Contact Us — Dignity Index"}</title>
        <meta name="description" content={hi
          ? "गरिमा सूचकांक से जुड़ें — प्रश्न, सुझाव या सहयोग के लिए लिखें।"
          : "Get in touch with Dignity Index — questions, feedback, or partnership."} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav lang={lang} setLang={setLang} />

      <div style={{ background:"#0F2336", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(255,255,255,0.1)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8", marginBottom:12 }}>
            {hi ? "संपर्क" : "Contact"}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(26px,5vw,42px)", lineHeight:1.2, marginBottom:12, fontWeight:400 }}>
            {hi ? "संपर्क करें" : "Contact Us"}
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:560, margin:0 }}>
            {hi
              ? "प्रश्न, सुझाव या सहयोग — हम आपका संदेश पढ़ेंगे।"
              : "Questions, feedback, or partnership — we read every message."}
          </p>
        </div>
      </div>

      <div style={{ background:"#fff", padding:"40px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth:560, margin:"0 auto" }}>
            {done ? (
              <div style={{ background:"#F0F9F6", border:"1px solid #B7E0D4", borderRadius:12, padding:"28px 24px", textAlign:"center" }}>
                <div style={{ fontSize:28, marginBottom:10 }}>✓</div>
                <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#0F2336", marginBottom:8 }}>
                  {hi ? "धन्यवाद" : "Thank you"}
                </div>
                <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.7, margin:0 }}>
                  {hi
                    ? "आपका संदेश दर्ज हो गया है। हम जल्द ही आपसे संपर्क करेंगे।"
                    : "Your message has been recorded. We will get back to you soon."}
                </p>
              </div>
            ) : (
              <form onSubmit={onSubmit} style={{ display:"flex", flexDirection:"column", gap:18 }}>
                <div>
                  <label style={labelStyle}>{hi ? "नाम" : "Name"} *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={120}
                    autoComplete="name"
                    style={fieldStyle}
                    placeholder={hi ? "आपका नाम" : "Your name"}
                  />
                </div>

                <div>
                  <label style={labelStyle}>{hi ? "ईमेल" : "Email"} *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    maxLength={200}
                    autoComplete="email"
                    style={fieldStyle}
                    placeholder={hi ? "you@example.com" : "you@example.com"}
                  />
                </div>

                <div>
                  <label style={labelStyle}>{hi ? "विषय" : "Subject"}</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    maxLength={200}
                    style={fieldStyle}
                    placeholder={hi ? "वैकल्पिक" : "Optional"}
                  />
                </div>

                <div>
                  <label style={labelStyle}>{hi ? "संदेश" : "Message"} *</label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    rows={6}
                    maxLength={5000}
                    style={{ ...fieldStyle, resize: "vertical", minHeight: 140 }}
                    placeholder={hi ? "आप क्या साझा करना चाहते हैं?" : "What would you like to share?"}
                  />
                </div>

                {error && (
                  <div style={{ color:"#B33A2A", fontSize:13 }}>{error}</div>
                )}

                <button
                  type="submit"
                  disabled={!canSubmit}
                  style={{
                    alignSelf: "flex-start",
                    padding: "12px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: canSubmit ? "#0F2336" : "#A8B4C0",
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: canSubmit ? "pointer" : "not-allowed",
                  }}
                >
                  {loading
                    ? (hi ? "भेजा जा रहा है…" : "Sending…")
                    : (hi ? "संदेश भेजें" : "Send message")}
                </button>

                <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.6, margin:0 }}>
                  {hi
                    ? "आपका संदेश सुरक्षित रूप से दर्ज किया जाता है। हम व्यक्तिगत जानकारी का दुरुपयोग नहीं करते।"
                    : "Your message is stored securely. We do not sell or misuse personal information."}
                </p>
              </form>
            )}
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
