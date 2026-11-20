import { useEffect, useMemo, useState } from "react";
import Collapsible from "./Collapsible";
import {
  CATEGORY_ORDER,
  CATEGORY_META,
  CATEGORY_TIER,
  TIER_COLOR,
} from "../../lib/maslowTiers";
import { tl } from "../../lib/i18n";

const MASLOW_COLORS = TIER_COLOR;

export default function SpendingComparisonsSection({
  result,
  lang,
  fmt,
  sym,
  toUnit,
  ul,
  unit,
}) {
  const [incomeKey, setIncomeKey] = useState("p50");
  const [actualStr, setActualStr] = useState("");
  const [compareOn, setCompareOn] = useState(false);
  const [userAlloc, setUserAlloc] = useState({});
  const [loansStr, setLoansStr] = useState("0");

  const fromMonthlyToDisplay = (m) => toUnit(m);

  const incomeMonthly = useMemo(() => {
    if (incomeKey === "dlc") return result.dwi.monthly;
    if (incomeKey === "p50") return result.wages.realWageP50;
    const n = Number(actualStr) || 0;
    if (unit === "hourly") return n * 8 * 25;
    if (unit === "annually") return n / 12;
    return n;
  }, [incomeKey, actualStr, result, unit]);

  const uf = (m) => `${sym}${fmt(fromMonthlyToDisplay(m))}${ul}`;

  const redistribute = (monthly) => {
    const s = {};
    CATEGORY_ORDER.forEach((cat) => {
      s[cat] = String(Math.round(((result.spendingShares?.[cat] || 0) / 100) * monthly));
    });
    setUserAlloc(s);
  };

  useEffect(() => {
    if (incomeMonthly > 0) redistribute(incomeMonthly);
  }, [incomeMonthly, incomeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const catList = CATEGORY_ORDER.filter((c) => (result.spendingShares?.[c] || 0) > 0);
  const loans = Number(loansStr) || 0;
  const totalAlloc =
    catList.reduce((s, c) => s + (Number(userAlloc[c]) || 0), 0) + loans;

  const dlcMonthly = result.dwi.monthly;
  const dlcAmt = (cat) => Math.round(((result.spendingShares?.[cat] || 0) / 100) * dlcMonthly);
  const userAmt = (cat) => Number(userAlloc[cat]) || 0;

  const maxBar = Math.max(
    ...catList.map((c) => Math.max(compareOn ? dlcAmt(c) : 0, userAmt(c))),
    incomeMonthly,
    1,
  );

  const surplusVsDlc =
    incomeMonthly - (compareOn ? dlcMonthly : 0) - (compareOn ? 0 : totalAlloc);
  const potentialSavings =
    compareOn && incomeMonthly > dlcMonthly ? incomeMonthly - dlcMonthly : 0;

  return (
    <Collapsible
      id="spending-comparisons"
      title={tl(lang, "sc_title") || "Spending comparisons"}
      subtitle={
        tl(lang, "sc_intro") ||
        "Switch between the dignity living cost, typical prevailing pay, or your real income to see how we suggest spreading money across spending categories — and edit the split yourself."
      }
      defaultOpen={false}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {[
          { key: "dlc", label: "DLC" },
          { key: "p50", label: "P50" },
          { key: "actual", label: tl(lang, "sc_actual") || "Actual" },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setIncomeKey(opt.key)}
            style={{
              padding: "6px 14px",
              borderRadius: 20,
              border: "1px solid",
              borderColor: incomeKey === opt.key ? "#0F2336" : "rgba(15,35,54,0.15)",
              background: incomeKey === opt.key ? "#0F2336" : "transparent",
              color: incomeKey === opt.key ? "#fff" : "#4A6178",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {incomeKey === "actual" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 14,
            background: "#F7F9FB",
            borderRadius: 10,
            padding: "10px 12px",
          }}
        >
          <span style={{ fontSize: 13, color: "#9BA8B5" }}>{sym}</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={actualStr}
            onChange={(e) => setActualStr(e.target.value.replace(/[^\d]/g, ""))}
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              fontSize: 16,
              fontWeight: 600,
              color: "#0F2336",
              outline: "none",
              fontFamily: "inherit",
            }}
          />
          <span style={{ fontSize: 11, color: "#6B7F90" }}>{ul}</span>
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontSize: 12, color: "#4A6178" }}>
          {tl(lang, "sc_income_label") || "Income used"}:{" "}
          <strong style={{ color: "#0F2336" }}>{uf(incomeMonthly)}</strong>
        </div>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 12,
            color: "#4A6178",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={compareOn}
            onChange={(e) => setCompareOn(e.target.checked)}
          />
          {tl(lang, "sc_compare") || "Compare to DLC recommended split"}
        </label>
      </div>

      <Collapsible
        level={1}
        title={tl(lang, "sc_manual") || "Set spending amounts manually"}
        subtitle={tl(lang, "sc_manual_sub") || "Defaults match the dignity basket; adjust or reset."}
        defaultOpen={false}
      >
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
          <button
            type="button"
            onClick={() => redistribute(incomeMonthly)}
            style={{
              fontSize: 10,
              color: "#6B7F90",
              background: "transparent",
              border: "1px solid #CBD5E1",
              borderRadius: 5,
              padding: "3px 8px",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {tl(lang, "income_reset")}
          </button>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
            gap: 7,
          }}
        >
          {catList.map((cat) => {
            const color = MASLOW_COLORS[CATEGORY_TIER[cat]] || "#6B7F90";
            return (
              <div
                key={cat}
                style={{
                  padding: "9px 11px",
                  background: "#F7F9FB",
                  borderRadius: 9,
                  border: "1px solid rgba(15,35,54,0.06)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 5 }}>
                  <span style={{ fontSize: 13 }}>{CATEGORY_META[cat].icon}</span>
                  <span
                    style={{
                      fontSize: 11,
                      color: "#4A6178",
                      flex: 1,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {tl(lang, "cat_" + cat)}
                  </span>
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      background: color,
                      borderRadius: "50%",
                      flexShrink: 0,
                    }}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                  <span style={{ fontSize: 11, color: "#9BA8B5" }}>{sym}</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={userAlloc[cat] ?? "0"}
                    onChange={(e) =>
                      setUserAlloc((a) => ({
                        ...a,
                        [cat]: e.target.value.replace(/[^\d]/g, ""),
                      }))
                    }
                    style={{
                      flex: 1,
                      border: "none",
                      background: "transparent",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#0F2336",
                      outline: "none",
                      fontFamily: "inherit",
                      minWidth: 0,
                    }}
                  />
                  <span style={{ fontSize: 10, color: "#C4CEDE" }}>/mo</span>
                </div>
              </div>
            );
          })}
          <div
            style={{
              padding: "9px 11px",
              background: "#FFF8EC",
              borderRadius: 9,
              border: "1px solid #F0C07040",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 5 }}>
              <span style={{ fontSize: 13 }}>🏦</span>
              <span style={{ fontSize: 11, color: "#8A5600", flex: 1 }}>
                {tl(lang, "sc_loans") || "Loans / EMI"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#9BA8B5" }}>{sym}</span>
              <input
                type="text"
                inputMode="numeric"
                value={loansStr}
                onChange={(e) => setLoansStr(e.target.value.replace(/[^\d]/g, ""))}
                style={{
                  flex: 1,
                  border: "none",
                  background: "transparent",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#8A5600",
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
              <span style={{ fontSize: 10, color: "#C4CEDE" }}>/mo</span>
            </div>
          </div>
        </div>
      </Collapsible>

      <div style={{ marginTop: 16 }}>
        {catList.map((cat) => {
          const color = MASLOW_COLORS[CATEGORY_TIER[cat]] || "#6B7F90";
          const val = userAmt(cat);
          const dlc = dlcAmt(cat);
          return (
            <div key={cat} style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginBottom: 4,
                }}
              >
                <span style={{ color: "#4A6178" }}>
                  {CATEGORY_META[cat].icon} {tl(lang, "cat_" + cat)}
                </span>
                <span style={{ fontWeight: 500, color: "#0F2336" }}>{uf(val)}</span>
              </div>
              <div style={{ position: "relative", height: 10, background: "#EEF3F8", borderRadius: 5 }}>
                {compareOn && (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      height: "100%",
                      width: `${(dlc / maxBar) * 100}%`,
                      background: "#9BA8B5",
                      borderRadius: 5,
                      opacity: 0.55,
                    }}
                  />
                )}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    height: "100%",
                    width: `${(val / maxBar) * 100}%`,
                    background: color,
                    borderRadius: 5,
                  }}
                />
              </div>
              {compareOn && (
                <div style={{ fontSize: 10, color: "#9BA8B5", marginTop: 2 }}>
                  DLC {uf(dlc)} · gap {uf(val - dlc)}
                </div>
              )}
            </div>
          );
        })}

        {potentialSavings > 0 && compareOn && (
          <div
            style={{
              marginTop: 8,
              padding: "10px 12px",
              background: "#F0F9F6",
              borderRadius: 8,
              fontSize: 12,
              color: "#0A5C4D",
            }}
          >
            {(tl(lang, "sc_potential_savings") || "Potential savings above DLC: {n}").replace(
              "{n}",
              uf(potentialSavings),
            )}
          </div>
        )}
        {!compareOn && incomeMonthly > totalAlloc && (
          <div
            style={{
              marginTop: 8,
              padding: "10px 12px",
              background: "#F0F9F6",
              borderRadius: 8,
              fontSize: 12,
              color: "#0A5C4D",
            }}
          >
            {tl(lang, "sav_unallocated")?.replace("{n}", uf(incomeMonthly - totalAlloc)) ||
              `Unallocated: ${uf(incomeMonthly - totalAlloc)}`}
          </div>
        )}
      </div>
    </Collapsible>
  );
}