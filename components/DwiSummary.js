// components/DwiSummary.js
// Plain-language "Summary" block — first results content under the form.

import { summaryForLang } from '../lib/confidenceSummary';

const CONF_STYLES = {
  high:   { bg: '#F0F9F6', border: '#0E7C69', text: '#0A5C4D', badge: '#0E7C69' },
  medium: { bg: '#FFF8EC', border: '#C47E17', text: '#8A5600', badge: '#C47E17' },
  low:    { bg: '#FEF2F0', border: '#B33A2A', text: '#B33A2A', badge: '#B33A2A' },
};

export default function DwiSummary({ result, lang = 'en' }) {
  if (!result?.dwi || !result?.confidence) return null;

  const hi = lang === 'hi';
  const overall = result.confidence.overall || 'medium';
  const style = CONF_STYLES[overall] || CONF_STYLES.medium;
  const text = summaryForLang(result, lang);
  const badgeLabel =
    hi
      ? { high: 'उच्च विश्वास', medium: 'मध्यम विश्वास', low: 'कम विश्वास' }[overall]
      : { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' }[overall];

  return (
    <section
      className="dwi-summary"
      aria-labelledby="dwi-summary-heading"
      style={{
        background: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: 14,
        padding: '20px 22px',
        marginBottom: 20,
        animation: 'fadeUp 0.35s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <h2
          id="dwi-summary-heading"
          style={{
            margin: 0,
            fontFamily: "'DM Serif Display', Georgia, serif",
            fontSize: 22,
            fontWeight: 400,
            color: '#0F2336',
          }}
        >
          {hi ? 'सारांश' : 'Summary'}
        </h2>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            padding: '3px 10px',
            borderRadius: 8,
            background: style.badge,
            color: '#fff',
          }}
        >
          {badgeLabel}
        </span>
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 14,
          lineHeight: 1.75,
          color: style.text,
        }}
      >
        {text}
      </p>
    </section>
  );
}
