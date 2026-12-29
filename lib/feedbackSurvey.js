// lib/feedbackSurvey.js
// Sanitize structured Disagree survey fields. Responses are review signals,
// not automatic model corrections.

export const DISAGREE_FIGURES = ['dlc', 'legal_min', 'prevailing', 'unsure'];
export const RESPONDENT_SITUATIONS = ['live_or_work_here', 'checking_for_someone_else'];

const FIGURE_SET = new Set(DISAGREE_FIGURES);
const SITUATION_SET = new Set(RESPONDENT_SITUATIONS);
const MAX_RUPEES = 10_000_000;
// Monthly rent for a one-room home: outside this range it is a typing slip.
const RENT_RANGE = { min: 300, max: 200_000 };

function asInt(value, { min = 0, max = MAX_RUPEES } = {}) {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function asCoord(value, min, max) {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  // Two decimals (about 1 km): enough to show the town, not the building.
  return Math.round(n * 1e2) / 1e2;
}

function asLabel(value, max = 100) {
  if (value == null) return null;
  const s = String(value).trim();
  if (!s) return null;
  return s.slice(0, max);
}

export function parseDisagreeFigures(raw) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : [];
  const picked = [];
  for (const item of list) {
    const key = String(item || '').trim();
    if (FIGURE_SET.has(key) && !picked.includes(key)) picked.push(key);
  }
  if (picked.includes('unsure')) return ['unsure'];
  return picked;
}

export function parseRespondentSituation(raw) {
  const key = String(raw || '').trim();
  return SITUATION_SET.has(key) ? key : null;
}

/**
 * Normalize survey + shown-figure fields from a feedback POST body.
 * Device coordinates are kept only when the user opted in.
 */
export function parseFeedbackSurvey(body = {}) {
  const thumbs = body.thumbs === 'up' || body.thumbs === 'down' ? body.thumbs : null;
  const isDisagree = thumbs === 'down';
  const figures = isDisagree ? parseDisagreeFigures(body.disagree_figures) : [];
  const selected = new Set(figures);

  const shown_dlc = asInt(body.shown_dlc ?? body.dwi_monthly);
  const shown_legal_min = asInt(body.shown_legal_min);
  const shown_prevailing = asInt(body.shown_prevailing);

  const suggested_dlc = isDisagree && selected.has('dlc') ? asInt(body.suggested_dlc) : null;
  const suggested_legal_min = isDisagree && selected.has('legal_min') ? asInt(body.suggested_legal_min) : null;
  const suggested_prevailing = isDisagree && selected.has('prevailing') ? asInt(body.suggested_prevailing) : null;

  const optIn = isDisagree && body.device_location_opt_in === true;
  const device_lat = optIn ? asCoord(body.device_lat, -90, 90) : null;
  const device_lon = optIn ? asCoord(body.device_lon, -180, 180) : null;
  const hasDeviceFix = optIn && device_lat != null && device_lon != null;

  return {
    thumbs,
    employment_type: asLabel(body.employment_type, 40),
    disagree_figures: figures.length ? figures.join(',') : null,
    shown_dlc: isDisagree ? shown_dlc : asInt(body.shown_dlc),
    shown_legal_min: isDisagree ? shown_legal_min : asInt(body.shown_legal_min),
    shown_prevailing: isDisagree ? shown_prevailing : asInt(body.shown_prevailing),
    suggested_dlc,
    suggested_legal_min,
    suggested_prevailing,
    reported_rent: isDisagree ? asInt(body.reported_rent, RENT_RANGE) : null,
    respondent_situation: isDisagree ? parseRespondentSituation(body.respondent_situation) : null,
    device_location_opt_in: isDisagree ? optIn : false,
    device_lat: hasDeviceFix ? device_lat : null,
    device_lon: hasDeviceFix ? device_lon : null,
    device_city: hasDeviceFix ? asLabel(body.device_city) : null,
    device_region: hasDeviceFix ? asLabel(body.device_region) : null,
    device_state: hasDeviceFix ? asLabel(body.device_state) : null,
  };
}
