// components/SiteFooter.js
import Link from "next/link";
import { DISCLAIMER } from "../lib/disclaimer";

export default function SiteFooter({ lang = "en" }) {
  const hi = lang === "hi";
  const copy = DISCLAIMER[hi ? "hi" : "en"];

  return (
    <div style={{ borderTop: "1px solid rgba(15,35,54,0.1)", background: "#fff", padding: "16px 0" }}>
      <div
        className="container"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          maxWidth: 960,
          margin: "0 auto",
          padding: "0 16px",
        }}
      >
        <div style={{ fontSize: 11, color: "#6B7F90" }}>
          {hi
            ? "गरिमा सूचकांक · निर्मित: प्रियंक मोहन · पेटेंट लंबित"
            : "Dignity Index · Built by Priyank Mohan · Patent Pending"}
          {" · "}
          <Link href="/disclaimer" style={{ color: "#1A4F7A", textDecoration: "underline", textUnderlineOffset: 2 }}>
            {copy.footerLink}
          </Link>
        </div>
        <div style={{ fontSize: 11, color: "#9BA8B5" }}>🇮🇳 India</div>
      </div>
    </div>
  );
}
