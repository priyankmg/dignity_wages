// pages/disclaimer.js
import { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { DISCLAIMER } from "../lib/disclaimer";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
`;

function SectionBody({ section, hi }) {
  // Section 10: turn Contact Us reference into an in-page link
  if (section.h.startsWith("10.")) {
    return (
      <p style={{ fontSize: 15, color: "#1A3A5C", lineHeight: 1.9, margin: 0 }}>
        {hi ? (
          <>
            इस अस्वीकरण से संबंधित प्रश्नों के लिए कृपया{" "}
            <Link href="/contact" style={{ color: "#1A4F7A", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 2 }}>
              संपर्क करें
            </Link>{" "}
            पृष्ठ का उपयोग करें (साइट मेनू से उपलब्ध)।
          </>
        ) : (
          <>
            For questions regarding this disclaimer, please use the{" "}
            <Link href="/contact" style={{ color: "#1A4F7A", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 2 }}>
              Contact Us
            </Link>{" "}
            page (available from the site menu).
          </>
        )}
        <br /><br />
        {hi
          ? "गरिमा सूचकांक वेतन पर्याप्तता पर बातचीत को प्रोत्साहित करने के लिए बनाया गया एक स्वतंत्र अनुसंधान और वकालत उपकरण है। यह कोई प्रमाणित आर्थिक उपकरण नहीं है, और इसके आउटपुट को जांच की शुरुआत माना जाना चाहिए — अंतिम शब्द नहीं।"
          : "The Dignity Index is an independent research and advocacy tool built to spark conversation about wage adequacy. It is not a certified economic instrument, and its outputs should be treated as a starting point for inquiry — not a final word."}
      </p>
    );
  }

  return (
    <p style={{ fontSize: 15, color: "#1A3A5C", lineHeight: 1.9, margin: 0, whiteSpace: "pre-line" }}>
      {section.p}
    </p>
  );
}

export default function DisclaimerPage() {
  const [lang, setLang] = useState("en");
  const hi = lang === "hi";
  const copy = DISCLAIMER[hi ? "hi" : "en"];

  return (
    <>
      <Head>
        <title>{hi ? "कानूनी अस्वीकरण — गरिमा सूचकांक" : "Legal Disclaimer — Dignity Index"}</title>
        <meta
          name="description"
          content={hi
            ? "गरिमा सूचकांक के उपयोग संबंधी कानूनी अस्वीकरण और शर्तें।"
            : "Legal disclaimer and terms of use for the Dignity Index."}
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style>{GLOBAL_STYLE}</style>

      <SiteNav lang={lang} setLang={setLang} />

      <div style={{ background: "#2A1F14", color: "#fff", padding: "36px 0 32px" }}>
        <div className="container">
          <div style={{
            fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
            background: "rgba(255,255,255,0.12)", display: "inline-block",
            padding: "3px 10px", borderRadius: 20, color: "#D4C4A8", marginBottom: 12,
          }}>
            {copy.pageEyebrow}
          </div>
          <h1 style={{
            fontFamily: "'DM Serif Display',serif", fontSize: "clamp(26px,5vw,42px)",
            lineHeight: 1.2, marginBottom: 12, fontWeight: 400,
          }}>
            {copy.pageTitle}
          </h1>
          <p style={{ fontSize: 14, color: "#D4C4A8", lineHeight: 1.7, maxWidth: 560, margin: 0 }}>
            {copy.pageSubtitle}
          </p>
        </div>
      </div>

      <div style={{ background: "#fff", padding: "40px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth: 720, margin: "0 auto" }}>
            {copy.sections.map((s) => (
              <section key={s.h} style={{ marginBottom: 28 }}>
                <h2 style={{
                  fontFamily: "'DM Serif Display',serif", fontSize: 20, color: "#0F2336",
                  fontWeight: 400, margin: "0 0 10px",
                }}>
                  {s.h}
                </h2>
                <SectionBody section={s} hi={hi} />
              </section>
            ))}
          </div>
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
