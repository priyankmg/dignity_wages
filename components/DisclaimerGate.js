// components/DisclaimerGate.js
// Site-wide gate: mandatory scroll-and-acknowledge disclaimer modal.
// - Cannot dismiss by clicking outside
// - Agree → localStorage + DB log → unlock site
// - Deny → blocked screen ("You are not authorized…") + DB log
// - /disclaimer is always readable (linked from the modal)

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import {
  DISCLAIMER,
  DISCLAIMER_VERSION,
  DISCLAIMER_LS_KEY,
} from "../lib/disclaimer";

function readAck() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DISCLAIMER_LS_KEY);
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
  localStorage.setItem(DISCLAIMER_LS_KEY, JSON.stringify(payload));
  return payload;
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
      background: "#0F2336", padding: 24, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    }}>
      <div style={{
        maxWidth: 440, width: "100%", background: "#fff", borderRadius: 14,
        padding: "36px 28px", textAlign: "center", boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
      }}>
        <div style={{ fontSize: 32, marginBottom: 14 }}>🔒</div>
        <h1 style={{
          fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 24, color: "#0F2336",
          fontWeight: 400, margin: "0 0 12px", lineHeight: 1.3,
        }}>
          {copy.blockedTitle}
        </h1>
        <p style={{ fontSize: 14, color: "#4A6178", lineHeight: 1.7, margin: "0 0 22px" }}>
          {copy.blockedBody}
        </p>
        <button
          type="button"
          onClick={onReconsider}
          style={{
            padding: "11px 20px", borderRadius: 8, border: "1px solid #0F2336",
            background: "#fff", color: "#0F2336", fontSize: 14, fontWeight: 600,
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
    // Short content / large screens: if already fully visible, unlock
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
        background: "rgba(8, 18, 30, 0.72)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 16,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
      // Intentionally no onClick on backdrop — cannot dismiss by clicking outside
    >
      <div
        style={{
          width: "100%", maxWidth: 560, maxHeight: "min(90vh, 720px)",
          background: "#fff", borderRadius: 14, display: "flex", flexDirection: "column",
          boxShadow: "0 24px 60px rgba(0,0,0,0.4)", overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: "20px 22px 12px", borderBottom: "1px solid rgba(15,35,54,0.08)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <h2 id="disclaimer-title" style={{
              fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 22, color: "#0F2336",
              fontWeight: 400, margin: 0,
            }}>
              {copy.modalTitle}
            </h2>
            <div style={{ display: "flex", gap: 4, flexShrink: 0 }} aria-label={copy.langLabel}>
              {["en", "hi"].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  style={{
                    padding: "5px 10px", borderRadius: 6, border: "1px solid",
                    borderColor: lang === l ? "#0F2336" : "rgba(15,35,54,0.2)",
                    background: lang === l ? "#0F2336" : "transparent",
                    color: lang === l ? "#fff" : "#4A6178",
                    fontSize: 12, fontWeight: lang === l ? 700 : 400,
                    cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  {l === "en" ? "EN" : "हिं"}
                </button>
              ))}
            </div>
          </div>
          <p style={{ fontSize: 13, color: "#4A6178", lineHeight: 1.65, margin: 0, whiteSpace: "pre-line" }}>
            {copy.modalIntro}
          </p>
          <div style={{ marginTop: 10 }}>
            <Link href="/disclaimer" style={{ fontSize: 13, color: "#1A4F7A", fontWeight: 600 }}>
              {copy.fullLink}
            </Link>
          </div>
        </div>

        {/* Scrollable full text */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          style={{
            flex: 1, overflowY: "auto", padding: "16px 22px",
            background: "#F7F9FB", minHeight: 180,
          }}
        >
          {copy.sections.map((s) => (
            <div key={s.h} style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 13, fontWeight: 700, color: "#0F2336", margin: "0 0 6px" }}>{s.h}</h3>
              <p style={{ fontSize: 12.5, color: "#4A6178", lineHeight: 1.7, margin: 0, whiteSpace: "pre-line" }}>{s.p}</p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ padding: "14px 22px 18px", borderTop: "1px solid rgba(15,35,54,0.08)", background: "#fff" }}>
          {!scrolledToEnd && (
            <div style={{ fontSize: 12, color: "#8A5600", marginBottom: 10 }}>{copy.scrollHint}</div>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={!scrolledToEnd}
              onClick={onAccept}
              style={{
                flex: 1, minWidth: 140, padding: "12px 16px", borderRadius: 8, border: "none",
                background: scrolledToEnd ? "#0F2336" : "#A8B4C0",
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
                flex: 1, minWidth: 140, padding: "12px 16px", borderRadius: 8,
                border: "1px solid rgba(15,35,54,0.25)", background: "#fff",
                color: "#4A6178", fontSize: 14, fontWeight: 500,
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
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState(null); // null | 'accepted' | 'denied'
  const [lang, setLang] = useState("en");
  const isDisclaimerPage = router.pathname === "/disclaimer";

  useEffect(() => {
    const ack = readAck();
    if (ack?.status === "accepted" || ack?.status === "denied") setStatus(ack.status);
    setReady(true);
  }, []);

  const handleAccept = async () => {
    writeAck("accepted");
    setStatus("accepted");
    await logAck("accepted", lang);
  };

  const handleDeny = async () => {
    writeAck("denied");
    setStatus("denied");
    await logAck("denied", lang);
  };

  const handleReconsider = () => {
    try { localStorage.removeItem(DISCLAIMER_LS_KEY); } catch {}
    setStatus(null);
  };

  // Avoid flash before localStorage is read
  if (!ready) {
    return <div style={{ minHeight: "100vh", background: "#0F2336" }} />;
  }

  // Full disclaimer page is always accessible (linked from modal)
  if (isDisclaimerPage) {
    return <>{children}</>;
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

  // Not yet decided — show modal over a locked shell (no site content)
  return (
    <>
      <div style={{ minHeight: "100vh", background: "#0F2336" }} aria-hidden="true" />
      <DisclaimerModal
        lang={lang}
        setLang={setLang}
        onAccept={handleAccept}
        onDeny={handleDeny}
      />
    </>
  );
}
