// Needs vs wants, and where savings sit relative to the dignity basket.

import CategoryIcon from './CategoryIcon';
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
    <section className="result-note">
      <div className="eyebrow">{tl(lang, 'sav_heading')}</div>
      <p>{tl(lang, 'sav_sub')}</p>
      <p>{modeBody}</p>
      {advice.recommendedSave > 0 && (
        <p>
          <strong>{tl(lang, 'sav_saveLabel')}</strong>{' '}
          {money(advice.recommendedSave)} {tl(lang, 'sav_perMonth')}
        </p>
      )}
      <table className="ledger-table">
        <tbody>
          {advice.items.map((i) => {
            const isWant = i.kind === 'want';
            return (
              <tr key={i.cat}>
                <td>
                  <span className="ledger-category">
                    <CategoryIcon category={i.cat} />
                    {tl(lang, 'cat_' + i.cat)}
                  </span>
                </td>
                <td className="numeric">{isWant ? tl(lang, 'sav_want') : tl(lang, 'sav_need')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {advice.savingsEligible && advice.wantItems.length > 0 && (
        <p className="source-note">{tl(lang, 'sav_wantHint').replace('{n}', money(advice.convertToSave))}</p>
      )}
      <p className="source-note">{tl(lang, 'sav_buffer')}</p>
    </section>
  );
}
