// components/MaslowCoverage.js
// Which tiers of the Maslow pyramid does the prevailing wage actually fund?

import { TIER_COLOR, COVERAGE_COLOR } from '../lib/maslowTiers';
import { tl } from '../lib/i18n';

const STATUS_ICON = { met: '●', partial: '◐', unmet: '○', not_applicable: '–' };

export default function MaslowCoverage({ coverage, fmt, sym = '₹', lang = 'en' }) {
  if (!coverage?.tiers?.length) return null;
  const money = (v) => `${sym}${fmt ? fmt(v) : v}`;

  const headline = coverage.levelReached === 0
    ? tl(lang, 'mc_zero')
    : `${tl(lang, 'mc_met')} ${coverage.levelReached}.`;

  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--ink-secondary)', lineHeight: 1.7, marginBottom: 14 }}>
        {headline}
        {coverage.firstUnmetTier && (
          <>
            {' '}{tl(lang, 'mc_firstShortfall')}{' '}
            <strong style={{ color: 'var(--accent-terracotta)' }}>
              {tl(lang, `tier_${coverage.firstUnmetTier}`)}
            </strong>
          </>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[...coverage.tiers].reverse().map((t) => {
          const color = COVERAGE_COLOR[t.status] || 'var(--ink-secondary)';
          const tierColor = TIER_COLOR[t.tier] || 'var(--ink-secondary)';
          const na = t.status === 'not_applicable';
          return (
            <div key={t.tier} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 2,
              background: 'var(--bg-surface)',
              border: '1px solid var(--rule-hairline)',
              borderLeft: `2px solid ${na ? 'var(--rule-hairline)' : color}`,
              opacity: na ? 0.6 : 1,
            }}>
              <div aria-hidden="true" style={{
                width: 26, height: 26, borderRadius: 2, flexShrink: 0,
                background: tierColor, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 600,
              }}>
                {t.level}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-primary)' }}>
                    {tl(lang, `tier_${t.tier}`)}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                    {tl(lang, `tierPlain_${t.tier}`)}
                  </span>
                </div>
                {!na && (
                  <div style={{ height: 5, background: 'var(--bg-panel)', borderRadius: 2, overflow: 'hidden', marginTop: 6 }}>
                    <div style={{
                      height: '100%', width: `${Math.min(100, t.coveragePct ?? 0)}%`,
                      background: color, borderRadius: 2, transition: 'width 0.7s ease',
                    }} />
                  </div>
                )}
                {!na && t.shortfall > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--accent-terracotta)', marginTop: 5 }}>
                    {tl(lang, 'mc_shortBy')} {money(t.shortfall)} {tl(lang, 'mc_of')} {money(t.cost)}
                  </div>
                )}
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 15, color, lineHeight: 1 }} aria-hidden="true">
                  {STATUS_ICON[t.status]}
                </div>
                <div style={{ fontSize: 10, color, fontWeight: 500, marginTop: 3 }}>
                  {tl(lang, `status_${t.status === 'not_applicable' ? 'na' : t.status}`)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 11, color: 'var(--ink-secondary)', lineHeight: 1.7, marginTop: 12 }}>
        {tl(lang, 'mc_note')}
      </div>
    </div>
  );
}
