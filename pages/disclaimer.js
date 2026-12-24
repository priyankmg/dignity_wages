// pages/disclaimer.js
import Head from "next/head";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";
import SiteFooter from "../components/SiteFooter";
import { DISCLAIMER } from "../lib/disclaimer";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
`;

function SectionBody({ section, lang }) {
  // Section 10: turn Contact Us reference into an in-page link
  if (section.h.startsWith("10.")) {
    return (
      <p style={{ fontSize: 15, color: "#1A3A5C", lineHeight: 1.9, margin: 0 }}>
        {tl(lang, 'disc_s10_before')}
        <Link href="/contact" style={{ color: "#1A4F7A", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 2 }}>
          {tl(lang, 'disc_s10_link')}
        </Link>
        {tl(lang, 'disc_s10_after')}
        <br /><br />
        {tl(lang, 'disc_s10_p2')}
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
  const { lang } = useLanguage();
  const copy = DISCLAIMER[lang] || DISCLAIMER.en;

  return (
    <>
      <Head>
        <title>{tl(lang, 'disc_pageTitle')}</title>
        <meta
          name="description"
          content={tl(lang, 'disc_heroDesc')}
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLE }} />

      <SiteNav />

      <div style={{ background: "#2A1F14", color: "#fff", padding: "36px 0 32px" }}>
        <div className="container">
          <div style={{
            fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
            background: "rgba(255,255,255,0.12)", display: "inline-block",
            padding: "3px 10px", borderRadius: 20, color: "#D4C4A8", marginBottom: 12,
          }}>
            {tl(lang, 'disc_heroLabel')}
          </div>
          <h1 style={{
            fontFamily: "'DM Serif Display',serif", fontSize: "clamp(26px,5vw,42px)",
            lineHeight: 1.2, marginBottom: 12, fontWeight: 400,
          }}>
            {tl(lang, 'disc_heroH1')}
          </h1>
          <p style={{ fontSize: 14, color: "#D4C4A8", lineHeight: 1.7, maxWidth: 560, margin: 0 }}>
            {tl(lang, 'disc_heroDesc')}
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
                <SectionBody section={s} lang={lang} />
              </section>
            ))}
          </div>
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
