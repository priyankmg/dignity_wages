// pages/disclaimer.js
import { useState } from "react";
import Head from "next/head";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { DISCLAIMER } from "../lib/disclaimer";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
`;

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
            <div style={{
              background: "#F0F4F8", borderRadius: 10, padding: "12px 16px",
              fontSize: 13, color: "#4A6178", lineHeight: 1.6, marginBottom: 28,
            }}>
              {hi
                ? <>पढ़ने के बाद, स्वीकृति देने के लिए <a href="/" style={{ color: "#1A4F7A", fontWeight: 600 }}>होम</a> पर वापस जाएँ और «मैं समझता/समझती हूँ» चुनें।</>
                : <>When you finish reading, return to the <a href="/" style={{ color: "#1A4F7A", fontWeight: 600 }}>home page</a> and select &ldquo;I Understand&rdquo;.</>}
            </div>
            {copy.sections.map((s) => (
              <section key={s.h} style={{ marginBottom: 28 }}>
                <h2 style={{
                  fontFamily: "'DM Serif Display',serif", fontSize: 20, color: "#0F2336",
                  fontWeight: 400, margin: "0 0 10px",
                }}>
                  {s.h}
                </h2>
                <p style={{ fontSize: 15, color: "#1A3A5C", lineHeight: 1.9, margin: 0, whiteSpace: "pre-line" }}>
                  {s.p}
                </p>
              </section>
            ))}
          </div>
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
