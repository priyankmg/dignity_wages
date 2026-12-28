// pages/methodology.js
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

export default function Methodology() {
  const { lang } = useLanguage();

  return (
    <>
      <Head>
        <title>{tl(lang, 'meth_pageTitle')}</title>
        <meta name="description" content={tl(lang, 'meth_heroDesc')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLE }} />

      <SiteNav />

      {/* Hero */}
      <div style={{ background:"#0F2336", color:"#fff", padding:"36px 0 32px" }}>
        <div className="container">
          <div style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", background:"rgba(255,255,255,0.1)", display:"inline-block", padding:"3px 10px", borderRadius:20, color:"#A8C4D8", marginBottom:12 }}>
            {tl(lang, 'meth_heroLabel')}
          </div>
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(26px,5vw,42px)", lineHeight:1.2, marginBottom:12, fontWeight:400 }}>
            {tl(lang, 'meth_heroH1')}
          </h1>
          <p style={{ fontSize:14, color:"#A8C4D8", lineHeight:1.7, maxWidth:560, margin:0 }}>
            {tl(lang, 'meth_heroDesc')}
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ background:"#fff", padding:"48px 0 64px" }}>
        <div className="container">
          <div style={{ maxWidth:800, margin:"0 auto" }}>

            <p style={{ fontSize:15, color:"#4A6178", lineHeight:1.9, marginBottom:36 }}>
              {tl(lang, 'meth_intro')}
            </p>

            {/* Three stages */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:20, marginBottom:48 }}>
              {[
                { num:"01", color:"#1A4F7A", title: tl(lang,'meth_s1t'), body: tl(lang,'meth_s1b') },
                { num:"02", color:"#0E7C69", title: tl(lang,'meth_s2t'), body: tl(lang,'meth_s2b') },
                { num:"03", color:"#7B52AB", title: tl(lang,'meth_s3t'), body: tl(lang,'meth_s3b') },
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
              {tl(lang, 'meth_h2_interpret')}
            </h2>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.8, marginBottom:16 }}>
              {tl(lang, 'meth_interpretP')}
            </p>

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:12, marginBottom:32 }}>
              {[
                { tier: tl(lang,'meth_t1'), label: tl(lang,'meth_t1label'), color:"#0E7C69", bg:"#F0F9F6", body: tl(lang,'meth_t1body') },
                { tier: tl(lang,'meth_t2'), label: tl(lang,'meth_t2label'), color:"#1A4F7A", bg:"#EEF6FF", body: tl(lang,'meth_t2body') },
                { tier: tl(lang,'meth_t3'), label: tl(lang,'meth_t3label'), color:"#8A5600", bg:"#FFF8EC", body: tl(lang,'meth_t3body') },
                { tier: tl(lang,'meth_t4'), label: tl(lang,'meth_t4label'), color:"#B33A2A", bg:"#FEF2F0", body: tl(lang,'meth_t4body') },
              ].map(t => (
                <div key={t.tier} style={{ background:t.bg, borderRadius:10, padding:"14px 14px", borderLeft:`3px solid ${t.color}` }}>
                  <div style={{ fontSize:11, fontWeight:700, color:t.color, letterSpacing:"0.06em", marginBottom:4 }}>{t.tier} — {t.label}</div>
                  <div style={{ fontSize:12, color:"#4A6178", lineHeight:1.6 }}>{t.body}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize:13, color:"#6B7F90", lineHeight:1.7, padding:"14px 18px", background:"#F7F9FB", borderRadius:8, marginBottom:48 }}>
              <>
                <strong style={{ color:"#4A6178" }}>{tl(lang, 'meth_important')}</strong> {tl(lang, 'meth_importantBody')}
              </>
            </div>

            {/* Data sources */}
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, color:"#0F2336", marginBottom:16, fontWeight:400 }}>
              {tl(lang, 'meth_h2_data')}
            </h2>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.8, marginBottom:24 }}>
              {tl(lang, 'meth_dataP')}
            </p>

            {[
              { flag:"🇮🇳", country: tl(lang,'meth_src_india'), sources:[
                { label:"Labour Bureau — Central VDA / minimum wage orders", desc:"Official Labour Bureau releases, including Central Sphere VDA orders used for minimum-wage revisions.", url:"https://labourbureau.gov.in/" },
                { label:"Ministry of Labour & Employment — Wage Cell", desc:"Official Wage Cell documents and notices covering minimum-wage orders.", url:"https://www.labour.gov.in/documents/orders-and-notices/wage-cell-IDNwIjMtQWa" },
                { label:"Annual Survey of Industries (ASI) 2022–23", desc:"Industry-level wage distribution data (P25, P50, P75) from Ministry of Statistics.", url:"https://mospi.gov.in/web/mospi/annual-survey-of-industries" },
                { label:"Code on Wages, 2019", desc:"Statutory framework for minimum wages, overtime, piece-rate floors, and wage definitions.", url:"https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf" },
                { label:"Numbeo Cost of Living — Indian cities (Nov–Dec 2026)", desc:"Relative scaler for city baskets. Each priced city's food, energy, housing, healthcare, transport, social, and leisure lumps are the Delhi dignity basket × that city's Numbeo price ratio. Prices are from November 2026, except Coimbatore, Surat, Noida, Indore, Agra, and Vijayawada (December 2026). State and rural areas are derived from the state capital, and towns without their own prices (such as Tiruppur or Bhadohi) from the nearest priced city, with category-specific distance decay (housing falls fastest). Proxies where Numbeo has no capital page: Ahmedabad for Gandhinagar, Hyderabad for Amaravati, Dehradun for Shimla, Guwahati for other North-East capitals. Housing stays a modest dignified unit (~77% of 1BR outside centre). Crowd-sourced; thin samples are flagged. Not Anker or NSS line items.", url:"https://www.numbeo.com/cost-of-living/country_result.jsp?country=India" },
              ]},
              { flag:"🌐", country: tl(lang,'meth_src_ref'), sources:[
                { label:"Anker & Anker (2017) — Living Wages Around the World", desc:"The Global Living Wage Coalition (GLWC) Anker Methodology. Compared with GLWC published benchmarks for India.", url:"https://www.globallivingwage.org/anker-methodology/" },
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

      <SiteFooter lang={lang} />
    </>
  );
}
