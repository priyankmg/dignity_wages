// pages/api/contact.js
// Contact form handler.
// 1. Always persist to dwi_contact_messages (Neon) when DATABASE_URL is set.
// 2. Best-effort email to CONTACT_TO_EMAIL (default: mg.priyank@gmail.com)
//    via Resend when RESEND_API_KEY is configured.
//
// Vercel env (optional for email):
//   RESEND_API_KEY=re_...
//   CONTACT_TO_EMAIL=mg.priyank@gmail.com
//   CONTACT_FROM_EMAIL=Dignity Wage Index <onboarding@resend.dev>  (or your verified domain)

import { getClientIp, resolveRequestGeo, parseBrowser, isMobileUserAgent } from '../../lib/geo';

const DEFAULT_TO = 'mg.priyank@gmail.com';

function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
}

async function sendEmailViaResend({ to, from, replyTo, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, error: 'RESEND_API_KEY not configured' };

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: from || 'Dignity Wage Index <onboarding@resend.dev>',
      to: [to],
      reply_to: replyTo,
      subject,
      text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    return { sent: false, error: `Resend ${res.status}: ${body.slice(0, 300)}` };
  }
  return { sent: true, error: null };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { name, email, subject, message, lang } = req.body || {};
  const nameVal = String(name || '').trim().slice(0, 120);
  const emailVal = String(email || '').trim().slice(0, 200);
  const subjectVal = String(subject || '').trim().slice(0, 200) || null;
  const messageVal = String(message || '').trim().slice(0, 5000);
  const ALLOWED_LANGS = new Set(['en', 'hi', 'bn', 'mr', 'te', 'ta', 'gu', 'kn']);
  const langVal = ALLOWED_LANGS.has(lang) ? lang : 'en';

  if (!nameVal || !emailVal || !messageVal) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  if (!isValidEmail(emailVal)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  const ip = getClientIp(req);
  const user_agent = req.headers['user-agent'] || null;
  const browser = parseBrowser(user_agent);
  const is_mobile = isMobileUserAgent(user_agent);
  const geo = await resolveRequestGeo(req);

  const to = process.env.CONTACT_TO_EMAIL || DEFAULT_TO;
  const mailSubject = subjectVal
    ? `[Dignity Wage Index] ${subjectVal}`
    : `[Dignity Wage Index] Message from ${nameVal}`;
  const mailText = [
    `Name: ${nameVal}`,
    `Email: ${emailVal}`,
    subjectVal ? `Subject: ${subjectVal}` : null,
    `Language: ${langVal}`,
    '',
    messageVal,
    '',
    '---',
    `IP: ${ip || 'n/a'}`,
    `Location: ${[geo.ip_city, geo.ip_region, geo.ip_country].filter(Boolean).join(', ') || 'n/a'}`,
    `Browser: ${browser || 'n/a'}${is_mobile ? ' (mobile)' : ''}`,
  ].filter((line) => line !== null).join('\n');

  let emailSent = false;
  let emailError = null;
  try {
    const result = await sendEmailViaResend({
      to,
      from: process.env.CONTACT_FROM_EMAIL || undefined,
      replyTo: emailVal,
      subject: mailSubject,
      text: mailText,
    });
    emailSent = result.sent;
    emailError = result.error;
  } catch (err) {
    emailSent = false;
    emailError = err.message || 'email send failed';
  }

  // Always persist when DB is available — even if email failed or is not configured.
  if (process.env.DATABASE_URL) {
    try {
      const { neon } = await import('@neondatabase/serverless');
      const sql = neon(process.env.DATABASE_URL);
      await sql`
        INSERT INTO dwi_contact_messages
          (name, email, subject, message, lang,
           ip_address, ip_country, ip_region, ip_city,
           user_agent, browser, is_mobile, email_sent, email_error)
        VALUES
          (${nameVal}, ${emailVal}, ${subjectVal}, ${messageVal}, ${langVal},
           ${ip}, ${geo.ip_country ?? null}, ${geo.ip_region ?? null}, ${geo.ip_city ?? null},
           ${user_agent}, ${browser}, ${is_mobile}, ${emailSent}, ${emailError})
      `;
    } catch (err) {
      console.error('contact DB error:', err.message);
      // If email already went out, still return ok; otherwise fail.
      if (!emailSent) {
        return res.status(500).json({ error: 'Could not save your message. Please try again.' });
      }
    }
  } else if (!emailSent) {
    // No DB and no email — cannot deliver
    return res.status(503).json({ error: 'Contact storage is not configured.' });
  }

  return res.status(200).json({
    ok: true,
    email_sent: emailSent,
    // Do not expose internal email errors to the client
  });
}
