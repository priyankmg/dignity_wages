// pages/methodology.js
import Head from "next/head";
import EditorialLayout from "../components/EditorialLayout";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";
import { TIER_ORDER, CATEGORY_ORDER, CATEGORY_TIER } from "../lib/maslowTiers";

// Built from CATEGORY_TIER so this table always matches the calculator.
function TierTable({ lang }) {
  return (
    <div className="table-scroll">
      <table className="ledger-table tier-table">
        <thead>
          <tr>
            <th scope="col">{tl(lang, "tierWord")}</th>
            <th scope="col">{lang === "en" ? "Spending categories" : tl(lang, "spend_heading")}</th>
          </tr>
        </thead>
        <tbody>
          {TIER_ORDER.map((tier) => (
            <tr key={tier}>
              <td>{tl(lang, `tier_${tier}`)}</td>
              <td>
                {CATEGORY_ORDER.filter((cat) => CATEGORY_TIER[cat] === tier)
                  .map((cat) => tl(lang, `cat_${cat}`))
                  .join(", ")}
              </td>
            </tr>
          ))}
          <tr>
            <td>{tl(lang, "tier_Resilience")}</td>
            <td>{tl(lang, "tierPlain_Resilience")} (15%)</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function Methodology() {
  const { lang } = useLanguage();

  const sections = [
    { id: "introduction", label: lang === "en" ? "Introduction" : tl(lang, "meth_heroLabel") },
    { id: "stages", label: lang === "en" ? "The three stages" : tl(lang, "nav_methodology") },
    { id: "interpretation", label: tl(lang, "meth_h2_interpret") },
    { id: "limits", label: tl(lang, "meth_h2_limits") },
    { id: "data-sources", label: tl(lang, "meth_h2_data") },
  ];

  return (
    <>
      <Head>
        <title>{tl(lang, "meth_pageTitle")}</title>
        <meta name="description" content={tl(lang, "meth_heroDesc")} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <EditorialLayout
        lang={lang}
        eyebrow={tl(lang, "meth_heroLabel")}
        title={tl(lang, "meth_heroH1")}
        description={tl(lang, "meth_heroDesc")}
        sections={sections}
      >
        <section className="editorial-section" id="introduction">
          <p className="editorial-lead">{tl(lang, "meth_intro")}</p>
        </section>

        <section className="editorial-section" id="stages">
          <div className="method-stages">
            {[1, 2, 3].map((n) => (
              <div key={n} className="method-stage">
                <div className="eyebrow">0{n}</div>
                <div>
                  <h3>{tl(lang, `meth_s${n}t`)}</h3>
                  <p>{tl(lang, `meth_s${n}b`)}</p>
                  {n === 2 && <TierTable lang={lang} />}
                  {n === 2 && <p>{tl(lang, "meth_s2c")}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="editorial-section" id="interpretation">
          <h2>{tl(lang, "meth_h2_interpret")}</h2>
          <p>{tl(lang, "meth_interpretP")}</p>

          <div className="data-callout tier-list">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="tier-list-row">
                <div className="eyebrow">{tl(lang, `meth_t${n}`)} — {tl(lang, `tier${n}_short`)}</div>
                <div>{tl(lang, `meth_t${n}body`)}</div>
              </div>
            ))}
          </div>

          <div className="summary-callout">
            <strong>{tl(lang, "meth_important")}</strong> {tl(lang, "meth_importantBody")}
          </div>
        </section>

        <section className="editorial-section" id="limits">
          <h2>{tl(lang, "meth_h2_limits")}</h2>
          <ul className="method-limits">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n}>{tl(lang, `meth_lim${n}`)}</li>
            ))}
          </ul>
        </section>

        <section className="editorial-section" id="data-sources">
          <h2>{tl(lang, "meth_h2_data")}</h2>
          <p>{tl(lang, "meth_dataP")}</p>

            {[
              { country: tl(lang,'meth_src_india'), sources:[
                { label:"Labour Bureau — Central VDA / minimum wage orders", desc:"Official Labour Bureau releases, including Central Sphere VDA orders used for minimum-wage revisions.", url:"https://labourbureau.gov.in/" },
                { label:"Ministry of Labour & Employment — Wage Cell", desc:"Official Wage Cell documents and notices covering minimum-wage orders.", url:"https://www.labour.gov.in/documents/orders-and-notices/wage-cell-IDNwIjMtQWa" },
                { label:"Annual Survey of Industries (ASI) 2022–23", desc:"One source for industry wage levels. It covers registered factories, so wages for other work also draw on salary platform surveys and ILO data.", url:"https://mospi.gov.in/web/mospi/annual-survey-of-industries" },
                { label:"Annual Survey of Unincorporated Sector Enterprises (ASUSE) 2023–24", desc:"Income per worker and average number of workers in household businesses, used for the self-employed option. The survey does not cover farming.", url:"https://pib.gov.in/PressReleasePage.aspx?PRID=2087581" },
                { label:"Code on Wages, 2019", desc:"Statutory framework for minimum wages, overtime, piece-rate floors, and wage definitions.", url:"https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf" },
                { label:"Rent listings — 1 BHK and 1 RK homes (December 2026)", desc:"Median asking rent per place, from public listings of 300–1,000 sq ft homes inside the town. A place needs at least eight listings to use its own rent; with fewer, it is blended with the two nearest cities that have at least five. Neighbour estimates for smaller towns are reduced by 15%, because rents there ran below their neighbours’. Listings can be months old and may miss cheaper rooms let by word of mouth. Only medians and counts are stored.", url:"https://housing.com/rent" },
                { label:"Numbeo Cost of Living — Indian cities (Nov–Dec 2026)", desc:"Relative scaler for food, energy, healthcare, transport, social, and leisure in 32 cities: the Delhi dignity basket × that city’s Numbeo price ratio. Every other town uses its two nearest of those cities, weighted by distance. A “Rural” choice is one village estimate for the whole state: a typical small town there, less 18%. Crowd-sourced; thin samples are flagged. Not Anker or NSS line items.", url:"https://www.numbeo.com/cost-of-living/country_result.jsp?country=India" },
                { label:"GeoNames — town names and coordinates", desc:"Used to find towns by name and measure distances. Licensed CC BY 4.0.", url:"https://www.geonames.org/" },
              ]},
              { country: tl(lang,'meth_src_ref'), sources:[
                { label:"Anker & Anker (2017) — Living Wages Around the World", desc:"The Global Living Wage Coalition (GLWC) Anker Methodology. Compared with GLWC published benchmarks for India.", url:"https://www.globallivingwage.org/anker-methodology/" },
                { label:"MIT Living Wage Institute (2026) — Living Wage Benchmark Series", desc:"Technical framework for cost component selection. Informed the DWI's addition of mobile/internet and childcare as separate basket components.", url:"https://livingwage.mit.edu" },
                { label:"Maslow, A.H. (1943) — A Theory of Human Motivation", desc:"Theoretical foundation for the DWI cost basket structure and lifestyle amplification model.", url:"https://psychclassics.yorku.ca/Maslow/motivation.htm" },
                { label:"ILO ILOSTAT — Sectoral Wage Data", desc:"International Labour Organization wage statistics by sector, used alongside ASI for industry wage levels.", url:"https://ilostat.ilo.org/topics/wages/" },
              ]},
            ].map(section => (
              <div key={section.country} className="source-group">
                <h3 className="eyebrow">{section.country}</h3>
                <div className="source-list">
                  {section.sources.map(s => (
                    <div key={s.label} className="source-row">
                      <a href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>
                      <div>{s.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </section>
      </EditorialLayout>
    </>
  );
}
