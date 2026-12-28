// pages/why-it-matters.js
import Head from "next/head";
import EditorialLayout from "../components/EditorialLayout";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";

const GROUPS = [
  [3, 4, 5],
  [6, 7, 8],
  [9, 10],
  [11, 12, 13],
];

export default function WhyItMatters() {
  const { lang } = useLanguage();

  const sections = [
    { id: "introduction", label: lang === "en" ? "Introduction" : tl(lang, "wim_heroLabel") },
    ...GROUPS.map((_, i) => ({ id: `section-${i + 1}`, label: tl(lang, `wim_h2_${i + 1}`) })),
  ];

  return (
    <>
      <Head>
        <title>{tl(lang, "wim_pageTitle")}</title>
        <meta name="description" content={tl(lang, "wim_heroDesc")} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <EditorialLayout
        lang={lang}
        eyebrow={tl(lang, "wim_heroLabel")}
        title={tl(lang, "wim_heroH1")}
        description={tl(lang, "wim_heroDesc")}
        sections={sections}
      >
        <section className="editorial-section" id="introduction">
          <p className="editorial-lead">{tl(lang, "wim_p1")}</p>
          <p>{tl(lang, "wim_p2")}</p>
        </section>

        {GROUPS.map((group, i) => (
          <section className="editorial-section" id={`section-${i + 1}`} key={i}>
            <h2>{tl(lang, `wim_h2_${i + 1}`)}</h2>
            {group.map((n) => <p key={n}>{tl(lang, `wim_p${n}`)}</p>)}
          </section>
        ))}

        <blockquote className="editorial-quote" id="quote">
          <p>{tl(lang, "wim_quote")}</p>
          <footer>{tl(lang, "wim_quoteAttr")}</footer>
        </blockquote>
      </EditorialLayout>
    </>
  );
}
