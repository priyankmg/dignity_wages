// components/SiteNav.js
// Shared navigation bar + burger drawer used across all pages.
// Supports 8 languages via a compact dropdown (auto-detects browser language on first visit).

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useLanguage } from "./LanguageProvider";
import { LANGS, tl } from "../lib/i18n";

/** Compact language <select> used in both the top bar and the burger drawer. */
function LangSelect({ lang, setLang, variant = "topbar" }) {
  const isDrawer = variant === "drawer";

  const selectStyle = {
    appearance: "none",
    WebkitAppearance: "none",
    MozAppearance: "none",
    background: isDrawer ? "#F7F9FB" : "transparent",
    border: isDrawer ? "1px solid rgba(15,35,54,0.2)" : "1px solid rgba(15,35,54,0.18)",
    borderRadius: 8,
    padding: isDrawer ? "8px 32px 8px 12px" : "5px 28px 5px 10px",
    fontSize: isDrawer ? 14 : 12,
    color: "#0F2336",
    fontFamily: "inherit",
    fontWeight: 500,
    cursor: "pointer",
    outline: "none",
    minWidth: isDrawer ? 160 : 100,
    // chevron via background SVG
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%234A6178' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: isDrawer ? "right 10px center" : "right 8px center",
    backgroundSize: "10px",
  };

  return (
    <select
      value={lang}
      onChange={(e) => setLang(e.target.value)}
      style={selectStyle}
      aria-label={tl(lang, "nav_langLabel")}
    >
      {LANGS.map((l) => (
        <option key={l.code} value={l.code}>
          {l.native}
        </option>
      ))}
    </select>
  );
}

export function BurgerDrawer({ open, onClose, lang, setLang }) {
  const router = useRouter();

  const go = (href) => {
    onClose();
    setTimeout(() => router.push(href), 200);
  };

  const items = [
    { icon: "🏠", key: "nav_home",        href: "/" },
    { icon: "🧮", key: "nav_wageCalc",    href: "/wage-calculator" },
    { icon: "💡", key: "nav_whyMatters",  href: "/why-it-matters" },
    { icon: "📖", key: "nav_methodology", href: "/methodology" },
    { icon: "👤", key: "nav_about",       href: "/about" },
    { icon: "✉️", key: "nav_contact",     href: "/contact" },
    { icon: "⚖️", key: "nav_disclaimer",  href: "/disclaimer" },
  ];

  return (
    <>
      <div
        onClick={onClose}
        style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", zIndex:200,
          opacity:open?1:0, pointerEvents:open?"auto":"none", transition:"opacity 0.25s ease" }}
      />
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
        <nav style={{ flex:1, padding:"12px 0", overflowY:"auto" }}>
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
                <div style={{ fontSize:14, color: active ? "#0F2336" : "#4A6178", fontWeight: active ? 600 : 500 }}>
                  {tl(lang, item.key)}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Language selector */}
        <div style={{ padding:"16px 22px", borderTop:"1px solid rgba(15,35,54,0.08)" }}>
          <div style={{ fontSize:11, color:"#6B7F90", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.06em" }}>
            {tl(lang, "nav_langLabel")}
          </div>
          <LangSelect lang={lang} setLang={setLang} variant="drawer" />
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

export default function SiteNav() {
  const { lang, setLang } = useLanguage();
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

          {/* Right: language dropdown */}
          <LangSelect lang={lang} setLang={setLang} variant="topbar" />

        </div>
      </nav>
    </>
  );
}
