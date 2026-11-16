// components/LanguageProvider.js
// Persists language choice for the browser session (sessionStorage).
// Supports: en · hi · bn · mr · te · ta · gu · kn

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { VALID_LANGS } from "../lib/i18n";

export const LANG_SESSION_KEY = "di_lang";

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  ready: false,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(LANG_SESSION_KEY);
      if (stored && VALID_LANGS.has(stored)) setLangState(stored);
    } catch {}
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
