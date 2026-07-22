// pages/_app.js
import "../styles/globals.css";
import DisclaimerGate from "../components/DisclaimerGate";

export default function App({ Component, pageProps }) {
  return (
    <DisclaimerGate>
      <Component {...pageProps} />
    </DisclaimerGate>
  );
}
