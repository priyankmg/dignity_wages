// components/LanguageProvider.js
// Persists language choice for the browser session (sessionStorage).
// On first visit (no stored preference), falls back to the browser/device language.
// Supports: en · hi · bn · mr · te · ta · gu · kn

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { VALID_LANGS } from "../lib/i18n";

export const LANG_SESSION_KEY = "dwi_lang";
const LANG_SESSION_KEY_LEGACY = "di_lang";

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  ready: false,
});

/**
 * Detect language from the browser's navigator.language setting.
 * Returns one of the 8 supported codes, defaulting to "en".
 */
function detectBrowserLang() {
  if (typeof navigator === "undefined") return "en";
  // navigator.languages is preferred (ordered list), fall back to navigator.language
  const candidates = navigator.languages?.length
    ? navigator.languages
    : [navigator.language || "en"];
  for (const candidate of candidates) {
    const code = candidate.split("-")[0].toLowerCase();
    if (VALID_LANGS.has(code)) return code;
  }
  return "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      let stored = sessionStorage.getItem(LANG_SESSION_KEY);
      if (!stored) {
        const legacy = sessionStorage.getItem(LANG_SESSION_KEY_LEGACY);
        if (legacy && VALID_LANGS.has(legacy)) {
          sessionStorage.setItem(LANG_SESSION_KEY, legacy);
          sessionStorage.removeItem(LANG_SESSION_KEY_LEGACY);
          stored = legacy;
        }
      }
      if (stored && VALID_LANGS.has(stored)) {
        // User explicitly chose a language in this session — honour it
        setLangState(stored);
      } else {
        // First visit or cleared session — auto-detect from browser/device settings
        const detected = detectBrowserLang();
        setLangState(detected);
      }
    } catch {
      // sessionStorage blocked (private browsing edge-cases) — still try detection
      try { setLangState(detectBrowserLang()); } catch {}
    }
    setReady(true);
  }, []);

  const setLang = useCallback((next) => {
    const value = VALID_LANGS.has(next) ? next : "en";
    setLangState(value);
    try { sessionStorage.setItem(LANG_SESSION_KEY, value); } catch {}
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang, ready }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
