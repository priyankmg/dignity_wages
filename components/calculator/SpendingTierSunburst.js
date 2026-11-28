import {
  CATEGORY_ORDER,
  CATEGORY_META,
  CATEGORY_TIER,
  TIER_COLOR,
} from "../../lib/maslowTiers";
import { tl } from "../../lib/i18n";

function shade(hex, pct) {
  const n = hex.replace("#", "");
  const ri = parseInt(n.slice(0, 2), 16);
  const gi = parseInt(n.slice(2, 4), 16);
  const bi = parseInt(n.slice(4, 6), 16);
  const mix = (c) => Math.round(c + (255 - c) * (pct / 100));
  return `rgb(${mix(ri)},${mix(gi)},${mix(bi)})`;
}

function labelFor(cat, lang) {
  const meta = CATEGORY_META[cat];
  if (!meta) return cat;
  if (lang === "hi" && meta.labelHi) return meta.labelHi;
  const t = tl(lang, "cat_" + cat);
  if (t && t !== "cat_" + cat) return t;
  return meta.label || cat;
}

const toRad = (deg) => ((deg - 90) * Math.PI) / 180;

export default function SpendingTierSunburst({ shares, lang }) {
  const segs = [];
  let start = 0;
  const total = CATEGORY_ORDER.reduce((s, c) => s + (shares?.[c] || 0), 0) || 1;

  CATEGORY_ORDER.forEach((cat) => {
    const pct = shares?.[cat] || 0;
    if (pct <= 0) return;
    const tier = CATEGORY_TIER[cat];
    const base = TIER_COLOR[tier] || "#6B7F90";
    const catsInTier = CATEGORY_ORDER.filter((c) => CATEGORY_TIER[c] === tier);
    const idx = catsInTier.indexOf(cat);
    const lightness = 15 + (idx / Math.max(1, catsInTier.length)) * 45;
    const span = (pct / total) * 360;
    segs.push({
      cat,
      pct,
      start,
      end: start + span,
      mid: start + span / 2,
      span,
      color: shade(base, lightness),
      tier,
    });
    start += span;
  });

  const vbW = 420;
  const vbH = 320;
  const cx = vbW / 2;
  const cy = vbH / 2 + 10;
  const R = 78;
  const r = 32;

  const arc = (a0, a1, ro, ri) => {
    const p = (ang, radv) => [cx + radv * Math.cos(toRad(ang)), cy + radv * Math.sin(toRad(ang))];
    const large = a1 - a0 > 180 ? 1 : 0;
    const gap = 0.25;
    const [x0, y0] = p(a0 + gap, ro);
    const [x1, y1] = p(a1 - gap, ro);
    const [x2, y2] = p(a1 - gap, ri);
    const [x3, y3] = p(a0 + gap, ri);
    return `M ${x0} ${y0} A ${ro} ${ro} 0 ${large} 1 ${x1} ${y1} L ${x2} ${y2} A ${ri} ${ri} 0 ${large} 0 ${x3} ${y3} Z`;
  };

  const callouts = segs
    .filter((s) => s.span >= 6)
    .map((s) => {
      const midRad = toRad(s.mid);
      const cos = Math.cos(midRad);
      const sin = Math.sin(midRad);
      const sliceX = cx + (R - 4) * cos;
      const sliceY = cy + (R - 4) * sin;
      const elbowR = R + 16;
      const elbowX = cx + elbowR * cos;
      const elbowY = cy + elbowR * sin;
      const right = cos >= 0;
      const labelX = elbowX + (right ? 42 : -42);
      const labelY = elbowY;
      const meta = CATEGORY_META[s.cat];
      const name = labelFor(s.cat, lang);
      const text = `${meta?.icon || ""} ${name} · ${s.pct}%`.trim();
      return { ...s, sliceX, sliceY, elbowX, elbowY, labelX, labelY, right, text, name };
    });

  const tinySegs = segs.filter((s) => s.span < 6);

  return (
    <div style={{ width: "100%", overflow: "visible" }}>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        width="100%"
        style={{ maxWidth: 480, display: "block", margin: "0 auto", overflow: "visible" }}
        role="img"
        aria-label={tl(lang, "wa_pie_aria") || "Spending share by category"}
      >
        <defs>
          {callouts.map((c) => (
            <marker
              key={`m-${c.cat}`}
              id={`arrow-${c.cat}`}
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill={c.color} />
            </marker>
          ))}
        </defs>

        {segs.map((s) => (
          <path
            key={s.cat}
            d={arc(s.start, s.end, R, r)}
            fill={s.color}
            stroke="#fff"
            strokeWidth={1.5}
          >
            <title>{labelFor(s.cat, lang)}: {s.pct}%</title>
          </path>
        ))}

        <circle cx={cx} cy={cy} r={r - 2} fill="#F7F9FB" />
        <text x={cx} y={cy - 3} textAnchor="middle" fontSize={11} fill="#6B7F90">
          {tl(lang, "wa_pie_center") || "Mix"}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fontSize={13} fontWeight="600" fill="#0F2336">
          100%
        </text>

        {callouts.map((c) => (
          <g key={`callout-${c.cat}`}>
            <polyline
              points={`${c.labelX},${c.labelY} ${c.elbowX},${c.elbowY} ${c.sliceX},${c.sliceY}`}
              fill="none"
              stroke={c.color}
              strokeWidth={1.5}
              markerEnd={`url(#arrow-${c.cat})`}
            />
            <rect
              x={c.right ? c.labelX : c.labelX - 118}
              y={c.labelY - 11}
              width={118}
              height={22}
              rx={6}
              fill="#fff"
              stroke={c.color}
              strokeWidth={1}
              opacity={0.97}
            />
            <text
              x={c.right ? c.labelX + 6 : c.labelX - 6}
              y={c.labelY + 4}
              textAnchor={c.right ? "start" : "end"}
              fontSize={10}
              fontWeight="600"
              fill="#0F2336"
            >
              {c.text.length > 22 ? `${c.name.slice(0, 14)}… ${c.pct}%` : c.text}
            </text>
          </g>
        ))}
      </svg>

      {tinySegs.length > 0 && (
        <div
          style={{
            marginTop: 8,
            padding: "10px 12px",
            background: "#F7F9FB",
            borderRadius: 8,
            fontSize: 11,
            color: "#4A6178",
          }}
        >
          <span style={{ fontWeight: 600, color: "#6B7F90", marginBottom: 6, display: "block" }}>
            {tl(lang, "wa_pie_small") || "Smaller slices"}
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px" }}>
            {tinySegs.map((s) => (
              <LegendItem key={s.cat} s={s} lang={lang} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LegendItem({ s, lang }) {
  const meta = CATEGORY_META[s.cat];
  const label = labelFor(s.cat, lang);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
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
    </span>
  );
}