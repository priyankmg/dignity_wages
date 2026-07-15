// components/SiteNav.js
// Shared navigation bar + burger drawer used across all pages.
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

export function BurgerDrawer({ open, onClose, lang, setLang }) {
  const router = useRouter();

  const go = (href) => {
    onClose();
    setTimeout(() => router.push(href), 200);
  };

  const items = [
    { icon: "🏠", en: "Home",             hi: "होम",                            href: "/" },
    { icon: "📖", en: "Our Methodology",  hi: "हमारी पद्धति",                    href: "/methodology" },
    { icon: "💡", en: "Why It Matters",   hi: "यह क्यों मायने रखता है",          href: "/why-it-matters" },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", zIndex:200,
          opacity:open?1:0, pointerEvents:open?"auto":"none", transition:"opacity 0.25s ease" }}
      />

      {/* Drawer */}
      <div style={{ position:"fixed", top:0, left:0, height:"100%", width:270, background:"#fff",
        zIndex:201, transform:open?"translateX(0)":"translateX(-100%)", transition:"transform 0.25s ease",
        display:"flex", flexDirection:"column", boxShadow:"4px 0 20px rgba(0,0,0,0.15)" }}>

        {/* Header */}
        <div style={{ background:"#0F2336", padding:"18px 20px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:28, height:28, background:"rgba(255,255,255,0.15)", borderRadius:6,
              display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:11, fontWeight:700 }}>DW</div>
            <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:15, color:"#fff" }}>Dignity Index</span>
          </div>
          <button onClick={onClose}
            style={{ background:"none", border:"none", color:"#A8C4D8", fontSize:20, cursor:"pointer", padding:"0 4px", lineHeight:1 }}
            aria-label="Close menu">✕</button>
        </div>

        {/* Nav items */}
        <nav style={{ flex:1, padding:"12px 0" }}>
          {items.map((item) => {
            const active = router.pathname === item.href;
            return (
              <button key={item.href} onClick={() => go(item.href)}
                style={{ width:"100%", display:"flex", alignItems:"center", gap:14, padding:"14px 22px",
                  background: active ? "#F0F4F8" : "none", border:"none", borderBottom:"1px solid rgba(15,35,54,0.06)",
                  textAlign:"left", cursor:"pointer", fontFamily:"inherit", transition:"background 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.background="#F7F9FB"}
                onMouseLeave={e => e.currentTarget.style.background=active?"#F0F4F8":"none"}>
                <span style={{ fontSize:18, width:24, textAlign:"center", flexShrink:0 }}>{item.icon}</span>
                <div>
                  <div style={{ fontSize:14, color: active ? "#0F2336" : "#4A6178", fontWeight: active ? 600 : 500 }}>
                    {lang === "hi" ? item.hi : item.en}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Language toggle */}
        <div style={{ padding:"16px 22px", borderTop:"1px solid rgba(15,35,54,0.08)" }}>
          <div style={{ fontSize:11, color:"#6B7F90", marginBottom:8, textTransform:"uppercase", letterSpacing:"0.06em" }}>Language</div>
          <div style={{ display:"flex", gap:8 }}>
            {["en","hi"].map(l => (
              <button key={l} onClick={() => setLang(l)}
                style={{ flex:1, padding:"8px 0", borderRadius:8, border:"1px solid",
                  borderColor:lang===l?"#0F2336":"rgba(15,35,54,0.2)",
                  background:lang===l?"#0F2336":"transparent",
                  color:lang===l?"#fff":"#4A6178", fontSize:13, fontWeight:lang===l?600:400,
                  cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s" }}>
                {l==="en"?"EN":"हिं"}
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:"12px 22px", borderTop:"1px solid rgba(15,35,54,0.08)", background:"#F7F9FB" }}>
          <div style={{ fontSize:10, color:"#9BA8B5", lineHeight:1.6 }}>
            Dignity Index · 🇮🇳 India<br/>Patent Pending · Built by Priyank Mohan
          </div>
        </div>
      </div>
    </>
  );
}

export default function SiteNav({ lang, setLang }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <>
      <BurgerDrawer open={menuOpen} onClose={() => setMenuOpen(false)} lang={lang} setLang={setLang} />

      <nav style={{ borderBottom:"1px solid rgba(15,35,54,0.1)", background:"#fff", position:"sticky", top:0, zIndex:100 }}>
        <div className="container" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", height:52, gap:8 }}>

          {/* Left: hamburger + logo */}
          <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
            <button onClick={() => setMenuOpen(true)} aria-label="Open menu"
              style={{ width:36, height:36, border:"none", background:"none", cursor:"pointer",
                display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
                gap:5, padding:0, borderRadius:6 }}
              onMouseEnter={e => e.currentTarget.style.background="#F0F4F8"}
              onMouseLeave={e => e.currentTarget.style.background="none"}>
              <span style={{ display:"block", width:20, height:2, background:"#0F2336", borderRadius:2 }} />
              <span style={{ display:"block", width:20, height:2, background:"#0F2336", borderRadius:2 }} />
              <span style={{ display:"block", width:20, height:2, background:"#0F2336", borderRadius:2 }} />
            </button>
            <Link href="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
              <div style={{ width:28, height:28, background:"#0F2336", borderRadius:7,
                display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:11, fontWeight:700 }}>DW</div>
              <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:16, color:"#0F2336", whiteSpace:"nowrap" }}>Dignity Index</span>
              <span style={{ fontSize:10, padding:"2px 6px", background:"#EEF3F8", color:"#4A6178", borderRadius:8, fontWeight:500 }}>v2</span>
            </Link>
          </div>

          {/* Right: desktop nav links + language */}
          <div style={{ display:"flex", alignItems:"center", gap:2 }} className="nav-links">
            <Link href="/methodology"
              style={{ fontSize:12, color:"#4A6178", textDecoration:"none", padding:"4px 10px", whiteSpace:"nowrap", fontFamily:"inherit", borderRadius:6 }}
              className="nav-link">
              {lang==="hi"?"पद्धति":"Methodology"}
            </Link>
            <Link href="/why-it-matters"
              style={{ fontSize:12, color:"#4A6178", textDecoration:"none", padding:"4px 10px", whiteSpace:"nowrap", fontFamily:"inherit", borderRadius:6 }}
              className="nav-link">
              {lang==="hi"?"यह क्यों मायने रखता है":"Why It Matters"}
            </Link>
            <span style={{ color:"rgba(15,35,54,0.2)", padding:"0 4px" }}>|</span>
            {["en","hi"].map(l => (
              <button key={l} onClick={() => setLang(l)}
                style={{ background:"none", border:"none", cursor:"pointer", fontSize:12,
                  color:lang===l?"#0F2336":"#6B7F90", fontWeight:lang===l?700:400,
                  padding:"4px 6px", fontFamily:"inherit",
                  borderBottom:lang===l?"2px solid #0F2336":"2px solid transparent" }}>
                {l==="en"?"EN":"हिं"}
              </button>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}
