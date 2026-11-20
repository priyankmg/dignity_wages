import Collapsible from "./Collapsible";
import TierJarViz from "./TierJarViz";
import SpendingTierSunburst from "./SpendingTierSunburst";
import NeedsWantsViz from "./NeedsWantsViz";
import { tl } from "../../lib/i18n";

export default function WageAnalysisSection({ result, lang, fmt, sym, toUnit, ul }) {
  const uf = (m) => `${sym}${fmt(toUnit(m))}${ul}`;
  const p50 = result.wages.realWageP50;

  return (
    <Collapsible
      id="wage-analysis"
      title={tl(lang, "wa_title") || "Wage analysis"}
      subtitle={
        tl(lang, "wa_intro") ||
        "See how typical pay in your area stacks up against basic living costs, and which spending areas are must-haves versus nice-to-haves for this job and lifestyle."
      }
      defaultOpen={false}
    >
      <p style={{ fontSize: 13, color: "#4A6178", lineHeight: 1.7, margin: "0 0 16px" }}>
        {(
          tl(lang, "wa_priority") ||
          "Money usually goes to basics first — food and utilities, then a safe home and health, then staying connected with family, and finally things that help you feel respected and rested. We check whether prevailing wages (about {p50}) cover each step."
        ).replace("{p50}", uf(p50))}
      </p>

      {result.maslowCoverage ? (
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#0F2336", marginBottom: 8 }}>
            {tl(lang, "wa_jar_title") || "What prevailing wages cover today"}
          </div>
          <TierJarViz coverage={result.maslowCoverage} lang={lang} />
        </div>
      ) : null}

      <Collapsible
        level={1}
        title={tl(lang, "wa_dist_header") || "Spending mix — dignity cost vs prevailing wage"}
        subtitle={
          tl(lang, "wa_dist_sub") ||
          "Open to see how each share of spending is split across categories. Shades group categories that belong to the same life priority."
        }
        defaultOpen={false}
      >
        <p style={{ fontSize: 12, color: "#6B7F90", margin: "0 0 12px", lineHeight: 1.55 }}>
          {tl(lang, "wa_dist_note") ||
            "Shares below follow the recommended dignity basket for your selection (percent of monthly spending)."}
        </p>
        <SpendingTierSunburst shares={result.spendingShares} lang={lang} />
      </Collapsible>

      <Collapsible
        level={1}
        title={tl(lang, "wa_needs_header") || "Needs vs wants"}
        subtitle={
          tl(lang, "wa_needs_sub") ||
          "Which bills are non‑negotiable, and where trimming could free up savings."
        }
        defaultOpen={false}
      >
        <NeedsWantsViz advice={result.savingsAdvice} fmt={fmt} sym={sym} lang={lang} />
      </Collapsible>
    </Collapsible>
  );
}