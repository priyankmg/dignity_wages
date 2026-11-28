import { useState } from "react";

export default function Collapsible({
  title,
  subtitle,
  defaultOpen = false,
  children,
  level = 0,
  id,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const pad = level === 0 ? "20px 24px" : "14px 18px";
  const border =
    level === 0 ? "1px solid rgba(15,35,54,0.1)" : "1px solid rgba(15,35,54,0.08)";
  const affordanceSize = level === 0 ? 40 : 34;
  const affordanceFont = level === 0 ? 22 : 18;

  return (
    <section
      id={id}
      style={{
        background: level === 0 ? "#fff" : "#FAFBFC",
        border,
        borderRadius: level === 0 ? 14 : 10,
        padding: pad,
        marginTop: level === 0 ? 20 : 12,
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Collapse section" : "Expand section"}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "flex-start",
          gap: 14,
          background: "transparent",
          border: "none",
          cursor: "pointer",
          padding: 0,
          fontFamily: "inherit",
          textAlign: "left",
        }}
      >
        <span
          style={{
            width: affordanceSize,
            height: affordanceSize,
            minWidth: affordanceSize,
            borderRadius: 10,
            border: "1px solid rgba(15,35,54,0.18)",
            background: open ? "#0F2336" : "#F7F9FB",
            color: open ? "#fff" : "#0F2336",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: affordanceFont,
            fontWeight: 600,
            lineHeight: 1,
            flexShrink: 0,
            transition: "background 0.2s, color 0.2s, border-color 0.2s",
            boxShadow: open ? "none" : "0 1px 2px rgba(15,35,54,0.06)",
          }}
          aria-hidden
        >
          {open ? (
            <span style={{ fontSize: affordanceFont + 4, lineHeight: 1 }}>▾</span>
          ) : (
            <span style={{ fontSize: affordanceFont + 2, lineHeight: 1 }}>+</span>
          )}
        </span>
        <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: level === 0 ? 15 : 13,
              color: "#0F2336",
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div style={{ fontSize: 12, color: "#6B7F90", marginTop: 4, lineHeight: 1.55 }}>
              {subtitle}
            </div>
          ) : null}
        </div>
      </button>
      {open ? <div style={{ marginTop: 16 }}>{children}</div> : null}
    </section>
  );
}