import { useState, useEffect, useMemo, useRef } from "react";
import {
  searchLocationsInState,
  resolveTypedLocation,
  findLocationAcrossStates,
  placeFromRegionId,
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
  const [towns, setTowns] = useState([]);
  const wrapRef = useRef(null);

  // Towns outside the picker list, looked up by name as the user types.
  useEffect(() => {
    const q = query.trim();
    const picked = placeFromRegionId(region)?.name;
    if (!state || q.length < 2 || q === picked) {
      setTowns([]);
      return undefined;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/towns?${new URLSearchParams({ state, q })}`, { signal: ctrl.signal });
        const data = await res.json();
        setTowns(Array.isArray(data.towns) ? data.towns : []);
      } catch { /* typing on; the lookup on submit still works */ }
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [state, query, region]);

  const pickerOptions = useMemo(() => {
    if (!state) return [];
    const hits = searchLocationsInState(state, query);
    const q = query.trim().toLowerCase();
    if (!q) return hits;
    // Also match the names shown in the current language (e.g. Tamil, Hindi).
    return searchLocationsInState(state, "").filter(
      (c) => hits.includes(c) || locName(c, lang).toLowerCase().includes(q),
    );
  }, [state, query, lang, locName]);

  const options = useMemo(() => {
    const listed = new Set(pickerOptions.map((c) => c.label.toLowerCase()));
    return [
      ...pickerOptions,
      ...towns.filter((t) => !listed.has(t.label.toLowerCase())).map((t) => ({ ...t, kind: "town" })),
    ];
  }, [pickerOptions, towns]);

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
    if (loc) {
      setQuery(locName(loc, lang));
      return;
    }
    const place = placeFromRegionId(region);
    if (place) setQuery((q) => q || place.name);
  }, [state, region, lang, locName]);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const pick = (loc) => {
    const label = loc.kind === "town" ? loc.label : locName(loc, lang);
    setRegion(loc.value);
    setQuery(label);
    // The region id is already known, so clear the free text: sending a
    // translated label to the online lookup makes listed places fail.
    onQueryChange?.("");
    setOpen(false);
  };

  const onBlurResolve = () => {
    if (!query.trim()) return;
    // A town chosen from the list is already settled.
    const town = towns.find((t) => t.label.toLowerCase() === query.trim().toLowerCase());
    if (town && !resolveTypedLocation(state, query)) {
      setRegion(town.value);
      onQueryChange?.("");
      return;
    }
    if (placeFromRegionId(region)?.name === query.trim()) return;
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
        id="calc-location"
        className="field-control"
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
          color: state && (query || region) ? "var(--ink-primary)" : "var(--ink-secondary)",
          background: state ? "#fff" : "var(--bg-paper)",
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
            background: "var(--bg-paper)",
            border: "1px solid var(--rule-hairline)",
            borderRadius: 2,
            maxHeight: 220,
            overflowY: "auto",
            boxShadow: "none",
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
                  background: i === active ? "var(--bg-panel)" : "transparent",
                  padding: "8px 10px",
                  borderRadius: 2,
                  fontSize: 13,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  color: "var(--ink-primary)",
                }}
              >
                {loc.kind === "rural" ? (
                  <span style={{ fontSize: 10, color: "var(--ink-secondary)", marginRight: 6 }}>
                    {tl(lang, "loc_rural")}
                  </span>
                ) : null}
                {loc.kind === "town" ? loc.label : locName(loc, lang)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}