// pages/about.js
import Head from "next/head";
import Link from "next/link";
import EditorialLayout from "../components/EditorialLayout";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";

const LINKEDIN_PLAIN = "www.linkedin.com/priyankmohan/";

function renderAboutIntro(text) {
  const i = text.indexOf(LINKEDIN_PLAIN);
  if (i === -1) return text;
  return (
    <>
      {text.slice(0, i)}
      <span>{LINKEDIN_PLAIN}</span>
      {text.slice(i + LINKEDIN_PLAIN.length)}
    </>
  );
}

export default function About() {
  const { lang } = useLanguage();
  const en = lang === "en";

  const sections = [
    { id: "about-project", label: en ? "An independent research project" : tl(lang, "about_heroLabel") },
    { id: "about-wages", label: en ? "The conversation about wages" : tl(lang, "nav_whyMatters") },
    { id: "about-purpose", label: en ? "Making the cost of living visible" : tl(lang, "home_missionLabel") },
    { id: "about-contact", label: tl(lang, "nav_contact") },
  ];

  return (
    <>
      <Head>
        <title>{tl(lang, "about_pageTitle")}</title>
        <meta name="description" content={tl(lang, "about_heroDesc")} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <EditorialLayout
        lang={lang}
        eyebrow={tl(lang, "about_heroLabel")}
        title={tl(lang, "about_heroH1")}
        description={tl(lang, "about_heroDesc")}
        sections={sections}
      >
        {[1, 2, 3].map((n) => (
          <section className="editorial-section" id={sections[n - 1].id} key={n}>
            {en ? (
              <h2>{n}. {sections[n - 1].label}</h2>
            ) : (
              <div className="eyebrow section-index">0{n}</div>
            )}
            <p>{n === 1 ? renderAboutIntro(tl(lang, "about_p1")) : tl(lang, `about_p${n}`)}</p>
          </section>
        ))}

        <section className="editorial-section" id="about-contact">
          <p className="data-callout">
            {tl(lang, "about_more")}
            <Link href="/contact">{tl(lang, "about_contact")}</Link>.
          </p>
        </section>
      </EditorialLayout>
    </>
  );
}
