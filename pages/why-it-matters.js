// pages/why-it-matters.js
import Head from "next/head";
import SiteNav from "../components/SiteNav";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";
import SiteFooter from "../components/SiteFooter";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
  .nav-link:hover { color: #0F2336 !important; background: #F0F4F8; }
  @media (max-width: 640px) { .nav-links { display: none !important; } }
`;

export default function WhyItMatters() {
  const { lang } = useLanguage();

  return (
    <>
      <Head>
        <title>{tl(lang, 'wim_pageTitle')}</title>
        <meta name="description" content={tl(lang, 'wim_heroDesc')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLE }} />

      <SiteNav />

      {/* Hero */}
      <div style={{ background:"#0A3D2E", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(91,184,160,0.2)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#5BB8A0", marginBottom:12 }}>
            {tl(lang, 'wim_heroLabel')}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,5vw,40px)", lineHeight:1.2, marginBottom:12, fontWeight:400, maxWidth:640 }}>
            {tl(lang, 'wim_heroH1')}
          </h1>
          <p style={{ fontSize:14, color:"rgba(255,255,255,0.7)", lineHeight:1.7, maxWidth:520, margin:0 }}>
            {tl(lang, 'wim_heroDesc')}
          </p>
        </div>
      </div>

      {/* Article */}
      <div style={{ background:"#fff", padding:"48px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>

            <p style={{ fontSize:17, color:"#0F2336", lineHeight:1.95, marginBottom:28, fontWeight:400 }}>
              {tl(lang, 'wim_p1')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:24 }}>
              {tl(lang, 'wim_p2')}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {tl(lang, 'wim_h2_1')}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p3')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p4')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p5')}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {tl(lang, 'wim_h2_2')}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p6')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p7')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p8')}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {tl(lang, 'wim_h2_3')}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p9')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p10')}
            </p>

            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#0F2336", margin:"40px 0 16px", fontWeight:400 }}>
              {tl(lang, 'wim_h2_4')}
            </h2>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p11')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:20 }}>
              {tl(lang, 'wim_p12')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:36 }}>
              {tl(lang, 'wim_p13')}
            </p>

            <div style={{ borderLeft:"3px solid #5BB8A0", paddingLeft:20, marginBottom:0 }}>
              <p style={{ fontSize:16, fontStyle:"italic", color:"#0F2336", lineHeight:1.9, margin:0 }}>
                {tl(lang, 'wim_quote')}
              </p>
              <p style={{ fontSize:12, color:"#6B7F90", marginTop:8, margin:"8px 0 0" }}>
                {tl(lang, 'wim_quoteAttr')}
              </p>
            </div>

          </div>
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
