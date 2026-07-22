// pages/_app.js
import "../styles/globals.css";
import { LanguageProvider } from "../components/LanguageProvider";
import DisclaimerGate from "../components/DisclaimerGate";

export default function App({ Component, pageProps }) {
  return (
    <LanguageProvider>
      <DisclaimerGate>
        <Component {...pageProps} />
      </DisclaimerGate>
    </LanguageProvider>
  );
}
