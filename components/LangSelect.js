// Compact language <select> used in the nav, drawer, and terms-of-use modal.
import { LANGS, tl } from "../lib/i18n";

export default function LangSelect({ lang, setLang, variant = "topbar" }) {
  const isDrawer = variant === "drawer";
  const isModal = variant === "modal";

  const selectStyle = {
    appearance: "none",
    WebkitAppearance: "none",
    MozAppearance: "none",
    background: isDrawer || isModal ? "#F7F9FB" : "transparent",
    border: isDrawer || isModal ? "1px solid rgba(15,35,54,0.2)" : "1px solid rgba(15,35,54,0.18)",
    borderRadius: 8,
    padding: isDrawer ? "8px 32px 8px 12px" : "5px 28px 5px 10px",
    fontSize: isDrawer ? 14 : 12,
    color: "#0F2336",
    fontFamily: "inherit",
    fontWeight: 500,
    cursor: "pointer",
    outline: "none",
    minWidth: isDrawer ? 160 : isModal ? 120 : 100,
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
