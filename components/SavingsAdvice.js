// Needs vs wants, and where savings sit relative to the dignity basket.

import { CATEGORY_META } from '../lib/maslowTiers';
import { tl } from '../lib/i18n';

export default function SavingsAdvice({ advice, fmt, sym = '₹', lang = 'en' }) {
  if (!advice) return null;
  const money = (v) => `${sym}${fmt ? fmt(v) : v}`;

  const modeBody = {
    ends_meet: tl(lang, 'sav_endsMeet'),
    surplus_to_savings: tl(lang, 'sav_surplus').replace('{n}', money(advice.wageSurplus)),
    wants_to_savings: tl(lang, 'sav_convert').replace('{n}', money(advice.convertToSave)),
    both: tl(lang, 'sav_both')
      .replace('{surplus}', money(advice.wageSurplus))
      .replace('{wants}', money(advice.convertToSave)),
  }[advice.mode] || tl(lang, 'sav_endsMeet');

  return (
    <div style={{
      background: '#fff', border: '1px solid rgba(15,35,54,0.1)',
      borderRadius: 14, padding: '20px 24px', marginTop: 20,
    }}>
      <div style={{ fontWeight: 600, fontSize: 14, color: '#0F2336', marginBottom: 4 }}>
        {tl(lang, 'sav_heading')}
      </div>
      <div style={{ fontSize: 12, color: '#6B7F90', lineHeight: 1.7, marginBottom: 14 }}>
        {tl(lang, 'sav_sub')}
      </div>

      <p style={{ fontSize: 13, color: '#4A6178', lineHeight: 1.75, margin: '0 0 14px' }}>
        {modeBody}
      </p>

      {advice.recommendedSave > 0 && (
        <div style={{
          padding: '10px 14px', borderRadius: 10, marginBottom: 14,
          background: '#F0F9F6', borderLeft: '3px solid #0E7C69',
        }}>
          <div style={{ fontSize: 11, color: '#6B7F90', marginBottom: 3 }}>
            {tl(lang, 'sav_saveLabel')}
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#0A5C4D', fontFamily: "'DM Serif Display',serif" }}>
            {money(advice.recommendedSave)}
            <span style={{ fontSize: 12, fontWeight: 500, color: '#0E7C69', marginLeft: 6 }}>
              {tl(lang, 'sav_perMonth')}
            </span>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {advice.items.map((i) => {
          const isWant = i.kind === 'want';
          return (
            <span key={i.cat} style={{
              fontSize: 11, padding: '4px 10px', borderRadius: 12,
              display: 'inline-flex', alignItems: 'center', gap: 5,
              background: isWant ? '#FFF8EC' : '#EEF6FF',
              color: isWant ? '#8A5600' : '#0C447C',
              border: `1px solid ${isWant ? '#F0C07055' : '#B5D4F455'}`,
            }}>
              <span>{CATEGORY_META[i.cat]?.icon || ''}</span>
              <span>{tl(lang, 'cat_' + i.cat)}</span>
              <span style={{
                fontSize: 9, fontWeight: 700, letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: isWant ? '#C47E17' : '#1A4F7A',
              }}>
                {isWant ? tl(lang, 'sav_want') : tl(lang, 'sav_need')}
              </span>
            </span>
          );
        })}
      </div>

      {advice.savingsEligible && advice.wantItems.length > 0 && (
        <div style={{ fontSize: 12, color: '#4A6178', lineHeight: 1.7, marginBottom: 8 }}>
          {tl(lang, 'sav_wantHint').replace('{n}', money(advice.convertToSave))}
        </div>
      )}

      <div style={{ fontSize: 11, color: '#6B7F90', lineHeight: 1.7 }}>
        {tl(lang, 'sav_buffer')}
      </div>
    </div>
  );
}
