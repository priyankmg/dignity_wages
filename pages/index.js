// pages/index.js — Landing homepage, fully i18n for all 8 languages
import Head from "next/head";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import { useLanguage } from "../components/LanguageProvider";
import SiteFooter from "../components/SiteFooter";
import { tl } from "../lib/i18n";

const GLOBAL_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
  .nav-link:hover { color: #0F2336 !important; background: #F0F4F8; }
  @media (max-width: 640px) { .nav-links { display: none !important; } }
  .vm-grid { display: flex; flex-direction: column; gap: 20px; }
  .vm-card {
    background: #fff; border-radius: 16px; padding: 28px 28px;
    display: flex; align-items: center; gap: 28px;
  }
  .vm-card img { width: 220px; height: 220px; object-fit: contain; flex-shrink: 0; }
  @media (max-width: 640px) {
    .vm-card { flex-direction: column; text-align: center; padding: 24px 20px; gap: 16px; }
    .vm-card img { width: 200px; height: 200px; }
  }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
`;

function SectionLabel({ children, color = "#5BB8A0", bg = "rgba(91,184,160,0.15)" }) {
  return (
    <div style={{
      display: "inline-block", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
      background: bg, padding: "3px 12px", borderRadius: 20, color, marginBottom: 14, fontWeight: 600
    }}>
      {children}
    </div>
  );
}

function StatBadge({ number, label, color = "#0E7C69" }) {
  return (
    <div style={{
      background: "#fff", border: `1px solid rgba(15,35,54,0.1)`, borderRadius: 14,
      padding: "20px 22px", borderTop: `3px solid ${color}`, textAlign: "center"
    }}>
      <div style={{ fontSize: 32, fontWeight: 700, color, fontFamily: "'DM Serif Display',serif", lineHeight: 1.1, marginBottom: 6 }}>
        {number}
      </div>
      <div style={{ fontSize: 12, color: "#6B7F90", lineHeight: 1.5 }}>{label}</div>
    </div>
  );
}

const ANKER_2026 = [
  { placeKey: "home_anker_delhi", family: "4", wage: "₹23,939" },
  { placeKey: "home_anker_tiruppur", family: "4", wage: "₹20,770" },
  { placeKey: "home_anker_ap", family: "4", wage: "₹19,043" },
  { placeKey: "home_anker_ratlam", family: "4.5", wage: "₹16,070" },
  { placeKey: "home_anker_nilgiris", family: "4", wage: "₹15,747" },
  { placeKey: "home_anker_assam", family: "4", wage: "₹15,631" },
  { placeKey: "home_anker_bhadohi", family: "5", wage: "₹15,317" },
  { placeKey: "home_anker_chhindwara", family: "4.5", wage: "₹15,120" },
];

function UserCard({ icon, title, desc, quote, quoteAttr }) {
  return (
    <div style={{
      background: "#fff", border: "1px solid rgba(15,35,54,0.1)", borderRadius: 14,
      padding: "20px 24px", display: "flex", gap: 18, alignItems: "flex-start"
    }}>
      <span style={{ fontSize: 52, lineHeight: 1, flexShrink: 0, marginTop: 4 }} aria-hidden="true">
        {icon}
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#0F2336", marginBottom: 6 }}>{title}</div>
        <div style={{ fontSize: 13, color: "#6B7F90", lineHeight: 1.65 }}>{desc}</div>
        {quote && (
          <blockquote style={{
            margin: "12px 0 0", padding: "10px 14px",
            borderLeft: "3px solid #5BB8A0", background: "#F7FBF9",
            borderRadius: "0 10px 10px 0",
          }}>
            <p style={{
              fontSize: 13, fontStyle: "italic", color: "#0F2336",
              lineHeight: 1.7, margin: 0,
            }}>
              “{quote}”
            </p>
            {quoteAttr && (
              <footer style={{ fontSize: 11, color: "#6B7F90", marginTop: 6, fontStyle: "normal" }}>
                {quoteAttr}
              </footer>
            )}
          </blockquote>
        )}
      </div>
    </div>
  );
}

function MethodCard({ num, color, title, body }) {
  return (
    <div style={{ background: "#F7F9FB", borderRadius: 14, padding: "24px 20px", borderTop: `3px solid ${color}` }}>
      <div style={{ fontSize: 36, fontWeight: 700, color: `${color}22`, fontFamily: "'DM Serif Display',serif", marginBottom: 10, lineHeight: 1 }}>{num}</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: "#0F2336", marginBottom: 10 }}>{title}</div>
      <div style={{ fontSize: 13, color: "#4A6178", lineHeight: 1.8 }}>{body}</div>
    </div>
  );
}

export default function HomePage() {
  const { lang } = useLanguage();

  return (
    <>
      <Head>
        <title>Dignity Wage Index</title>
        <meta name="description" content="Dignity Wage Index: Discover what a dignified life actually costs across every industry and state in India." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLE }} />

      <SiteNav />

      {/* ── HERO ─────────────────────────────────────────────────────────────── */}
      <div className="hero-dark">
        <div className="hero-glow-a" aria-hidden="true" />
        <div className="hero-glow-b" aria-hidden="true" />
        <div className="container hero-dark-copy">
          <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(28px,5vw,50px)", lineHeight:1.15, fontWeight:400, marginBottom:20, marginTop:0, maxWidth:720 }}>
            {tl(lang,'home_heroH1')}
          </h1>

          <p style={{ fontSize:17, color:"rgba(255,255,255,0.78)", lineHeight:1.8, maxWidth:580, marginBottom:36 }}>
            {tl(lang,'home_heroDesc')}
          </p>

          <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
            <Link href="/wage-calculator" style={{ textDecoration:"none" }}>
              <button style={{ padding:"14px 28px", borderRadius:10, background:"#5BB8A0", border:"none", color:"#fff", fontSize:15, fontWeight:600, cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 20px rgba(91,184,160,0.35)", transition:"all 0.2s" }}>
                {tl(lang,'home_heroCTA')}
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── VISION & MISSION ────────────────────────────────────────────────── */}
      <div style={{ background:"#E8F2EE", padding:"64px 0" }}>
        <div className="container">
          <div className="vm-grid">
            <div className="vm-card" style={{ border:"1px solid rgba(14,124,105,0.12)", borderTop:"3px solid #0E7C69" }}>
              <img src="/vision.jpg" alt="Workers, a nurse, and a farmer on a path toward a dignified life" />
              <div>
                <SectionLabel color="#0E7C69" bg="rgba(14,124,105,0.1)">{tl(lang,'home_visionLabel')}</SectionLabel>
                <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(20px,3.5vw,28px)", color:"#0F2336", marginBottom:12, fontWeight:400, lineHeight:1.3 }}>
                  {tl(lang,'home_visionH2')}
                </h2>
                <p style={{ fontSize:15, color:"#4A6178", lineHeight:1.85, margin:0 }}>
                  {tl(lang,'home_visionP')}
                </p>
              </div>
            </div>
            <div className="vm-card" style={{ border:"1px solid rgba(26,79,122,0.12)", borderTop:"3px solid #1A4F7A" }}>
              <img src="/mission.jpg" alt="People using maps, charts, and wage data around a globe" />
              <div>
                <SectionLabel color="#1A4F7A" bg="rgba(26,79,122,0.1)">{tl(lang,'home_missionLabel')}</SectionLabel>
                <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(20px,3.5vw,28px)", color:"#0F2336", marginBottom:12, fontWeight:400, lineHeight:1.3 }}>
                  {tl(lang,'home_missionH2')}
                </h2>
                <p style={{ fontSize:15, color:"#4A6178", lineHeight:1.85, margin:0 }}>
                  {tl(lang,'home_missionP')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── WHAT IS A DIGNITY WAGE ───────────────────────────────────────────── */}
      <div style={{ background:"#fff", padding:"64px 0" }}>
        <div className="container">
          <div style={{ maxWidth:800, margin:"0 auto", textAlign:"center" }}>
            <SectionLabel color="#1A4F7A" bg="rgba(26,79,122,0.1)">{tl(lang,'home_wdwLabel')}</SectionLabel>
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,4vw,36px)", color:"#0F2336", marginBottom:20, fontWeight:400, lineHeight:1.3 }}>
              {tl(lang,'home_wdwH2')}
            </h2>
            <p style={{ fontSize:16, color:"#4A6178", lineHeight:1.9, marginBottom:24 }}>
              {tl(lang,'home_wdwP1')}
            </p>
            <p style={{ fontSize:15, color:"#6B7F90", lineHeight:1.85 }}>
              {tl(lang,'home_wdwP2')}
            </p>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:16, marginTop:48 }}>
            <StatBadge number="73%" label={tl(lang,'home_stat1')} color="#B33A2A" />
            <StatBadge number="₹14.9K" label={tl(lang,'home_stat2')} color="#C47E17" />
            <StatBadge number="10s" label={tl(lang,'home_stat3')} color="#0E7C69" />
            <StatBadge number="4" label={tl(lang,'home_stat4')} color="#1A4F7A" />
          </div>
          <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.7, margin:"16px 0 0", textAlign:"center" }}>
            {tl(lang,'home_statSource')}{" "}
            <a href="https://mospi.gov.in/uploads/publications%5Freports/publications%5Freports1780040415321%5F0624fb13-fb47-40bc-b470-7c7e9635c3ef%5FPLFS%5F2025%5FF%5FREV%5F29052026.pdf" target="_blank" rel="noopener noreferrer" style={{ color:"#1A4F7A" }}>
              {tl(lang,'home_statSourceLink')}
            </a>
          </p>
        </div>
      </div>

      {/* ── WHY IT MATTERS ──────────────────────────────────────────────────── */}
      <div style={{ background:"#F7F9FB", padding:"64px 0" }}>
        <div className="container">
          <SectionLabel color="#0A3D2E" bg="rgba(10,61,46,0.1)">{tl(lang,'home_wimLabel')}</SectionLabel>
          <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,4vw,34px)", color:"#0F2336", marginBottom:14, fontWeight:400, maxWidth:620 }}>
            {tl(lang,'home_wimH2')}
          </h2>
          <p style={{ fontSize:15, color:"#4A6178", lineHeight:1.85, maxWidth:680, marginBottom:44 }}>
            {tl(lang,'home_wimP')}
          </p>

          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {[
              { icon:"⚖️", color:"#1A4F7A", bg:"#EEF6FF", titleKey:"home_wim_c1t", bodyKey:"home_wim_c1b" },
              { icon:"📊", color:"#0E7C69", bg:"#F0F9F6", titleKey:"home_wim_c2t", bodyKey:"home_wim_c2b" },
              { icon:"🗣️", color:"#C47E17", bg:"#FFF8EC", titleKey:"home_wim_c4t", bodyKey:"home_wim_c4b" },
              { icon:"🏭", color:"#7B52AB", bg:"#F3EEFF", titleKey:"home_wim_c3t", bodyKey:"home_wim_c3b" },
            ].map((card, i) => (
              <div key={i} style={{
                background:card.bg, borderRadius:14, padding:"20px 24px",
                border:`1px solid ${card.color}22`,
                display:"flex", alignItems:"flex-start", gap:18
              }}>
                <div style={{
                  width:44, height:44, borderRadius:12, background:"#fff",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:22, flexShrink:0
                }}>{card.icon}</div>
                <div>
                  <div style={{ fontSize:15, fontWeight:600, color:"#0F2336", marginBottom:6 }}>
                    {tl(lang, card.titleKey)}
                  </div>
                  <div style={{ fontSize:14, color:"#4A6178", lineHeight:1.7 }}>
                    {tl(lang, card.bodyKey)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Roosevelt quote + explanation */}
          <div style={{ marginTop:36, borderLeft:"3px solid #5BB8A0", paddingLeft:20, marginBottom:32, maxWidth:680 }}>
            <p style={{ fontSize:17, fontStyle:"italic", color:"#0F2336", lineHeight:1.85, margin:"0 0 10px", fontFamily:"'DM Serif Display',serif" }}>
              {tl(lang,'home_rooseveltQ')}
            </p>
            <p style={{ fontSize:11, color:"#6B7F90", margin:"0 0 12px" }}>
              {tl(lang,'home_rooseveltAttr')}
            </p>
            <p style={{ fontSize:14, color:"#4A6178", lineHeight:1.75, margin:0 }}>
              {tl(lang,'home_rooseveltExpl')}
            </p>
          </div>

          <div style={{ textAlign:"center" }}>
            <Link href="/why-it-matters" style={{ textDecoration:"none" }}>
              <button style={{ padding:"12px 28px", borderRadius:10, background:"#0A3D2E", border:"none", color:"#fff", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>
                {tl(lang,'home_wimReadMore')}
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── WHAT DOES DIGNITY INDEX DO ──────────────────────────────────────── */}
      <div style={{ background: "#E8F0F6", padding: "64px 0" }}>
        <div className="container">
          <SectionLabel color="#1A4F7A" bg="rgba(26,79,122,0.1)">{tl(lang, 'home_doesLabel')}</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(22px,4vw,34px)", color: "#0F2336", marginBottom: 14, fontWeight: 400, maxWidth: 640 }}>
            {tl(lang, 'home_doesH2')}
          </h2>
          <p style={{ fontSize: 15, color: "#4A6178", lineHeight: 1.85, maxWidth: 680, marginBottom: 40 }}>
            {tl(lang, 'home_doesP')}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 20 }}>
            {[
              { num: "01", color: "#1A4F7A", title: "home_does_u1t", lead: "home_does_u1lead", items: ["home_does_u1a", "home_does_u1b", "home_does_u1c"] },
              { num: "02", color: "#0E7C69", title: "home_does_u2t", lead: "home_does_u2lead", items: ["home_does_u2a", "home_does_u2b", "home_does_u2c"] },
            ].map((uc) => (
              <div key={uc.num} style={{
                background: "#F7F9FB", borderRadius: 16, padding: "28px 24px",
                borderTop: `3px solid ${uc.color}`,
              }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: `${uc.color}22`, fontFamily: "'DM Serif Display',serif", lineHeight: 1, marginBottom: 10 }}>
                  {uc.num}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#0F2336", marginBottom: 8 }}>
                  {tl(lang, uc.title)}
                </div>
                <p style={{ fontSize: 14, color: "#4A6178", lineHeight: 1.75, margin: "0 0 16px" }}>
                  {tl(lang, uc.lead)}
                </p>
                <ul style={{ margin: 0, padding: "0 0 0 18px", display: "flex", flexDirection: "column", gap: 8 }}>
                  {uc.items.map((k) => (
                    <li key={k} style={{ fontSize: 13, color: "#4A6178", lineHeight: 1.7 }}>
                      {tl(lang, k)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── WHO ARE THE USERS ───────────────────────────────────────────────── */}
      <div style={{ background:"#fff", padding:"64px 0" }}>
        <div className="container">
          <SectionLabel color="#7B52AB" bg="rgba(123,82,171,0.1)">{tl(lang,'home_whoLabel')}</SectionLabel>
          <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,4vw,34px)", color:"#0F2336", marginBottom:14, fontWeight:400 }}>
            {tl(lang,'home_whoH2')}
          </h2>
          <p style={{ fontSize:15, color:"#6B7F90", lineHeight:1.8, maxWidth:600, marginBottom:12 }}>
            {tl(lang,'home_whoP')}
          </p>
          <p style={{ fontSize:12, color:"#9BA8B5", marginBottom:40 }}>
            {tl(lang,'home_who_quoteNote')}
          </p>

          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <UserCard icon="👷" title={tl(lang,'home_who_u1t')} desc={tl(lang,'home_who_u1d')} quote={tl(lang,'home_who_u1q')} quoteAttr={tl(lang,'home_who_u1qa')} />
            <UserCard icon="🏢" title={tl(lang,'home_who_u2t')} desc={tl(lang,'home_who_u2d')} quote={tl(lang,'home_who_u2q')} quoteAttr={tl(lang,'home_who_u2qa')} />
            <UserCard icon="🏛️" title={tl(lang,'home_who_u3t')} desc={tl(lang,'home_who_u3d')} quote={tl(lang,'home_who_u3q')} quoteAttr={tl(lang,'home_who_u3qa')} />
            <UserCard icon="📰" title={tl(lang,'home_who_u4t')} desc={tl(lang,'home_who_u4d')} quote={tl(lang,'home_who_u4q')} quoteAttr={tl(lang,'home_who_u4qa')} />
          </div>
        </div>
      </div>

      {/* ── OUR METHODOLOGY ─────────────────────────────────────────────────── */}
      <div style={{ background:"#F7F9FB", padding:"64px 0" }}>
        <div className="container">
          <SectionLabel color="#0E7C69" bg="rgba(14,124,105,0.1)">{tl(lang,'home_methLabel')}</SectionLabel>
          <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(22px,4vw,34px)", color:"#0F2336", marginBottom:14, fontWeight:400 }}>
            {tl(lang,'home_methH2')}
          </h2>

          <p style={{ fontSize:15, color:"#4A6178", lineHeight:1.9, maxWidth:720, marginBottom:40 }}>
            {tl(lang,'home_methP1')} <strong style={{ color:"#0F2336" }}>{tl(lang,'home_methBold1')}</strong> {tl(lang,'home_methP2')} <strong style={{ color:"#0F2336" }}>{tl(lang,'home_methBold2')}</strong>{tl(lang,'home_methP3')}
          </p>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:20, marginBottom:36 }}>
            <MethodCard num="01" color="#1A4F7A" title={tl(lang,'home_meth_c1t')} body={tl(lang,'home_meth_c1b')} />
            <MethodCard num="02" color="#0E7C69" title={tl(lang,'home_meth_c2t')} body={tl(lang,'home_meth_c2b')} />
            <MethodCard num="03" color="#7B52AB" title={tl(lang,'home_meth_c3t')} body={tl(lang,'home_meth_c3b')} />
          </div>

          <div style={{ background:"#fff", border:"1px solid rgba(15,35,54,0.1)", borderRadius:14, padding:"22px 22px 18px", marginBottom:36 }}>
            <div style={{ fontSize:15, fontWeight:600, color:"#0F2336", marginBottom:8 }}>{tl(lang,'home_ankerH')}</div>
            <p style={{ fontSize:13, color:"#4A6178", lineHeight:1.75, margin:"0 0 16px" }}>{tl(lang,'home_ankerP')}</p>
            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign:"left", padding:"8px 10px", borderBottom:"1px solid rgba(15,35,54,0.12)", color:"#6B7F90", fontWeight:600 }}>{tl(lang,'home_ankerColPlace')}</th>
                    <th style={{ textAlign:"right", padding:"8px 10px", borderBottom:"1px solid rgba(15,35,54,0.12)", color:"#6B7F90", fontWeight:600 }}>{tl(lang,'home_ankerColFamily')}</th>
                    <th style={{ textAlign:"right", padding:"8px 10px", borderBottom:"1px solid rgba(15,35,54,0.12)", color:"#6B7F90", fontWeight:600 }}>{tl(lang,'home_ankerColWage')}</th>
                  </tr>
                </thead>
                <tbody>
                  {ANKER_2026.map((row) => (
                    <tr key={row.placeKey}>
                      <td style={{ padding:"8px 10px", borderBottom:"1px solid rgba(15,35,54,0.06)", color:"#0F2336" }}>{tl(lang, row.placeKey)}</td>
                      <td style={{ padding:"8px 10px", borderBottom:"1px solid rgba(15,35,54,0.06)", color:"#4A6178", textAlign:"right" }}>{row.family}</td>
                      <td style={{ padding:"8px 10px", borderBottom:"1px solid rgba(15,35,54,0.06)", color:"#0F2336", textAlign:"right", fontWeight:600 }}>{row.wage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize:12, color:"#6B7F90", lineHeight:1.7, margin:"14px 0 0" }}>
              {tl(lang,'home_ankerNote')}{" "}
              <a href="https://www.ankerresearchinstitute.org/india-home" target="_blank" rel="noopener noreferrer" style={{ color:"#1A4F7A" }}>
                {tl(lang,'home_ankerLink')}
              </a>
            </p>
          </div>

          <div style={{ textAlign:"center" }}>
            <Link href="/methodology" style={{ textDecoration:"none" }}>
              <button style={{ padding:"12px 28px", borderRadius:10, background:"transparent", border:"1.5px solid #0E7C69", color:"#0E7C69", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>
                {tl(lang,'home_methReadMore')}
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── CTA ─────────────────────────────────────────────────────────────── */}
      <div style={{ background:"linear-gradient(135deg, #0A3D2E 0%, #0F2F4A 100%)", color:"#fff", padding:"72px 0", textAlign:"center" }}>
        <div className="container">
          <div style={{ maxWidth:600, margin:"0 auto" }}>
            <SectionLabel color="#5BB8A0" bg="rgba(91,184,160,0.15)">{tl(lang,'home_ctaLabel')}</SectionLabel>
            <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(24px,5vw,42px)", fontWeight:400, lineHeight:1.2, marginBottom:20 }}>
              {tl(lang,'home_ctaH2')}
            </h2>
            <p style={{ fontSize:16, color:"rgba(255,255,255,0.7)", lineHeight:1.8, marginBottom:36 }}>
              {tl(lang,'home_ctaP')}
            </p>
            <Link href="/wage-calculator" style={{ textDecoration:"none" }}>
              <button style={{ padding:"16px 36px", borderRadius:12, background:"#5BB8A0", border:"none", color:"#fff", fontSize:16, fontWeight:600, cursor:"pointer", fontFamily:"inherit", display:"inline-flex", alignItems:"center", gap:10, boxShadow:"0 6px 24px rgba(91,184,160,0.4)", transition:"all 0.2s" }}>
                {tl(lang,'home_ctaCTA')}
              </button>
            </Link>
          </div>
        </div>
      </div>

      <SiteFooter lang={lang} />
    </>
  );
}
