// pages/contact.js
import { useState } from "react";
import Head from "next/head";
import EditorialLayout from "../components/EditorialLayout";
import { useLanguage } from "../components/LanguageProvider";
import { tl } from "../lib/i18n";

export default function Contact() {
  const { lang } = useLanguage();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = name.trim() && email.trim() && message.trim() && !loading && !done;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim() || null,
          message: message.trim(),
          lang,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || tl(lang, 'contact_error'));
      setDone(true);
    } catch (err) {
      setError(err.message || tl(lang, 'contact_error'));
    } finally {
      setLoading(false);
    }
  };

  const sections = [
    { id: "contact-message", label: tl(lang, "contact_message") },
    { id: "contact-privacy", label: lang === "en" ? "Privacy" : tl(lang, "nav_disclaimer") },
  ];

  return (
    <>
      <Head>
        <title>{tl(lang, "contact_pageTitle")}</title>
        <meta name="description" content={tl(lang, "contact_heroDesc")} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <EditorialLayout
        lang={lang}
        eyebrow={tl(lang, "contact_heroLabel")}
        title={tl(lang, "contact_heroH1")}
        description={tl(lang, "contact_heroDesc")}
        sections={sections}
      >
        <section className="editorial-section" id="contact-message">
          {done ? (
            <div className="summary-callout" role="status">
              <h2>{tl(lang, "contact_thanks").split("!")[0]}</h2>
              <p>{tl(lang, "contact_thanks")}</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="contact-form">
              <div>
                <label className="field-label" htmlFor="contact-name">{tl(lang, "contact_name")} *</label>
                <input
                  id="contact-name"
                  className="field-control"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={120}
                  autoComplete="name"
                  placeholder={tl(lang, "contact_name")}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="contact-email">{tl(lang, "contact_email")} *</label>
                <input
                  id="contact-email"
                  className="field-control"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={200}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="contact-subject">{tl(lang, "contact_subject")}</label>
                <input
                  id="contact-subject"
                  className="field-control"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={200}
                  placeholder={tl(lang, "contact_subject")}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="contact-body">{tl(lang, "contact_message")} *</label>
                <textarea
                  id="contact-body"
                  className="field-control"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={6}
                  maxLength={5000}
                  placeholder={tl(lang, "contact_message")}
                />
              </div>

              {error && <div className="form-error" role="alert">{error}</div>}

              <button type="submit" disabled={!canSubmit} className="btn btn-primary contact-submit">
                {loading ? tl(lang, "contact_sending") : tl(lang, "contact_send")}
              </button>
            </form>
          )}
        </section>

        <section className="editorial-section" id="contact-privacy">
          <p className="data-callout">{tl(lang, "contact_privacy")}</p>
        </section>
      </EditorialLayout>
    </>
  );
}
