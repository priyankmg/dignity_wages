// components/SiteFooter.js
import Link from "next/link";
import { tl } from "../lib/i18n";

export default function SiteFooter({ lang = "en" }) {
  return (
    <div style={{ borderTop: "1px solid rgba(15,35,54,0.1)", background: "#fff", padding: "16px 0" }}>
      <div className="container" style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        flexWrap: "wrap", gap: 8, maxWidth: 960, margin: "0 auto", padding: "0 16px",
      }}>
        <div style={{ fontSize: 11, color: "#6B7F90" }}>
          {tl(lang, "footer_built")}
          {" · "}
          <Link href="/disclaimer" style={{ color: "#1A4F7A", textDecoration: "underline", textUnderlineOffset: 2 }}>
            {tl(lang, "footer_link")}
          </Link>
        </div>
        <div style={{ fontSize: 11, color: "#9BA8B5" }}>🇮🇳 {tl(lang, "footer_country")}</div>
      </div>
    </div>
  );
}
