// components/MaslowCoverage.js
// Which tiers of the Maslow pyramid does the prevailing wage actually fund?
//
// Distinct from MaslowPyramid, which shows the SHAPE of the basket (what a
// dignified life costs at this lifestyle score). This shows ATTAINMENT (what
// the worker can currently afford), walked bottom-up.

import { TIER_LABEL_HI, TIER_COLOR, COVERAGE_COLOR } from '../lib/maslowTiers';

const STATUS_ICON = { met: '●', partial: '◐', unmet: '○', not_applicable: '–' };

const STATUS_LABEL = {
  en: { met: 'Fully met', partial: 'Partially met', unmet: 'Not met', not_applicable: 'Not applicable' },
  hi: { met: 'पूर्ण रूप से पूरा', partial: 'आंशिक रूप से पूरा', unmet: 'पूरा नहीं', not_applicable: 'लागू नहीं' },
};

const TIER_PLAIN = {
  en: {
    Physiological: 'Food, water and energy',
    Safety:        'Housing, healthcare, transport',
    Belonging:     'Family and social life',
    Esteem:        'Leisure and culture',
    Resilience:    'Emergency savings',
  },
  hi: {
    Physiological: 'भोजन, जल और ऊर्जा',
    Safety:        'आवास, स्वास्थ्य, परिवहन',
    Belonging:     'परिवार और सामाजिक जीवन',
    Esteem:        'अवकाश और संस्कृति',
    Resilience:    'आपातकालीन बचत',
  },
};

export default function MaslowCoverage({ coverage, fmt, sym = '₹', lang = 'en' }) {
  if (!coverage?.tiers?.length) return null;
  const hi = lang === 'hi';
  const L = hi ? 'hi' : 'en';
  const money = (v) => `${sym}${fmt ? fmt(v) : v}`;

  const headline = hi
    ? coverage.levelReached === 0
      ? 'प्रचलित वेतन पर कोई भी स्तर पूरा नहीं होता।'
      : `प्रचलित वेतन स्तर ${coverage.levelReached} तक पूरा करता है।`
    : coverage.levelReached === 0
    ? 'Prevailing wages do not fully fund any level.'
    : `Prevailing wages fully fund up to Level ${coverage.levelReached}.`;

  return (
    <div>
      <div style={{ fontSize: 12, color: '#4A6178', lineHeight: 1.7, marginBottom: 14 }}>
        {headline}
        {coverage.firstUnmetTier && (
          <>
            {' '}
            {hi ? 'पहली कमी:' : 'First shortfall at:'}{' '}
            <strong style={{ color: '#B33A2A' }}>
              {hi ? TIER_LABEL_HI[coverage.firstUnmetTier] : coverage.firstUnmetTier}
            </strong>
          </>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[...coverage.tiers].reverse().map((t) => {
          const color = COVERAGE_COLOR[t.status] || '#6B7F90';
          const tierColor = TIER_COLOR[t.tier] || '#6B7F90';
          const na = t.status === 'not_applicable';
          return (
            <div
              key={t.tier}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 10,
                background: na ? '#F7F9FB' : `${color}0D`,
                border: `1px solid ${na ? 'rgba(15,35,54,0.08)' : `${color}33`}`,
                opacity: na ? 0.6 : 1,
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                  background: tierColor, color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                }}
              >
                {t.level}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0F2336' }}>
                    {hi ? TIER_LABEL_HI[t.tier] || t.tier : t.tier}
                  </span>
                  <span style={{ fontSize: 11, color: '#6B7F90' }}>{TIER_PLAIN[L][t.tier]}</span>
                </div>
                {!na && (
                  <div style={{ height: 5, background: '#EEF3F8', borderRadius: 3, overflow: 'hidden', marginTop: 6 }}>
                    <div
                      style={{
                        height: '100%', width: `${Math.min(100, t.coveragePct ?? 0)}%`,
                        background: color, borderRadius: 3, transition: 'width 0.7s ease',
                      }}
                    />
                  </div>
                )}
                {!na && t.shortfall > 0 && (
                  <div style={{ fontSize: 11, color: '#8A5600', marginTop: 5 }}>
                    {hi ? 'कमी' : 'Short by'} {money(t.shortfall)} {hi ? 'में से' : 'of'} {money(t.cost)}
                  </div>
                )}
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 15, color, lineHeight: 1 }} aria-hidden="true">
                  {STATUS_ICON[t.status]}
                </div>
                <div style={{ fontSize: 10, color, fontWeight: 500, marginTop: 3 }}>
                  {STATUS_LABEL[L][t.status]}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 11, color: '#6B7F90', lineHeight: 1.7, marginTop: 12 }}>
        {hi
          ? 'प्रत्येक स्तर तभी पूरा होता है जब उसके नीचे के सभी स्तर पूरे हों। यह एक दिशात्मक अनुमान है।'
          : 'A level counts as met only when every level beneath it is fully funded. Directional guidance, not a statutory figure.'}
      </div>
    </div>
  );
}
