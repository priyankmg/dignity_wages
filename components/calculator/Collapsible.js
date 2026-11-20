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
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          background: "transparent",
          border: "none",
          cursor: "pointer",
          padding: 0,
          fontFamily: "inherit",
          textAlign: "left",
        }}
      >
        <div>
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
        <span
          style={{
            fontSize: 14,
            color: "#9BA8B5",
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.2s",
            flexShrink: 0,
            marginTop: 2,
          }}
          aria-hidden
        >
          ▾
        </span>
      </button>
      {open ? <div style={{ marginTop: 16 }}>{children}</div> : null}
    </section>
  );
}