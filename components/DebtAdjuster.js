// components/DebtAdjuster.js
// Monthly debt servicing, entered by the worker, applied as a prior claim on
// income before the Maslow coverage walk.
//
// WHY THIS IS CLIENT-SIDE ONLY
// The amount a person owes is sensitive financial information about an
// identifiable individual. It is never POSTed, never logged, never written to
// the audit table. Coverage is recomputed in the browser from figures the
// server already returned. Nothing about a user's debt leaves their device.
//
// WHY MONTHLY REPAYMENT, NOT OUTSTANDING PRINCIPAL
// A worker knows what they hand over each month. They rarely know the
// principal, and almost never the effective rate. Asking for the repayment
// removes the need for any interest-rate or tenure assumption on the user's
// own figure — those are only needed to derive a default.
//
// WHY DEBT IS NOT IN THE BASKET
// Debt servicing reduces what income can fund; it does not raise what dignity
// costs. Adding it to the basket would make the dignity wage rise with a
// worker's borrowing history, which is the wrong claim. The DWI figure above
// is deliberately unaffected by anything entered here.

import { useState, useMemo } from 'react';
import { computeTierCoverage } from '../lib/maslowTiers';
import MaslowCoverage from './MaslowCoverage';

// TODO(debt-defaults): seed from AIDIS 2019 (NSS 77th round) Report 588 once
// the rate-of-interest tables are pulled from microdata.gov.in catalog 156.
// Keyed by region × employment_type, since urban self-employed households
// carry materially more debt than wage households (₹1,79,765 vs ₹99,353 AOD).
// Returns null until sourced — no placeholder values.
export function defaultDebtService(/* region, employmentType */) {
  return null;
}

export default function DebtAdjuster({ result, fmt, sym = '₹', lang = 'en' }) {
  const hi = lang === 'hi';
  const seeded = defaultDebtService(result?.input?.region, result?.employmentType);

  const [draft, setDraft] = useState(seeded == null ? '' : String(seeded));
  const [applied, setApplied] = useState(seeded ?? 0);

  const { costs, totalRaw, workers, income } = useMemo(() => {
    const { totalWithBuffer, ...rest } = result?.costBasket ?? {};
    return {
      costs: rest,
      totalRaw: Object.values(rest).reduce((a, b) => a + b, 0),
      workers: result?.householdNorm?.workersPerHousehold ?? 1,
      income: result?.wages?.realWageP50 ?? 0,
    };
  }, [result]);

  const coverage = useMemo(() => computeTierCoverage({
    costs, totalRaw, workersPerHousehold: workers,
    availableIncome: income, deductions: applied,
  }), [costs, totalRaw, workers, income, applied]);

  const baseline = useMemo(() => computeTierCoverage({
    costs, totalRaw, workersPerHousehold: workers,
    availableIncome: income, deductions: 0,
  }), [costs, totalRaw, workers, income]);

  const parsed = Number(String(draft).replace(/[^\d.]/g, ''));
  const valid = draft === '' || (Number.isFinite(parsed) && parsed >= 0);
  const dirty = valid && (draft === '' ? 0 : Math.round(parsed)) !== applied;
  const exceedsIncome = applied > 0 && applied >= income;
  const levelsLost = baseline.levelReached - coverage.levelReached;

  const apply = () => { if (valid) setApplied(draft === '' ? 0 : Math.round(parsed)); };

  return (
    <div>
      <div style={{
        background: '#F7F9FB', border: '1px solid rgba(15,35,54,0.1)',
        borderRadius: 10, padding: '14px 16px', marginBottom: 16,
      }}>
        <label htmlFor="debt-input" style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0F2336', marginBottom: 4 }}>
          {hi ? 'हर महीने कर्ज़ की किस्त' : 'Loan repayments each month'}
        </label>
        <div style={{ fontSize: 11, color: '#6B7F90', lineHeight: 1.6, marginBottom: 10 }}>
          {hi
            ? 'यदि आप किसी बैंक, साहूकार, स्वयं सहायता समूह या रिश्तेदार को हर महीने कुछ चुकाते हैं, तो वह राशि यहाँ लिखें। यह जानकारी आपके फ़ोन पर ही रहती है — कहीं भेजी या सहेजी नहीं जाती।'
            : 'If you repay a bank, moneylender, self-help group or relative each month, enter that amount. This stays on your phone — it is not sent or saved anywhere.'}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: `1px solid ${valid ? 'rgba(15,35,54,0.18)' : '#B33A2A'}`, borderRadius: 8, padding: '0 10px' }}>
            <span style={{ fontSize: 13, color: '#6B7F90' }}>{sym}</span>
            <input
              id="debt-input"
              type="text"
              inputMode="numeric"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') apply(); }}
              placeholder="0"
              aria-label={hi ? 'हर महीने कर्ज़ की किस्त' : 'Monthly loan repayment'}
              style={{
                border: 'none', outline: 'none', padding: '9px 6px',
                fontSize: 14, width: 110, color: '#0F2336', background: 'transparent',
              }}
            />
            <span style={{ fontSize: 11, color: '#6B7F90' }}>{hi ? '/माह' : '/month'}</span>
          </div>

          <button
            type="button"
            onClick={apply}
            disabled={!dirty}
            style={{
              padding: '9px 16px', borderRadius: 8, fontSize: 13, fontWeight: 500,
              border: 'none', cursor: dirty ? 'pointer' : 'default',
              background: dirty ? '#0F2336' : '#E4EAF0',
              color: dirty ? '#fff' : '#9AAABA',
              transition: 'background 0.2s ease',
            }}
          >
            {hi ? 'परिणाम अपडेट करें' : 'Update results'}
          </button>

          {applied > 0 && (
            <button
              type="button"
              onClick={() => { setDraft(''); setApplied(0); }}
              style={{
                padding: '9px 12px', borderRadius: 8, fontSize: 12,
                border: '1px solid rgba(15,35,54,0.15)', background: '#fff',
                color: '#4A6178', cursor: 'pointer',
              }}
            >
              {hi ? 'हटाएँ' : 'Clear'}
            </button>
          )}
        </div>

        {!valid && (
          <div style={{ fontSize: 11, color: '#B33A2A', marginTop: 8 }}>
            {hi ? 'कृपया एक संख्या लिखें।' : 'Please enter a number.'}
          </div>
        )}

        {seeded == null && (
          <div style={{ fontSize: 10, color: '#9AAABA', marginTop: 8, lineHeight: 1.6 }}>
            {hi
              ? 'कोई अनुमानित डिफ़ॉल्ट नहीं दिखाया गया — यह आँकड़ा अभी उपलब्ध नहीं है।'
              : 'No estimated default is shown — that figure is not yet sourced.'}
          </div>
        )}
      </div>

      {applied > 0 && (
        <div style={{
          background: levelsLost > 0 ? '#FEF2F0' : '#F7F9FB',
          border: `1px solid ${levelsLost > 0 ? '#B33A2A33' : 'rgba(15,35,54,0.1)'}`,
          borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 12,
          color: '#0F2336', lineHeight: 1.8,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: '#4A6178' }}>{hi ? 'मासिक आय' : 'Monthly income'}</span>
            <span>{sym}{fmt(coverage.incomeConsidered)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: '#4A6178' }}>{hi ? 'कर्ज़ की किस्त' : 'Less loan repayments'}</span>
            <span style={{ color: '#B33A2A' }}>− {sym}{fmt(coverage.deductions)}</span>
          </div>
          <div style={{
            display: 'flex', justifyContent: 'space-between', gap: 12,
            borderTop: '1px solid rgba(15,35,54,0.1)', marginTop: 6, paddingTop: 6, fontWeight: 600,
          }}>
            <span>{hi ? 'ज़रूरतों के लिए बचा' : 'Left for needs'}</span>
            <span>{sym}{fmt(coverage.incomeAfterDeductions)}</span>
          </div>

          {levelsLost > 0 && (
            <div style={{ marginTop: 10, color: '#B33A2A', fontSize: 11 }}>
              {hi
                ? `कर्ज़ चुकाने से आप ${levelsLost} स्तर नीचे आ जाते हैं — कर्ज़ के बिना स्तर ${baseline.levelReached} तक पहुँचते।`
                : `Repayments cost you ${levelsLost} level${levelsLost > 1 ? 's' : ''} — without them this wage would reach Level ${baseline.levelReached}.`}
            </div>
          )}

          {exceedsIncome && (
            <div style={{ marginTop: 10, color: '#B33A2A', fontSize: 11 }}>
              {hi
                ? 'दर्ज की गई राशि आपकी मासिक आय के बराबर या उससे अधिक है। कृपया जाँच लें।'
                : 'The amount entered is at or above the monthly wage for this work. Worth double-checking.'}
            </div>
          )}
        </div>
      )}

      <MaslowCoverage coverage={coverage} fmt={fmt} sym={sym} lang={lang} />
    </div>
  );
}
