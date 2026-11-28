import { TIER_ORDER, TIER_COLOR } from "../../lib/maslowTiers";
import { tl } from "../../lib/i18n";

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th"];
const MASLOW_COLORS = TIER_COLOR;

export default function TierJarViz({ coverage, lang }) {
  if (!coverage?.tiers?.length) return null;

  const bands = [...TIER_ORDER, "Resilience"];
  const tMap = {};
  coverage.tiers.forEach((t) => {
    tMap[t.tier] = t;
  });

  const statusCfg = {
    met: { label: tl(lang, "jar_covered") || "Covered", textColor: "#0A5C4D", fillOpacity: "CC" },
    partial: { label: tl(lang, "jar_partial") || "Partial", textColor: "#8A5600", fillOpacity: "88" },
    unmet: { label: tl(lang, "jar_short") || "Shortfall", textColor: "#B33A2A", fillOpacity: "40" },
    not_applicable: { label: "—", textColor: "#9BA8B5", fillOpacity: "20" },
  };

  const coinCount = (pct) => {
    if (pct >= 90) return 5;
    if (pct >= 65) return 4;
    if (pct >= 40) return 3;
    if (pct >= 15) return 2;
    if (pct > 0) return 1;
    return 0;
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
        {bands.map((tierName) => {
          const t = tMap[tierName];
          if (!t) return null;
          const color = MASLOW_COLORS[tierName] || "#6B7F90";
          const sc = statusCfg[t.status] || statusCfg.not_applicable;
          const fillPct = t.coveragePct ?? 0;
          const coins =
            t.status === "met" ? 5 : t.status === "partial" ? coinCount(fillPct) : 0;

          return (
            <div
              key={tierName}
              style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}
            >
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  color: "#C4CEDE",
                  marginBottom: 4,
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                }}
              >
                {ORDINAL[t.level] || t.level}
              </div>
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  maxWidth: 68,
                  height: 88,
                  background: "#EEF3F8",
                  borderRadius: "5px 5px 9px 9px",
                  border: `2px solid ${color}50`,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: `${Math.min(100, fillPct)}%`,
                    background: color + sc.fillOpacity,
                    transition: "height 0.9s ease",
                  }}
                />
                {coins > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: 5,
                      left: 0,
                      right: 0,
                      display: "flex",
                      justifyContent: "center",
                      gap: 1,
                      flexWrap: "wrap",
                      padding: "0 4px",
                    }}
                  >
                    {Array.from({ length: coins }).map((_, ci) => (
                      <span key={ci} style={{ fontSize: 10, lineHeight: 1 }}>
                        🪙
                      </span>
                    ))}
                  </div>
                )}
                {t.status !== "not_applicable" && (
                  <div
                    style={{
                      position: "absolute",
                      top: 4,
                      left: 0,
                      right: 0,
                      textAlign: "center",
                      fontSize: 10,
                      fontWeight: 700,
                      color: t.status === "unmet" ? "#B33A2A" : "#0F2336",
                      opacity: 0.9,
                    }}
                  >
                    {Math.round(fillPct)}%
                  </div>
                )}
              </div>
              <div style={{ marginTop: 6, textAlign: "center", width: "100%" }}>
                <div
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    marginBottom: 2,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {tl(lang, "tier_" + tierName) || tierName}
                </div>
                <div style={{ fontSize: 9, fontWeight: 600, color: sc.textColor }}>{sc.label}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}