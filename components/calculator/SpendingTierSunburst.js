import {
  CATEGORY_ORDER,
  CATEGORY_META,
  CATEGORY_TIER,
  TIER_ORDER,
  TIER_COLOR,
} from "../../lib/maslowTiers";
import { tl } from "../../lib/i18n";

function shade(hex, pct) {
  const n = hex.replace("#", "");
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  const mix = (c) => Math.round(c + (255 - c) * (pct / 100));
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

export default function SpendingTierSunburst({ shares, lang }) {
  const segs = [];
  let start = 0;
  const total = CATEGORY_ORDER.reduce((s, c) => s + (shares?.[c] || 0), 0) || 1;

  CATEGORY_ORDER.forEach((cat) => {
    const pct = shares?.[cat] || 0;
    if (pct <= 0) return;
    const tier = CATEGORY_TIER[cat];
    const base = TIER_COLOR[tier] || "#6B7F90";
    const tierIdx = TIER_ORDER.indexOf(tier);
    const catsInTier = CATEGORY_ORDER.filter((c) => CATEGORY_TIER[c] === tier);
    const idx = catsInTier.indexOf(cat);
    const lightness = 15 + (idx / Math.max(1, catsInTier.length)) * 45;
    segs.push({
      cat,
      pct,
      start,
      end: start + (pct / total) * 360,
      color: shade(base, lightness),
      tier,
      tierIdx,
    });
    start += (pct / total) * 360;
  });

  const cx = 120;
  const cy = 120;
  const R = 92;
  const r = 38;

  const arc = (a0, a1, ro, ri) => {
    const rad = (d) => ((d - 90) * Math.PI) / 180;
    const p = (ang, radv) => [cx + radv * Math.cos(rad(ang)), cy + radv * Math.sin(rad(ang))];
    const large = a1 - a0 > 180 ? 1 : 0;
    const [x0, y0] = p(a0, ro);
    const [x1, y1] = p(a1, ro);
    const [x2, y2] = p(a1, ri);
    const [x3, y3] = p(a0, ri);
    return `M ${x0} ${y0} A ${ro} ${ro} 0 ${large} 1 ${x1} ${y1} L ${x2} ${y2} A ${ri} ${ri} 0 ${large} 0 ${x3} ${y3} Z`;
  };

  return (
    <div>
      <svg viewBox="0 0 240 240" width="100%" style={{ maxWidth: 320, display: "block", margin: "0 auto" }}>
        {segs.map((s) => (
          <path
            key={s.cat}
            d={arc(s.start, s.end - 0.2, R, r)}
            fill={s.color}
            stroke="#fff"
            strokeWidth={1}
          >
            <title>
              {CATEGORY_META[s.cat]?.label}: {s.pct}%
            </title>
          </path>
        ))}
        <circle cx={cx} cy={cy} r={r - 2} fill="#F7F9FB" />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize={11} fill="#6B7F90">
          {tl(lang, "wa_pie_center") || "Share"}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fontSize={13} fontWeight="600" fill="#0F2336">
          100%
        </text>
      </svg>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 12 }}>
        {segs.map((s) => (
          <LegendItem key={s.cat} s={s} lang={lang} />
        ))}
      </div>
    </div>
  );
}

function LegendItem({ s, lang }) {
  const meta = CATEGORY_META[s.cat];
  const label =
    (lang === "hi" && meta?.labelHi) || meta?.label || s.cat;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#4A6178" }}>
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: 2,
          background: s.color,
          flexShrink: 0,
        }}
      />
      <span>
        {meta?.icon} {label} · {s.pct}%
      </span>
    </div>
  );
}