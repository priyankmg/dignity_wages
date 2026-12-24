// pages/about.js
import Head from "next/head";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";
import SiteFooter from "../components/SiteFooter";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
`;

export default function About() {
  const { lang } = useLanguage();

  return (
    <>
      <Head>
        <title>{tl(lang, 'about_pageTitle')}</title>
        <meta name="description" content={tl(lang, 'about_heroDesc')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLE }} />

      <SiteNav />

      <div style={{ background:"#1A3A5C", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(255,255,255,0.12)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8", marginBottom:12 }}>
            {tl(lang, 'about_heroLabel')}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(26px,5vw,42px)", lineHeight:1.2, marginBottom:12, fontWeight:400, maxWidth:640 }}>
            {tl(lang, 'about_heroH1')}
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:560, margin:0 }}>
            {tl(lang, 'about_heroDesc')}
          </p>
        </div>
      </div>

      <div style={{ background:"#fff", padding:"48px 0 72px" }}>
        <div className="container">
          <div style={{ maxWidth:720, margin:"0 auto" }}>
            <p style={{ fontSize:17, color:"#0F2336", lineHeight:1.95, marginBottom:24 }}>
              {tl(lang, 'about_p1')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:24 }}>
              {tl(lang, 'about_p2')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, marginBottom:24 }}>
              {tl(lang, 'about_p3')}
            </p>

            <p style={{ fontSize:15, color:"#1A3A5C", lineHeight:1.95, margin:0 }}>
              {tl(lang, 'about_more')}
              <Link href="/contact" style={{ color:"#1A4F7A", fontWeight:600, textDecoration:"underline", textUnderlineOffset:2 }}>
                {tl(lang, 'about_contact')}
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
