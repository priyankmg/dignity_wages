import Link from "next/link";
import { tl } from "../lib/i18n";

export default function SiteFooter({ lang = "en" }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>© 2026 Dignity Wage Index · Independent Research Initiative by Priyank Mohan</div>
        <nav className="footer-links" aria-label="Footer">
          <Link href="/methodology">{tl(lang, "nav_methodology")}</Link>
          <span aria-hidden="true">·</span>
          <Link href="/disclaimer">{tl(lang, "footer_link")}</Link>
        </nav>
      </div>
    </footer>
  );
}
