// components/LanguageProvider.js
// Persists EN/HI choice for the browser session (sessionStorage).

import { createContext, useCallback, useContext, useEffect, useState } from "react";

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
      if (stored === "hi" || stored === "en") setLangState(stored);
    } catch {}
    setReady(true);
  }, []);

  const setLang = useCallback((next) => {
    const value = next === "hi" ? "hi" : "en";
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
