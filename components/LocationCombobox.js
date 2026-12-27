import { useState, useEffect, useMemo, useRef } from "react";
import {
  searchLocationsInState,
  resolveTypedLocation,
  findLocationAcrossStates,
} from "../lib/locations";
import { tl } from "../lib/i18n";

export default function LocationCombobox({
  lang,
  state,
  region,
  setRegion,
  locName,
  disabled,
  onQueryChange,
  onCrossStateMatch,
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);

  const options = useMemo(() => {
    if (!state) return [];
    const hits = searchLocationsInState(state, query);
    const q = query.trim().toLowerCase();
    if (!q) return hits;
    // Also match the names shown in the current language (e.g. Tamil, Hindi).
    return searchLocationsInState(state, "").filter(
      (c) => hits.includes(c) || locName(c, lang).toLowerCase().includes(q),
    );
  }, [state, query, lang, locName]);

  useEffect(() => {
    if (!state) {
      setQuery("");
      return;
    }
    if (!region) {
      setQuery("");
      return;
    }
    const loc = searchLocationsInState(state, "").find((c) => c.value === region);
    if (loc) setQuery(locName(loc, lang));
  }, [state, region, lang, locName]);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const pick = (loc) => {
    const label = locName(loc, lang);
    setRegion(loc.value);
    setQuery(label);
    // The region id is already known, so clear the free text: sending a
    // translated label to the online lookup makes listed places fail.
    onQueryChange?.("");
    setOpen(false);
  };

  const onBlurResolve = () => {
    if (!query.trim()) return;
    if (state) {
      const typed = query.trim().toLowerCase();
      const native = searchLocationsInState(state, "").find(
        (c) => locName(c, lang).toLowerCase() === typed,
      );
      if (native) {
        setRegion(native.value);
        onQueryChange?.("");
        return;
      }
      const id = resolveTypedLocation(state, query);
      if (id) {
        setRegion(id);
        const loc = searchLocationsInState(state, "").find((c) => c.value === id);
        if (loc) setQuery(locName(loc, lang));
        return;
      }
    }
    const cross = findLocationAcrossStates(query);
    if (cross && cross.state !== state && onCrossStateMatch) {
      onCrossStateMatch(cross);
    }
    // Unlisted name: keep what the user typed; the lookup runs on submit.
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <input
        type="text"
        value={query}
        disabled={disabled || !state}
        placeholder={tl(lang, "calc_locationSearch")}
        autoComplete="off"
        onChange={(e) => {
          const v = e.target.value;
          setQuery(v);
          onQueryChange?.(v);
          setOpen(true);
          setActive(0);
          if (!v.trim()) setRegion("");
        }}
        onFocus={() => state && setOpen(true)}
        onBlur={() => {
          setTimeout(() => {
            onBlurResolve();
            setOpen(false);
          }, 150);
        }}
        onKeyDown={(e) => {
          if (!open || !options.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, options.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && options[active]) {
            e.preventDefault();
            pick(options[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid rgba(15,35,54,0.2)",
          fontSize: 13,
          color: state && (query || region) ? "#0F2336" : "#9BA8B5",
          background: state ? "#fff" : "#F7F9FB",
          fontFamily: "inherit",
          outline: "none",
        }}
      />
      {open && state && options.length > 0 && (
        <ul
          role="listbox"
          style={{
            position: "absolute",
            zIndex: 50,
            top: "100%",
            left: 0,
            right: 0,
            margin: "4px 0 0",
            padding: 6,
            listStyle: "none",
            background: "#fff",
            border: "1px solid rgba(15,35,54,0.12)",
            borderRadius: 10,
            maxHeight: 220,
            overflowY: "auto",
            boxShadow: "0 12px 28px rgba(15,35,54,0.12)",
          }}
        >
          {options.map((loc, i) => (
            <li key={loc.value}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(loc)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  border: "none",
                  background: i === active ? "#F0F4F8" : "transparent",
                  padding: "8px 10px",
                  borderRadius: 8,
                  fontSize: 13,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  color: "#0F2336",
                }}
              >
                {loc.kind === "rural" ? (
                  <span style={{ fontSize: 10, color: "#6B7F90", marginRight: 6 }}>
                    {tl(lang, "loc_rural")}
                  </span>
                ) : null}
                {locName(loc, lang)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}