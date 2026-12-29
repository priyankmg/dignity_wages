// GET /api/towns?state=Karnataka&q=ud — type-ahead for towns outside the picker list.

import { searchStoredTowns } from '../../lib/townTable.js';
import { STATES_IN } from '../../lib/locations.js';

const STATES = new Set(STATES_IN.map((s) => s.value));

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { state, q } = req.query;
  // Delhi (NCT) is priced as one city.
  if (typeof q !== 'string' || !STATES.has(state) || state === 'Delhi') return res.status(200).json({ towns: [] });
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).json({ towns: searchStoredTowns(state, q.slice(0, 60)) });
}
