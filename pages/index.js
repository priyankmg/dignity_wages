// pages/index.js — Editorial homepage, fully i18n for all 8 languages
import Head from "next/head";
import Link from "next/link";
import { Wheat, ShieldCheck, Users, BookOpen } from "lucide-react";
import SiteNav from "../components/SiteNav";
import { useLanguage } from "../components/LanguageProvider";
import SiteFooter from "../components/SiteFooter";
import { ICON_PROPS } from "../components/CategoryIcon";
import { tl } from "../lib/i18n";

const ANKER_2026 = [
  { placeKey: "home_anker_delhi", family: "4", wage: "₹23,939" },
  { placeKey: "home_anker_tiruppur", family: "4", wage: "₹20,770" },
  { placeKey: "home_anker_ap", family: "4", wage: "₹19,043" },
  { placeKey: "home_anker_ratlam", family: "4.5", wage: "₹16,070" },
  { placeKey: "home_anker_nilgiris", family: "4", wage: "₹15,747" },
  { placeKey: "home_anker_assam", family: "4", wage: "₹15,631" },
  { placeKey: "home_anker_bhadohi", family: "5", wage: "₹15,317" },
  { placeKey: "home_anker_chhindwara", family: "4.5", wage: "₹15,120" },
];

const BASKET = [
  { tier: "Physiological", Icon: Wheat, label: "Physiological / Food" },
  { tier: "Safety", Icon: ShieldCheck, label: "Safety / Shelter / Health" },
  { tier: "Belonging", Icon: Users, label: "Belonging" },
  { tier: "Esteem", Icon: BookOpen, label: "Esteem" },
];

const ARGUMENTS = [
  { title: "Compliance is not dignity", titleKey: "home_wim_c1t", bodyKey: "home_wim_c1b" },
  { title: "The data exists. Access does not.", titleKey: "home_wim_c2t", bodyKey: "home_wim_c2b" },
  { title: "Awareness must precede advocacy", titleKey: "home_wim_c4t", bodyKey: "home_wim_c4b" },
  { title: "Supply chains need real-time benchmarks", titleKey: "home_wim_c3t", bodyKey: "home_wim_c3b" },
];

export async function getStaticProps() {
  const { DELHI_BASE } = await import("../lib/cityCosts");
  const { computeSpendingShares } = await import("../lib/maslowTiers");
  const total = Object.values(DELHI_BASE).reduce((sum, value) => sum + value, 0);
  const { maslowTierShares } = computeSpendingShares(DELHI_BASE, total);
  return { props: { basketShares: maslowTierShares } };
}

export default function HomePage({ basketShares }) {
  const { lang } = useLanguage();
  const en = lang === "en";
  const t = (key) => tl(lang, key);

  const stats = [
    { number: "73%", label: t("home_stat1") },
    { number: "₹14.9K", label: t("home_stat2") },
    { number: "10s", label: en ? "To estimate any industry–state combination" : t("home_stat3") },
    { number: "4", label: en ? "Priority tiers (Dignity Met to Dignity Crisis)" : t("home_stat4") },
  ];

  return (
    <>
      <Head>
        <title>Dignity Wage Index</title>
        <meta name="description" content="Dignity Wage Index: Discover what a dignified life actually costs across every industry and state in India." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <SiteNav />

      <main className="container home">
        <section className="home-hero">
          <div className="home-hero-lead">
            <div className="eyebrow">{en ? "National Benchmark Report" : t("home_heroLabel")}</div>
            <h1>{t("home_heroH1")}</h1>
            <p>{t("home_heroDesc")}</p>
            <div className="home-actions">
              <Link href="/wage-calculator" className="btn btn-primary">
                {en ? "Try the DWI Calculator →" : `${t("home_heroCTA")} →`}
              </Link>
              <Link href="/methodology" className="text-link">
                {en ? "Read Our Methodology →" : t("home_methReadMore")}
              </Link>
            </div>
          </div>

          <div className="home-hero-cell">
            <div className="basket-preview">
              <div className="basket-heading">
                <div className="eyebrow">{en ? "The Cost Basket" : t("spend_heading")}</div>
                <h2>{en ? "Recommended spending split" : t("home_meth_c2t")}</h2>
              </div>
              <table className="ledger-table basket-table">
                <tbody>
                  {BASKET.map(({ tier, Icon, label }, i) => (
                    <tr key={tier}>
                      <td className="basket-index">0{i + 1}</td>
                      <td>
                        <div className="basket-label">
                          <Icon {...ICON_PROPS} />
                          <div>
                            <div className="basket-name">{en ? label : t(`tier_${tier}`)}</div>
                            <div className="basket-detail">{t(`tierPlain_${tier}`)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="numeric">{Math.round(basketShares[tier])}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="basket-note">
                {en
                  ? "Reference split for Delhi, before the 15% resilience buffer. Actual allocations vary by industry and location."
                  : t("home_does_u1c")}
              </p>
            </div>
          </div>

          <div className="home-stats">
            <div className="eyebrow">{en ? "The Index in Brief" : t("home_wdwLabel")}</div>
            <dl className="index-stats">
              {stats.map((stat) => (
                <div key={stat.number} className="index-stat">
                  <dt>{stat.label}</dt>
                  <dd>{stat.number}</dd>
                </div>
              ))}
            </dl>
            <p className="source-note">
              {t("home_statSource")}{" "}
              <a
                href="https://mospi.gov.in/uploads/publications%5Freports/publications%5Freports1780040415321%5F0624fb13-fb47-40bc-b470-7c7e9635c3ef%5FPLFS%5F2025%5FF%5FREV%5F29052026.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("home_statSourceLink")}
              </a>
            </p>
          </div>
        </section>

        <section className="home-split home-thesis">
          {["vision", "mission"].map((kind) => (
            <div key={kind}>
              <div className="eyebrow">{t(`home_${kind}Label`)}</div>
              <h2>{t(`home_${kind}H2`)}</h2>
              <p>{t(`home_${kind}P`)}</p>
            </div>
          ))}
        </section>

        <section className="home-section home-definition">
          <div>
            <div className="eyebrow">{t("home_wdwLabel")}</div>
            <h2>{t("home_wdwH2")}</h2>
          </div>
          <div>
            <p>{t("home_wdwP1")}</p>
            <p>{t("home_wdwP2")}</p>
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <div className="eyebrow">{t("home_wimLabel")}</div>
              <h2>{t("home_wimH2")}</h2>
            </div>
            <div>
              <p>{t("home_wimP")}</p>
            </div>
          </div>
          <div className="home-four home-arguments">
            {ARGUMENTS.map((arg, i) => (
              <article key={arg.titleKey}>
                <h3>
                  <span className="argument-index">0{i + 1} /</span>{" "}
                  {en ? arg.title : t(arg.titleKey)}
                </h3>
                <p>{t(arg.bodyKey)}</p>
              </article>
            ))}
          </div>
          <div className="section-more">
            <Link href="/why-it-matters" className="text-link">{t("home_wimReadMore")}</Link>
          </div>
        </section>

        <section className="home-section home-quote-section">
          <figure className="pull-quote">
            <blockquote>{t("home_rooseveltQ")}</blockquote>
            <figcaption className="eyebrow">{t("home_rooseveltAttr")}</figcaption>
            <p>{t("home_rooseveltExpl")}</p>
          </figure>
        </section>

        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <div className="eyebrow">{t("home_doesLabel")}</div>
              <h2>{t("home_doesH2")}</h2>
            </div>
            <div><p>{t("home_doesP")}</p></div>
          </div>
          <div className="home-split home-uses">
            {[1, 2].map((n) => (
              <article key={n}>
                <div className="eyebrow">0{n}</div>
                <h3 className="serif-heading">{t(`home_does_u${n}t`)}</h3>
                <p>{t(`home_does_u${n}lead`)}</p>
                <ul>
                  {["a", "b", "c"].map((item) => (
                    <li key={item}>{t(`home_does_u${n}${item}`)}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <div className="eyebrow">{t("home_whoLabel")}</div>
              <h2>{t("home_whoH2")}</h2>
            </div>
            <div>
              <p>{t("home_whoP")}</p>
              <p className="source-note">{t("home_who_quoteNote")}</p>
            </div>
          </div>
          <div className="home-four home-voices">
            {[1, 2, 3, 4].map((n) => (
              <article key={n}>
                <div className="eyebrow">
                  {en && n === 1
                    ? "Composite: Plantation Worker, Assam"
                    : String(t(`home_who_u${n}qa`)).replace(/^[—–-]\s*/, "")}
                </div>
                <h3>{t(`home_who_u${n}t`)}</h3>
                <blockquote>“{t(`home_who_u${n}q`)}”</blockquote>
                <p>{t(`home_who_u${n}d`)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <div className="eyebrow">{t("home_methLabel")}</div>
              <h2>{t("home_methH2")}</h2>
            </div>
            <div>
              <p>
                {t("home_methP1")} <strong>{t("home_methBold1")}</strong> {t("home_methP2")}{" "}
                <strong>{t("home_methBold2")}</strong>{t("home_methP3")}
              </p>
            </div>
          </div>
          <div className="home-methods">
            {[1, 2, 3].map((n) => (
              <article key={n}>
                <div className="eyebrow">0{n}</div>
                <h3>{t(`home_meth_c${n}t`)}</h3>
                <p>{t(`home_meth_c${n}b`)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-section home-validation" id="validation">
          <div className="validation-copy">
            <div className="eyebrow">{en ? "Reference Benchmarks" : t("home_methLabel")}</div>
            <h2>{t("home_ankerH")}</h2>
            <p>{t("home_ankerP")}</p>
            <p className="source-note">
              {t("home_ankerNote")}{" "}
              <a href="https://www.ankerresearchinstitute.org/india-home" target="_blank" rel="noopener noreferrer">
                {t("home_ankerLink")}
              </a>
            </p>
            <Link href="/methodology" className="text-link">{t("home_methReadMore")}</Link>
          </div>
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th scope="col">{t("home_ankerColPlace")}</th>
                  <th scope="col" className="numeric">{t("home_ankerColFamily")}</th>
                  <th scope="col" className="numeric">{t("home_ankerColWage")}</th>
                </tr>
              </thead>
              <tbody>
                {ANKER_2026.map((row) => (
                  <tr key={row.placeKey}>
                    <td>{t(row.placeKey)}</td>
                    <td className="numeric">{row.family}</td>
                    <td className="numeric">{row.wage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="home-final">
          <div>
            <div className="eyebrow">{t("home_ctaLabel")}</div>
            <h2>{t("home_ctaH2")}</h2>
            <p>{t("home_ctaP")}</p>
          </div>
          <Link href="/wage-calculator" className="btn btn-primary">
            {en ? "Try the DWI Calculator →" : `${t("home_ctaCTA")} →`}
          </Link>
        </section>
      </main>

      <SiteFooter lang={lang} />
    </>
  );
}
