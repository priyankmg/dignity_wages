// Compact language <select> used in the nav, drawer, and terms-of-use modal.
import { LANGS, tl } from "../lib/i18n";

export default function LangSelect({ lang, setLang, variant = "topbar" }) {
  return (
    <select
      className={`lang-select lang-select-${variant}`}
      value={lang}
      onChange={(e) => setLang(e.target.value)}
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
