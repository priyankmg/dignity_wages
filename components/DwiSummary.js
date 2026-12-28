// Plain-language summary under the dignity ledger.

import { summaryForLang } from '../lib/confidenceSummary';
import { tl } from '../lib/i18n';

export default function DwiSummary({ result, lang = 'en' }) {
  if (!result?.dwi || !result?.confidence) return null;

  const overall = result.confidence.overall || 'medium';
  const text = summaryForLang(result, lang);
  const confKey = { high: 'conf_high', medium: 'conf_medium', low: 'conf_low' }[overall] || 'conf_medium';

  return (
    <section className="result-note dwi-summary" aria-labelledby="dwi-summary-heading">
      <div className="eyebrow" id="dwi-summary-heading">
        {tl(lang, 'summary_heading')} · {tl(lang, confKey)}
      </div>
      <p>{text}</p>
    </section>
  );
}
