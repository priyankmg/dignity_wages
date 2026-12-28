// pages/_app.js
import { Newsreader, IBM_Plex_Sans } from "next/font/google";
import "../styles/globals.css";
import { LanguageProvider, useLanguage } from "../components/LanguageProvider";

const serif = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-newsreader",
  adjustFontFallback: false,
});

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-ibm-plex-sans",
});

function SiteShell({ children }) {
  const { lang } = useLanguage();
  return (
    <div lang={lang} className={`site-shell ${serif.variable} ${sans.variable}`}>
      {children}
    </div>
  );
}

export default function App({ Component, pageProps }) {
  return (
    <LanguageProvider>
      <SiteShell>
        <Component {...pageProps} />
      </SiteShell>
    </LanguageProvider>
  );
}
