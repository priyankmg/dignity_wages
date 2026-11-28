import { useMemo } from "react";
import { locationsForState } from "../../lib/locations";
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

export default function LocationStatePicker({
  lang,
  state,
  region,
  setRegion,
  locName,
  disabled,
  onQueryChange,
}) {
  const { cities, rural } = useMemo(
    () => (state ? locationsForState(state) : { cities: [], rural: [] }),
    [state],
  );

  const allInPicker = useMemo(() => {
    const ids = new Set();
    for (const c of cities) ids.add(c.value);
    for (const r of rural) ids.add(r.value);
    return ids;
  }, [cities, rural]);

  const selectValue =
    region && allInPicker.has(region) ? region : "";

  const onSelect = (id) => {
    if (!id) {
      setRegion("");
      onQueryChange?.("");
      return;
    }
    const loc =
      cities.find((c) => c.value === id) || rural.find((r) => r.value === id);
    setRegion(id);
    onQueryChange?.(loc ? locName(loc, lang) : "");
  };

  const placeholder =
    tl(lang, "calc_selectLocation") || "Select city or region…";

  return (
    <select
      value={selectValue}
      disabled={disabled || !state || (!cities.length && !rural.length)}
      onChange={(e) => onSelect(e.target.value)}
      style={{
        ...selectStyle,
        color: state && selectValue ? "#0F2336" : "#9BA8B5",
        background: state ? "#fff" : "#F7F9FB",
      }}
    >
      <option value="">{placeholder}</option>
      {cities.length > 0 && (
        <optgroup label={tl(lang, "loc_cities") || "Cities"}>
          {cities.map((c) => (
            <option key={c.value} value={c.value}>
              {locName(c, lang)}
            </option>
          ))}
        </optgroup>
      )}
      {rural.length > 0 && (
        <optgroup label={tl(lang, "loc_rural") || "Rural regions"}>
          {rural.map((r) => (
            <option key={r.value} value={r.value}>
              {locName(r, lang)}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}