// Shared editorial masthead, primary navigation, and mobile drawer.
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Home, Calculator, Lightbulb, BookOpen, User, Mail, Scale, Menu, X } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { tl } from "../lib/i18n";
import LangSelect from "./LangSelect";
import { ICON_PROPS } from "./CategoryIcon";

const ITEMS = [
  { Icon: Home,       key: "nav_home",        href: "/" },
  { Icon: Calculator, key: "nav_wageCalc",    href: "/wage-calculator" },
  { Icon: Lightbulb,  key: "nav_whyMatters",  href: "/why-it-matters" },
  { Icon: BookOpen,   key: "nav_methodology", href: "/methodology" },
  { Icon: User,       key: "nav_about",       href: "/about" },
  { Icon: Mail,       key: "nav_contact",     href: "/contact" },
];
const DRAWER_ITEMS = [
  ...ITEMS,
  { Icon: Scale, key: "nav_disclaimer", href: "/disclaimer" },
];

export function BurgerDrawer({ open, onClose, lang, setLang }) {
  const router = useRouter();

  const go = (href) => {
    onClose();
    setTimeout(() => router.push(href), 200);
  };

  return (
    <>
      <div className={`drawer-overlay${open ? " is-open" : ""}`} onClick={onClose} aria-hidden="true" />
      <div
        id="site-drawer"
        className={`site-drawer${open ? " is-open" : ""}`}
        aria-hidden={!open}
        {...(!open ? { inert: "" } : {})}
      >
        <div className="drawer-header">
          <span className="drawer-title">Dignity Wage Index</span>
          <button type="button" className="icon-button" onClick={onClose} aria-label={tl(lang, "nav_closeMenu")}>
            <X {...ICON_PROPS} />
          </button>
        </div>

        <nav className="drawer-nav" aria-label="Mobile navigation">
          {DRAWER_ITEMS.map(({ Icon, ...item }) => {
            const active = router.pathname === item.href;
            return (
              <button
                type="button"
                key={item.href}
                onClick={() => go(item.href)}
                className={active ? "drawer-link is-active" : "drawer-link"}
                aria-current={active ? "page" : undefined}
              >
                <Icon {...ICON_PROPS} />
                <span>{tl(lang, item.key)}</span>
              </button>
            );
          })}
        </nav>

        <div className="drawer-language">
          <div className="eyebrow">{tl(lang, "nav_langLabel")}</div>
          <LangSelect lang={lang} setLang={setLang} variant="drawer" />
        </div>
      </div>
    </>
  );
}

export default function SiteNav() {
  const { lang, setLang } = useLanguage();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <>
      <BurgerDrawer open={menuOpen} onClose={() => setMenuOpen(false)} lang={lang} setLang={setLang} />

      <header className="site-header">
        <div className="utility-bar">
          <div className="container utility-inner">
            <span className="utility-name">Dignity Wage Index · Independent Research Initiative</span>
            <nav className="utility-links" aria-label="Publication">
              <Link href="/methodology">{lang === "en" ? "Methodology" : tl(lang, "nav_methodology")}</Link>
              <span aria-hidden="true">·</span>
              <Link href="/about">{tl(lang, "nav_about")}</Link>
              <span aria-hidden="true">·</span>
              <Link href="/contact">{tl(lang, "nav_contact")}</Link>
            </nav>
          </div>
        </div>

        <div className="masthead">
          <div className="container masthead-inner">
            <Link href="/" className="wordmark">
              <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect x="1" y="1" width="30" height="30" stroke="currentColor" />
                <path d="M8 23V15M16 23V8M24 23V12M6 26H26" stroke="var(--accent-terracotta)" strokeWidth="1.5" />
              </svg>
              <span>Dignity Wage Index</span>
            </Link>
            <div className="masthead-meta">
              <span className="data-badge">April 2026 Minimum Wage Data</span>
              <LangSelect lang={lang} setLang={setLang} variant="topbar" />
            </div>
          </div>
        </div>

        <nav className="primary-nav" aria-label="Primary navigation">
          <div className="container primary-inner">
            <button
              ref={menuButton}
              type="button"
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label={tl(lang, "nav_openMenu")}
              aria-expanded={menuOpen}
              aria-controls="site-drawer"
            >
              <Menu {...ICON_PROPS} />
              <span>{tl(lang, "nav_openMenu")}</span>
            </button>
            <div className="primary-links">
              {ITEMS.map((item) => {
                const active = router.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={active ? "primary-link is-active" : "primary-link"}
                    aria-current={active ? "page" : undefined}
                  >
                    {tl(lang, item.key)}
                  </Link>
                );
              })}
            </div>
            <Link href="/wage-calculator" className="btn btn-primary nav-cta">
              {lang === "en" ? "Open Calculator →" : `${tl(lang, "nav_wageCalc")} →`}
            </Link>
          </div>
        </nav>
      </header>
    </>
  );
}
