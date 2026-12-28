// pages/disclaimer.js
import Head from "next/head";
import Link from "next/link";
import EditorialLayout from "../components/EditorialLayout";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";
import { DISCLAIMER } from "../lib/disclaimer";

function SectionBody({ section, lang }) {
  // Section 10: turn Contact Us reference into an in-page link
  if (section.h.startsWith("10.")) {
    return (
      <p>
        {tl(lang, "disc_s10_before")}
        <Link href="/contact">{tl(lang, "disc_s10_link")}</Link>
        {tl(lang, "disc_s10_after")}
        <br /><br />
        {tl(lang, "disc_s10_p2")}
      </p>
    );
  }

  return <p style={{ whiteSpace: "pre-line" }}>{section.p}</p>;
}

export default function DisclaimerPage() {
  const { lang } = useLanguage();
  const copy = DISCLAIMER[lang] || DISCLAIMER.en;
  const sections = copy.sections.map((s, i) => ({
    id: `disclaimer-${i + 1}`,
    fullLabel: s.h,
  }));

  return (
    <>
      <Head>
        <title>{tl(lang, "disc_pageTitle")}</title>
        <meta name="description" content={tl(lang, "disc_heroDesc")} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <EditorialLayout
        lang={lang}
        eyebrow={tl(lang, "disc_heroLabel")}
        title={tl(lang, "disc_heroH1")}
        description={tl(lang, "disc_heroDesc")}
        sections={sections}
      >
        <div className="summary-callout" style={{ whiteSpace: "pre-line" }}>
          {copy.modalIntro}
        </div>

        {copy.sections.map((s, i) => (
          <section className="editorial-section" id={`disclaimer-${i + 1}`} key={s.h}>
            <h2>{s.h}</h2>
            <SectionBody section={s} lang={lang} />
          </section>
        ))}
      </EditorialLayout>
    </>
  );
}
