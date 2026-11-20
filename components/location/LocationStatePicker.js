import { useEffect, useMemo, useState } from "react";
import {
  locationsForState,
  resolveTypedLocation,
  findLocationAcrossStates,
} from "../../lib/locations";
import { tl } from "../../lib/i18n";

const selectStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid rgba(15,35,54,0.2)",
  fontSize: 13,
  color: "#0F2336",
  background: "#fff",
  fontFamily: "inherit",
  appearance: "none",
  cursor: "pointer",
  outline: "none",
};

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid rgba(15,35,54,0.2)",
  fontSize: 13,
  color: "#0F2336",
  background: "#fff",
  fontFamily: "inherit",
  outline: "none",
};

export default function LocationStatePicker({
  lang,
  state,
  region,
  setRegion,
  locName,
  disabled,
  onQueryChange,
  onCrossStateMatch,
}) {
  const [kind, setKind] = useState("city");
  const [cityId, setCityId] = useState("");
  const [otherQuery, setOtherQuery] = useState("");

  const { cities, rural } = useMemo(
    () => (state ? locationsForState(state) : { cities: [], rural: [] }),
    [state],
  );

  useEffect(() => {
    if (!state) {
      setKind("city");
      setCityId("");
      setOtherQuery("");
      return;
    }
    if (!region) {
      setCityId("");
      if (kind !== "other") setOtherQuery("");
      return;
    }
    const inCities = cities.find((c) => c.value === region);
    const inRural = rural.find((r) => r.value === region);
    if (inCities) {
      setKind("city");
      setCityId(region);
    } else if (inRural) {
      setKind("rural");
    } else if (String(region).startsWith("Dyn_")) {
      setKind("other");
      setOtherQuery((q) => q || "");
    }
  }, [state, region, cities, rural]);

  useEffect(() => {
    if (!state) return;
    setCityId("");
    setOtherQuery("");
    setKind("city");
  }, [state]);

  const onKindChange = (next) => {
    setKind(next);
    setRegion("");
    setCityId("");
    setOtherQuery("");
    onQueryChange?.("");
  };

  const onCityChange = (id) => {
    setCityId(id);
    setRegion(id);
    const loc = cities.find((c) => c.value === id);
    const label = loc ? locName(loc, lang) : "";
    onQueryChange?.(label);
  };

  const onRuralChange = (id) => {
    setRegion(id);
    const loc = rural.find((r) => r.value === id);
    const label = loc ? locName(loc, lang) : "";
    onQueryChange?.(label);
  };

  const onOtherBlur = () => {
    const q = otherQuery.trim();
    if (!q) return;
    onQueryChange?.(q);
    if (state) {
      const id = resolveTypedLocation(state, q);
      if (id) {
        setRegion(id);
        const loc = cities.find((c) => c.value === id);
        if (loc) setOtherQuery(locName(loc, lang));
        return;
      }
    }
    const cross = findLocationAcrossStates(q);
    if (cross && cross.state !== state && onCrossStateMatch) {
      onCrossStateMatch(cross);
    }
  };

  const ruralOptions = rural.length ? rural : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <select
        value={kind}
        disabled={disabled || !state}
        onChange={(e) => onKindChange(e.target.value)}
        style={{
          ...selectStyle,
          color: state ? "#0F2336" : "#9BA8B5",
          background: state ? "#fff" : "#F7F9FB",
        }}
      >
        <option value="city">{tl(lang, "loc_kind_city")}</option>
        <option value="rural">{tl(lang, "loc_kind_rural")}</option>
        <option value="other">{tl(lang, "loc_kind_other")}</option>
      </select>

      {kind === "city" && (
        <select
          value={cityId}
          disabled={disabled || !state || !cities.length}
          onChange={(e) => onCityChange(e.target.value)}
          style={selectStyle}
        >
          <option value="">{tl(lang, "loc_pick_city")}</option>
          {cities.map((c) => (
            <option key={c.value} value={c.value}>
              {locName(c, lang)}
            </option>
          ))}
        </select>
      )}

      {kind === "rural" && (
        <select
          value={region && rural.some((r) => r.value === region) ? region : ""}
          disabled={disabled || !state || !ruralOptions}
          onChange={(e) => onRuralChange(e.target.value)}
          style={selectStyle}
        >
          <option value="">
            {ruralOptions ? tl(lang, "loc_pick_rural") : tl(lang, "loc_no_rural")}
          </option>
          {ruralOptions?.map((r) => (
            <option key={r.value} value={r.value}>
              {locName(r, lang)}
            </option>
          ))}
        </select>
      )}

      {kind === "other" && (
        <input
          type="text"
          value={otherQuery}
          disabled={disabled || !state}
          placeholder={tl(lang, "calc_locationSearch")}
          onChange={(e) => {
            const v = e.target.value;
            setOtherQuery(v);
            onQueryChange?.(v);
            if (!v.trim()) setRegion("");
          }}
          onBlur={onOtherBlur}
          style={{
            ...inputStyle,
            color: state && otherQuery ? "#0F2336" : "#9BA8B5",
          }}
        />
      )}
    </div>
  );
}