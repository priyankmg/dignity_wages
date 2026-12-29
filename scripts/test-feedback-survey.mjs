// scripts/test-feedback-survey.mjs
// Structured Disagree survey sanitizer: figures, optional rupees, situation,
// and device location only after opt-in. IP is never part of the payload.

import fs from 'fs';
import {
  parseDisagreeFigures,
  parseFeedbackSurvey,
  parseRespondentSituation,
} from '../lib/feedbackSurvey.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(parseDisagreeFigures(['dlc', 'prevailing', 'dlc']).join(',') === 'dlc,prevailing', 'keeps unique selected figures');
assert(parseDisagreeFigures(['unsure', 'dlc']).join(',') === 'unsure', 'unsure is exclusive');
assert(parseDisagreeFigures('legal_min,bogus').join(',') === 'legal_min', 'drops unknown keys');
assert(parseRespondentSituation('live_or_work_here') === 'live_or_work_here', 'accepts live/work');
assert(parseRespondentSituation('gps') === null, 'rejects unknown situation');

const disagree = parseFeedbackSurvey({
  thumbs: 'down',
  disagree_figures: ['dlc', 'legal_min'],
  shown_dlc: 22000,
  shown_legal_min: 13500,
  shown_prevailing: 18000,
  suggested_dlc: '25,000',
  suggested_legal_min: '',
  suggested_prevailing: 99999,
  reported_rent: '6,500',
  respondent_situation: 'checking_for_someone_else',
  employment_type: 'wage_employed',
  device_location_opt_in: false,
  device_lat: 28.61,
  device_lon: 77.21,
  device_city: 'Delhi',
});

assert(disagree.disagree_figures === 'dlc,legal_min', 'stores selected figures');
assert(disagree.suggested_dlc === 25000, 'parses optional rupee replacement');
assert(disagree.suggested_legal_min === null, 'blank replacement stays empty');
assert(disagree.suggested_prevailing === null, 'ignores rupees for figures not selected');
assert(disagree.reported_rent === 6500, 'stores the reported rent');
assert(parseFeedbackSurvey({ thumbs: 'down', reported_rent: 65 }).reported_rent === null, 'drops an impossible rent');
assert(parseFeedbackSurvey({ thumbs: 'up', reported_rent: 6500 }).reported_rent === null, 'Agree stores no rent');
assert(disagree.shown_dlc === 22000 && disagree.shown_legal_min === 13500 && disagree.shown_prevailing === 18000, 'stores shown figures');
assert(disagree.respondent_situation === 'checking_for_someone_else', 'stores situation');
assert(disagree.device_lat === null && disagree.device_city === null, 'drops device location without opt-in');

const opted = parseFeedbackSurvey({
  thumbs: 'down',
  disagree_figures: ['unsure'],
  shown_dlc: 1,
  shown_legal_min: 2,
  shown_prevailing: 3,
  device_location_opt_in: true,
  device_lat: 28.6139,
  device_lon: 77.209,
  device_city: 'New Delhi',
  device_state: 'Delhi',
});
assert(opted.disagree_figures === 'unsure', 'stores unsure');
assert(opted.device_location_opt_in === true, 'records opt-in');
assert(opted.device_lat === 28.61 && opted.device_lon === 77.21, 'stores opted-in coords rounded to two decimals');
assert(opted.device_city === 'New Delhi', 'stores device city separately');

const agree = parseFeedbackSurvey({
  thumbs: 'up',
  disagree_figures: ['dlc'],
  suggested_dlc: 1000,
  respondent_situation: 'live_or_work_here',
  device_location_opt_in: true,
  device_lat: 12.97,
  device_lon: 77.59,
});
assert(agree.disagree_figures === null, 'Agree ignores survey figures');
assert(agree.suggested_dlc === null, 'Agree ignores replacement rupees');
assert(agree.device_lat === null, 'Agree does not store device GPS');

const api = fs.readFileSync(new URL('../pages/api/feedback.js', import.meta.url), 'utf8');
assert(!/ip_address/.test(api), 'feedback API still omits ip_address');
assert(/shown_dlc/.test(api) && /device_location_opt_in/.test(api), 'feedback API writes survey columns');
assert(/column .* does not exist/.test(api), 'feedback API still tolerates missing columns');

console.log('feedback survey checks passed');
