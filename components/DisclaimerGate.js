// components/DisclaimerGate.js
// Site-wide gate: mandatory scroll-and-acknowledge disclaimer modal.
// - Shows once per browser session (sessionStorage — not long-lived cache)
// - Full disclaimer text scrolls inside the modal
// - "I Understand" enables only after scrolling to the bottom
// - Cannot dismiss by clicking outside
// - Agree → sessionStorage + DB log → home
// - Deny → blocked screen + DB log

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import {
  DISCLAIMER,
  DISCLAIMER_VERSION,
  DISCLAIMER_LS_KEY,
  DISCLAIMER_LS_KEY_LEGACY,
} from "../lib/disclaimer";
import { useLanguage } from "./LanguageProvider";
import LangSelect from "./LangSelect";
import { tl } from "../lib/i18n";

function readAck() {
  if (typeof window === "undefined") return null;
  try {
    // Migrate away from old persistent localStorage acks
    try { localStorage.removeItem(DISCLAIMER_LS_KEY); } catch {}
    try { localStorage.removeItem(DISCLAIMER_LS_KEY_LEGACY); } catch {}

    let raw = sessionStorage.getItem(DISCLAIMER_LS_KEY);
    if (!raw) {
      const legacy = sessionStorage.getItem(DISCLAIMER_LS_KEY_LEGACY);
      if (legacy) {
        sessionStorage.setItem(DISCLAIMER_LS_KEY, legacy);
        sessionStorage.removeItem(DISCLAIMER_LS_KEY_LEGACY);
        raw = legacy;
      }
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.status || parsed.version !== DISCLAIMER_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeAck(status) {
  const payload = {
    status,
    version: DISCLAIMER_VERSION,
    at: new Date().toISOString(),
  };
  sessionStorage.setItem(DISCLAIMER_LS_KEY, JSON.stringify(payload));
  return payload;
}

function clearAck() {
  try { sessionStorage.removeItem(DISCLAIMER_LS_KEY); } catch {}
  try { sessionStorage.removeItem(DISCLAIMER_LS_KEY_LEGACY); } catch {}
  try { localStorage.removeItem(DISCLAIMER_LS_KEY); } catch {}
  try { localStorage.removeItem(DISCLAIMER_LS_KEY_LEGACY); } catch {}
}

function getSessionId() {
  try {
    let sid = sessionStorage.getItem("dwi_session_id");
    if (!sid) {
      sid = (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("dwi_session_id", sid);
    }
    return sid;
  } catch {
    return null;
  }
}

async function logAck(acknowledgement, lang) {
  try {
    await fetch("/api/disclaimer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        acknowledgement,
        lang,
        session_id: getSessionId(),
        disclaimer_version: DISCLAIMER_VERSION,
      }),
      keepalive: true,
    });
  } catch {
    // ignore — UI must proceed even if logging fails
  }
}

function BlockedScreen({ copy, onReconsider }) {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--ink-primary)", padding: 24, fontFamily: "var(--font-serif)",
    }}>
      <div style={{
        maxWidth: 440, width: "100%", background: "var(--bg-paper)", borderRadius: 2,
        padding: "36px 28px", textAlign: "center", boxShadow: "none",
      }}>
        <h1 style={{
          fontFamily: "var(--font-serif)", fontSize: 24, color: "var(--ink-primary)",
          fontWeight: 400, margin: "0 0 12px", lineHeight: 1.3,
        }}>
          {copy.blockedTitle}
        </h1>
        <p style={{ fontSize: 14, color: "var(--ink-secondary)", lineHeight: 1.7, margin: "0 0 22px" }}>
          {copy.blockedBody}
        </p>
        <button
          type="button"
          onClick={onReconsider}
          style={{
            padding: "11px 20px", borderRadius: 2, border: "1px solid var(--ink-primary)",
            background: "var(--bg-paper)", color: "var(--ink-primary)", fontSize: 14, fontWeight: 600,
            cursor: "pointer", fontFamily: "inherit",
          }}
        >
          {copy.reconsider}
        </button>
      </div>
    </div>
  );
}

function DisclaimerModal({ lang, setLang, onAccept, onDeny }) {
  const copy = DISCLAIMER[lang] || DISCLAIMER.en;
  const scrollRef = useRef(null);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
    if (atEnd) setScrolledToEnd(true);
  };

  useEffect(() => {
    setScrolledToEnd(false);
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el && el.scrollHeight <= el.clientHeight + 8) setScrolledToEnd(true);
    });
  }, [lang]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="disclaimer-title"
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(45,48,46,0.72)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 16,
        fontFamily: "var(--font-serif)",
      }}
    >
      <div
        style={{
          width: "100%", maxWidth: 560, maxHeight: "min(90vh, 720px)",
          background: "var(--bg-paper)", borderRadius: 2, display: "flex", flexDirection: "column",
          boxShadow: "none", overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: "18px 22px 12px", borderBottom: "1px solid var(--rule-hairline)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <h2 id="disclaimer-title" style={{
              fontFamily: "var(--font-serif)", fontSize: 22, color: "var(--ink-primary)",
              fontWeight: 400, margin: 0,
            }}>
              {copy.modalTitle}
            </h2>
            <div style={{ flexShrink: 0 }} aria-label={copy.langLabel || tl(lang, "nav_langLabel")}>
              <LangSelect lang={lang} setLang={setLang} variant="modal" />
            </div>
          </div>
          <p style={{ fontSize: 13, color: "var(--ink-secondary)", lineHeight: 1.65, margin: 0, whiteSpace: "pre-line" }}>
            {copy.modalIntro}
          </p>
        </div>

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          style={{
            flex: 1, overflowY: "auto", padding: "16px 22px",
            background: "var(--bg-paper)", minHeight: 200,
          }}
        >
          {copy.sections.map((s) => (
            <div key={s.h} style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-primary)", margin: "0 0 6px" }}>{s.h}</h3>
              <p style={{ fontSize: 12.5, color: "var(--ink-secondary)", lineHeight: 1.7, margin: 0, whiteSpace: "pre-line" }}>{s.p}</p>
            </div>
          ))}
        </div>

        <div style={{ padding: "14px 22px 18px", borderTop: "1px solid var(--rule-hairline)", background: "var(--bg-paper)" }}>
          {!scrolledToEnd && (
            <div style={{ fontSize: 12, color: "var(--accent-terracotta)", marginBottom: 10 }}>{copy.scrollHint}</div>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={!scrolledToEnd}
              onClick={onAccept}
              style={{
                flex: 1, minWidth: 140, padding: "12px 16px", borderRadius: 2, border: "none",
                background: scrolledToEnd ? "var(--ink-primary)" : "#8A877D",
                color: "#fff", fontSize: 14, fontWeight: 600,
                cursor: scrolledToEnd ? "pointer" : "not-allowed", fontFamily: "inherit",
              }}
            >
              {copy.agree}
            </button>
            <button
              type="button"
              onClick={onDeny}
              style={{
                flex: 1, minWidth: 140, padding: "12px 16px", borderRadius: 2,
                border: "1px solid var(--rule-hairline)", background: "var(--bg-paper)",
                color: "var(--ink-secondary)", fontSize: 14, fontWeight: 500,
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              {copy.deny}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DisclaimerGate({ children }) {
  const router = useRouter();
  const { lang, setLang } = useLanguage();
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState(null); // null | 'accepted' | 'denied'

  useEffect(() => {
    const ack = readAck();
    if (ack?.status === "accepted" || ack?.status === "denied") setStatus(ack.status);
    setReady(true);
  }, []);

  const handleAccept = async () => {
    writeAck("accepted");
    setStatus("accepted");
    await logAck("accepted", lang);
    if (router.pathname !== "/") {
      router.replace("/");
    }
  };

  const handleDeny = async () => {
    writeAck("denied");
    setStatus("denied");
    await logAck("denied", lang);
  };

  const handleReconsider = () => {
    clearAck();
    setStatus(null);
  };

  if (!ready) {
    return <div style={{ minHeight: "100vh", background: "var(--ink-primary)" }} />;
  }

  if (status === "denied") {
    return (
      <BlockedScreen
        copy={DISCLAIMER[lang] || DISCLAIMER.en}
        onReconsider={handleReconsider}
      />
    );
  }

  if (status === "accepted") {
    return <>{children}</>;
  }

  return (
    <>
      <div style={{ minHeight: "100vh", background: "var(--ink-primary)" }} aria-hidden="true" />
      <DisclaimerModal
        lang={lang}
        setLang={setLang}
        onAccept={handleAccept}
        onDeny={handleDeny}
      />
    </>
  );
}
