// pages/api/feedback.js
// Stores user feedback (thumbs + optional comment) for a DWI result.
// Associated with the query that produced it (industry, region, family_size, dwi_monthly).

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { session_id, thumbs, comment, industry, region, family_size, dwi_monthly } = req.body || {};

  if (!thumbs && !comment?.trim()) {
    return res.status(400).json({ error: 'Provide thumbs rating or a comment.' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(200).json({ ok: true, source: 'no-db' });
  }

  try {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);

    await sql`
      INSERT INTO dwi_feedback
        (session_id, thumbs, comment, industry, region, family_size, dwi_monthly)
      VALUES
        (${session_id ?? null}, ${thumbs ?? null}, ${comment?.trim() ?? null},
         ${industry ?? null}, ${region ?? null},
         ${family_size ? parseInt(family_size) : null},
         ${dwi_monthly ? parseInt(dwi_monthly) : null})
    `;

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('feedback error:', err.message);
    return res.status(500).json({ error: 'Could not save feedback.' });
  }
}
