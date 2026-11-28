import { useState } from "react";
import Link from "next/link";
import { UI, tl } from "../../lib/i18n";
import { getHierarchyTier, HIERARCHY_TIER_STYLE } from "../../lib/calculatorHierarchy";
import Collapsible from "./Collapsible";
import WageComparison from "./WageComparison";
import WageAnalysisSection from "./WageAnalysisSection";
import SpendingComparisonsSection from "./SpendingComparisonsSection";

const SYM = "₹";
const fmt = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));

function StatCard({ label, value, sub, accent }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid rgba(15,35,54,0.1)",
        borderRadius: 12,
        padding: "16px 20px",
        borderTop: `3px solid ${accent || "#1A4F7A"}`,
      }}
    >
      <div
        style={{
          fontSize: 11,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: "#6B7F90",
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 24,
          fontWeight: 600,
          color: "#0F2336",
          fontFamily: "'DM Serif Display',serif",
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
      {sub && <div style={{ fontSize: 12, color: "#6B7F90", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export default function ResultPanelV2({ result, lang }) {
  const [unit, setUnit] = useState("monthly");
  const [tierOpen, setTierOpen] = useState(false);
  const s = UI[lang] || UI.en;
  const isOA = result.employmentType === "own_account_household";
  const tier = getHierarchyTier(result);
  const style = HIERARCHY_TIER_STYLE[tier] || HIERARCHY_TIER_STYLE[3];
  const ht = {
    ...style,
    label: tl(lang, `ht${tier}_label`),
    shortLabel: tl(lang, `ht${tier}_short`),
    description: tl(lang, `ht${tier}_desc`),
  };

  const toUnit = (m) => (unit === "hourly" ? m / 208 : unit === "annually" ? m * 12 : m);
  const ul = unit === "hourly" ? "/hr" : unit === "annually" ? "/yr" : "/mo";
  const uf = (m) => `${SYM}${fmt(toUnit(m))}${ul}`;
  const dwiVal = uf(result.dwi.monthly);

  const opFloor = tier === 2 ? s.opFloor2 : tier === 4 ? s.opFloor4 : s.opFloor13;
  const informalityNote =
    result.wages.informality === null ? (
      <p style={{ fontSize: 12, color: "#6B7F90", marginTop: 6, fontStyle: "italic" }}>
        {s.informalityNA}
      </p>
    ) : result.wages.informality ? (
      <p style={{ fontSize: 13, color: "#B33A2A", marginTop: 8, fontWeight: 500 }}>
        {s.informality}
      </p>
    ) : null;

  const diagnosticBody = tl(lang, "diagnosticBody").replace(
    "{n}",
    String(result.householdNorm?.familySize || 3),
  );
  const wageCompSub = `${s.wageCompINR} ${unit === "hourly" ? s.costSubHourly : unit === "annually" ? s.costSubAnnually : s.costSubMonthly} ${s.wageCompVs}`;
  const asuseMatchLabel =
    result.asuseContext?.coverageTier === "asuse_state_match" ? s.asuseStateMatch : s.asuseNational;

  return (
    <div style={{ animation: "fadeUp 0.4s ease" }}>
      <p style={{ fontSize: 11, color: "#9BA8B5", marginBottom: 12, textAlign: "right" }}>
        <Link href="?layout=legacy" style={{ color: "#1A4F7A" }}>
          {tl(lang, "results_legacy_link") || "Use previous results layout"}
        </Link>
      </p>

      <div
        style={{
          border: `1.5px solid ${ht.border}`,
          borderRadius: 14,
          overflow: "hidden",
          marginBottom: 24,
        }}
      >
        <div style={{ background: ht.bg, padding: "20px 24px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: ht.border,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                fontSize: 20,
                color: "#fff",
                fontWeight: 700,
              }}
            >
              {tier}
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                  marginBottom: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "#fff",
                    background: ht.badge,
                    padding: "3px 12px",
                    borderRadius: 20,
                  }}
                >
                  {ht.shortLabel}
                </span>
                <span style={{ fontSize: 12, fontWeight: 500, color: ht.text }}>{ht.label}</span>
                <span style={{ fontSize: 12, color: "#6B7F90" }}>
                  · 🇮🇳 {s.india} · {s.familyOf} {result.input.familySize}
                </span>
              </div>
              <p style={{ fontSize: 13, color: ht.text, lineHeight: 1.7, marginBottom: 6 }}>
                {ht.description}
              </p>
              <p style={{ fontSize: 12, color: "#6B7F90", lineHeight: 1.6 }}>{result.verdict.policy}</p>
              {(result.costBasketSource?.type === "city_numbeo_scaled" ||
                result.costBasketSource?.type === "derived_from_capital") && (
                <p style={{ fontSize: 11, color: "#6B7F90", lineHeight: 1.5, marginTop: 6 }}>
                  {result.costBasketSource.note}
                </p>
              )}
              {informalityNote}
            </div>
            {result.dataCoverage && (
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    padding: "3px 10px",
                    borderRadius: 8,
                    background:
                      result.dataCoverage.level === "none"
                        ? "#FEF2F0"
                        : result.dataCoverage.level === "low"
                          ? "#FFF8EC"
                          : result.dataCoverage.level === "high"
                            ? "#F0F9F6"
                            : "#EEF3F8",
                    color:
                      result.dataCoverage.level === "none"
                        ? "#B33A2A"
                        : result.dataCoverage.level === "low"
                          ? "#8A5600"
                          : result.dataCoverage.level === "high"
                            ? "#0A5C4D"
                            : "#0F2336",
                  }}
                >
                  {result.dataCoverage.level === "none"
                    ? s.noData
                    : result.dataCoverage.level === "low"
                      ? s.lowData
                      : result.dataCoverage.level === "high"
                        ? s.goodData
                        : s.modData}
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ background: "#fff", padding: "14px 24px", borderTop: `1px solid ${ht.border}30` }}>
          <button
            type="button"
            onClick={() => setTierOpen((o) => !o)}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 0,
              fontFamily: "inherit",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#0F2336",
                }}
              >
                Dignity Tier
              </span>
              <span style={{ fontSize: 11, color: "#6B7F90" }}>· Understanding priority tiers</span>
            </div>
            <span
              style={{
                fontSize: 13,
                color: "#9BA8B5",
                transform: tierOpen ? "rotate(180deg)" : "none",
                transition: "transform 0.2s",
              }}
            >
              ▾
            </span>
          </button>
          {tierOpen && (
            <div
              style={{
                marginTop: 14,
                marginLeft: -24,
                marginRight: -24,
                marginBottom: -14,
                borderTop: "1px solid rgba(15,35,54,0.08)",
              }}
            >
              <div
                className="tier-grid"
                style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 0 }}
              >
                {[1, 2, 3, 4].map((num, idx) => {
                  const st = HIERARCHY_TIER_STYLE[num];
                  return (
                    <div
                      key={num}
                      style={{
                        borderTop: `3px solid ${st.border}`,
                        borderRight: idx < 3 ? "1px solid rgba(15,35,54,0.08)" : "none",
                        padding: "16px 14px",
                        background: st.bg,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 9 }}>
                        <div
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: "50%",
                            background: st.badge,
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 12,
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {num}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: st.text,
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                          }}
                        >
                          {tl(lang, `tier${num}_short`)}
                        </div>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 500, color: st.text, marginBottom: 5 }}>
                        {tl(lang, `tier${num}_headline`)}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: st.text,
                          background: `${st.border}18`,
                          borderRadius: 6,
                          padding: "3px 7px",
                          marginBottom: 9,
                          fontFamily: "monospace",
                        }}
                      >
                        {tl(lang, `tier${num}_rule`)}
                      </div>
                      <div style={{ fontSize: 11, color: "#4A6178", lineHeight: 1.6, marginBottom: 7 }}>
                        {tl(lang, `tier${num}_meaning`)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {isOA && result.asuseContext && (
        <div
          style={{
            marginBottom: 16,
            padding: "12px 16px",
            background: "#EEF6FF",
            border: "1px solid #B5D4F4",
            borderRadius: 10,
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
          }}
        >
          <span style={{ fontSize: 16, flexShrink: 0 }}>🏺</span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#0C447C", marginBottom: 3 }}>
              {s.asuse_title}
            </div>
            <div style={{ fontSize: 11, color: "#185FA5", lineHeight: 1.6 }}>
              {s.asuse_body} · {asuseMatchLabel} · {result.asuseContext.avgEnterpriseWorkers}{" "}
              {lang === "en" ? "workers/enterprise" : tl(lang, "workers_per_ent") || "workers/enterprise"}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        {[
          ["hourly", s.hourly],
          ["monthly", s.monthly],
          ["annually", s.annually],
        ].map(([u, lbl]) => (
          <button
            key={u}
            type="button"
            onClick={() => setUnit(u)}
            style={{
              padding: "6px 16px",
              borderRadius: 20,
              border: "1px solid",
              borderColor: unit === u ? "#0F2336" : "rgba(15,35,54,0.15)",
              background: unit === u ? "#0F2336" : "transparent",
              color: unit === u ? "#fff" : "#4A6178",
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "inherit",
              fontWeight: unit === u ? 500 : 400,
              transition: "all 0.2s",
            }}
          >
            {lbl.charAt(0).toUpperCase() + lbl.slice(1)}
          </button>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(175px,1fr))",
          gap: 14,
          marginBottom: 16,
        }}
      >
        <StatCard label={s.dwiLabel} value={dwiVal} sub={s.dwiSub} accent="#0F2336" />
        <StatCard
          label={s.legalMinLabel}
          value={uf(result.wages.effectiveMinWage)}
          sub={s.legalMinSub}
          accent="#1A4F7A"
        />
        <StatCard
          label={isOA ? s.prevWageOA : s.prevWage}
          value={uf(result.wages.realWageP50)}
          sub={
            isOA
              ? `ASUSE 2023-24 · ${asuseMatchLabel} · ${result.asuseContext?.avgEnterpriseWorkers}`
              : `${s.prevWageRange} ${SYM}${fmt(toUnit(result.wages.realWageP25))} – ${SYM}${fmt(toUnit(result.wages.realWageP75))}${ul}`
          }
          accent="#0E7C69"
        />
        <div
          style={{
            background: "#fff",
            border: `2px solid ${ht.border}`,
            borderRadius: 14,
            padding: "16px 18px",
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: "#6B7F90",
              marginBottom: 6,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            {s.priorityTier}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: ht.text, marginBottom: 4 }}>
            {s.tierWord} {tier}
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: ht.badge,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 6,
            }}
          >
            {ht.shortLabel}
          </div>
          <div style={{ fontSize: 11, color: "#6B7F90", lineHeight: 1.5 }}>{opFloor}</div>
        </div>
      </div>

      <Collapsible
        title={s.wageComp}
        subtitle={wageCompSub}
        defaultOpen={false}
      >
        <WageComparison
          wages={result.wages}
          dwi={result.dwi}
          toUnit={toUnit}
          unitLabel={ul}
          lang={lang}
          fmt={fmt}
          sym={SYM}
        />
      </Collapsible>

      {result.householdNorm && (
        <div
          style={{
            margin: "16px 0 10px",
            padding: "10px 14px",
            background: "#EEF3F8",
            borderRadius: 8,
            fontSize: 11,
            color: "#4A6178",
            lineHeight: 1.8,
          }}
        >
          <strong style={{ color: "#0F2336" }}>{s.diagnosticNote}</strong> {diagnosticBody}
        </div>
      )}
      <div style={{ margin: "0 0 12px", padding: "9px 14px", background: "#F0F9F6", borderRadius: 8 }}>
        <div style={{ fontSize: 11, color: "#0A5C4D", lineHeight: 1.7 }}>
          <strong>{s.takeHomeTitle}</strong> {s.takeHomeBody}
        </div>
      </div>

      {tier === 2 && (
        <div
          style={{
            marginBottom: 20,
            padding: "14px 18px",
            background: "#EEF6FF",
            border: "1px solid #B5D4F4",
            borderRadius: 12,
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: "#1A4F7A",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 13,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            2
          </div>
          <div style={{ fontSize: 12, color: "#185FA5", lineHeight: 1.7 }}>
            {s.t2_maslow} <strong>{result.lifestyle.tier.toLowerCase()}-tier</strong> {s.t2_tier_worker}{" "}
            <strong>{uf(result.costBasket.totalWithBuffer)}</strong>. {s.t2_legal} (
            <strong>{uf(result.wages.effectiveMinWage)}</strong>) {s.t2_exceeds}
          </div>
        </div>
      )}
      {tier === 3 && (
        <div
          style={{
            marginBottom: 20,
            padding: "14px 18px",
            background: "#FFF8EC",
            border: "1px solid #F0C070",
            borderRadius: 12,
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: "#C47E17",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 13,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            3
          </div>
          <div style={{ fontSize: 12, color: "#8A5600", lineHeight: 1.7 }}>
            {s.t3_prevailing} (<strong>{uf(result.wages.realWageP50)}</strong>) {s.t3_fall_below} (
            <strong>{uf(result.costBasket.totalWithBuffer)}</strong>). {s.t3_cant_meet}
          </div>
        </div>
      )}

      <WageAnalysisSection
        result={result}
        lang={lang}
        fmt={fmt}
        sym={SYM}
        toUnit={toUnit}
        ul={ul}
      />

      <SpendingComparisonsSection
        result={result}
        lang={lang}
        fmt={fmt}
        sym={SYM}
        toUnit={toUnit}
        ul={ul}
        unit={unit}
      />

      {(result.wages.isPieceRate || result.wages.ctcDistortionRisk || result.wages.overtimeRisk) && (
        <div
          style={{
            marginTop: 16,
            background: "#fff",
            border: "1px solid rgba(15,35,54,0.1)",
            borderRadius: 14,
            padding: "16px 20px",
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 500, color: "#0F2336", marginBottom: 10 }}>
            {s.cowTitle}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {result.wages.isPieceRate && (
              <div
                style={{
                  padding: "8px 12px",
                  background: "#FFF8EC",
                  borderRadius: 8,
                  borderLeft: "3px solid #C47E17",
                }}
              >
                <div style={{ fontSize: 11, color: "#8A5600", lineHeight: 1.6 }}>{s.pieceRate}</div>
              </div>
            )}
            {result.wages.ctcDistortionRisk && (
              <div
                style={{
                  padding: "8px 12px",
                  background: "#EEF6FF",
                  borderRadius: 8,
                  borderLeft: "3px solid #1A4F7A",
                }}
              >
                <div style={{ fontSize: 11, color: "#0C447C", lineHeight: 1.6 }}>{s.ctcRisk}</div>
              </div>
            )}
            {result.wages.overtimeRisk && (
              <div
                style={{
                  padding: "8px 12px",
                  background: "#F0F9F6",
                  borderRadius: 8,
                  borderLeft: "3px solid #0E7C69",
                }}
              >
                <div style={{ fontSize: 11, color: "#0A5C4D", lineHeight: 1.6 }}>{s.overtimeRisk}</div>
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ marginTop: 16, padding: "10px 14px", background: "#F7F9FB", borderRadius: 8 }}>
        <div style={{ fontSize: 10, color: "#9BA8B5", lineHeight: 1.7 }}>
          <strong style={{ color: "#6B7F90" }}>{s.forRefOnly}</strong> {s.forRefBody}
        </div>
      </div>
    </div>
  );
}