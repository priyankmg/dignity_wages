import { CATEGORY_META } from "../../lib/maslowTiers";
import { tl } from "../../lib/i18n";

export default function NeedsWantsViz({ advice, fmt, sym, lang }) {
  if (!advice?.items?.length) {
    return (
      <p style={{ fontSize: 12, color: "#6B7F90", lineHeight: 1.6, margin: 0 }}>
        {tl(lang, "wa_needs_empty") ||
          "Run the calculator with your industry and location to see which spending lines are essentials versus nice-to-haves."}
      </p>
    );
  }

  const needs = advice.items.filter((i) => i.kind === "need");
  const wants = advice.items.filter((i) => i.kind === "want");
  const money = (n) => `${sym}${fmt(n)}`;

  return (
    <div>
      <p style={{ fontSize: 12, color: "#4A6178", lineHeight: 1.65, margin: "0 0 14px" }}>
        {tl(lang, "wa_needs_body") ||
          "Needs are must-pay bills to keep your household safe and running. Wants are choices you could trim when money is tight — that trimmed amount is potential savings."}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }} className="form-row">
        <Bucket
          title={tl(lang, "wa_needs_col") || "Needs"}
          subtitle={tl(lang, "wa_needs_subcol") || "Pay these first"}
          color="#0E7C69"
          items={needs}
          money={money}
          lang={lang}
        />
        <Bucket
          title={tl(lang, "wa_wants_col") || "Wants"}
          subtitle={tl(lang, "wa_wants_subcol") || "Could become savings"}
          color="#C47E17"
          items={wants}
          money={money}
          lang={lang}
          savingsHint={
            advice.convertToSave > 0
              ? (tl(lang, "wa_wants_save") || "Rough room to save from wants: {n}").replace(
                  "{n}",
                  money(advice.convertToSave),
                )
              : null
          }
        />
      </div>
    </div>
  );
}

function Bucket({ title, subtitle, color, items, money, lang, savingsHint }) {
  return (
    <div
      style={{
        border: `1px solid ${color}35`,
        borderRadius: 10,
        padding: "12px 14px",
        background: `${color}08`,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 12, color: "#0F2336" }}>{title}</div>
      <div style={{ fontSize: 11, color: "#6B7F90", marginBottom: 10 }}>{subtitle}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.length === 0 ? (
          <span style={{ fontSize: 11, color: "#9BA8B5" }}>—</span>
        ) : (
          items.map((i) => {
            const meta = CATEGORY_META[i.cat];
            const label =
              (lang === "hi" && meta?.labelHi) || meta?.label || i.cat;
            return (
              <div
                key={i.cat}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  fontSize: 11,
                  color: "#4A6178",
                }}
              >
                <span>
                  {meta?.icon} {label}
                </span>
                <span style={{ fontWeight: 500, color: "#0F2336" }}>{money(i.amount)}</span>
              </div>
            );
          })
        )}
      </div>
      {savingsHint ? (
        <div
          style={{
            marginTop: 10,
            fontSize: 11,
            color: "#8A5600",
            lineHeight: 1.5,
            borderTop: `1px solid ${color}25`,
            paddingTop: 8,
          }}
        >
          {savingsHint}
        </div>
      ) : null}
    </div>
  );
}