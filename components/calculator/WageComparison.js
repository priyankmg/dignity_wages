import { tl } from "../../lib/i18n";

export default function WageComparison({ wages, dwi, toUnit, unitLabel, lang, fmt, sym }) {
  const lbl = unitLabel || "/mo";
  const tf = toUnit || ((v) => v);
  const SYM = sym || "₹";
  const bars = [
    {
      label: tl(lang, "wc_dwiNeed"),
      value: dwi.monthly,
      color: "#0F2336",
      note: dwi.monthly === wages.effectiveMinWage ? tl(lang, "wc_eqLegalMin") : null,
    },
    { label: tl(lang, "wc_minWage"), value: wages.effectiveMinWage, color: "#1A4F7A" },
    { label: tl(lang, "wc_p25"), value: wages.realWageP25, color: "#C47E17" },
    { label: tl(lang, "wc_p50"), value: wages.realWageP50, color: "#0E7C69" },
    { label: tl(lang, "wc_p75"), value: wages.realWageP75, color: "#7B52AB" },
  ]
    .filter((b) => b.value > 0)
    .sort((a, b) => b.value - a.value);
  const max = Math.max(...bars.map((b) => b.value), 1) * 1.1;
  return (
    <div style={{ marginTop: 8 }}>
      {bars.map((b) => (
        <div key={b.label} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
            <span style={{ color: "#4A6178" }}>
              {b.label}
              {b.note && (
                <span style={{ fontSize: 10, color: "#9BA8B5", marginLeft: 6 }}>({b.note})</span>
              )}
            </span>
            <span style={{ fontWeight: 500, color: "#0F2336" }}>
              {SYM}
              {fmt(tf(b.value))}
              {lbl}
            </span>
          </div>
          <div style={{ height: 10, background: "#EEF3F8", borderRadius: 5, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${(b.value / max) * 100}%`,
                background: b.color,
                borderRadius: 5,
                transition: "width 0.8s ease",
              }}
            />
          </div>
        </div>
      ))}
      {dwi.monthly === wages.effectiveMinWage && (
        <div
          style={{
            marginTop: 12,
            padding: "8px 12px",
            background: "#EEF3F8",
            borderRadius: 6,
            fontSize: 11,
            color: "#4A6178",
          }}
        >
          {tl(lang, "wc_dlcEqualsLegal")}
        </div>
      )}
    </div>
  );
}