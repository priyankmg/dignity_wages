# DWI: fix the city lookup and add 19 cities

Repo: `priyankmg/dignity_wages`
Base branch: `cursor/homepage-source-claims` (commit `d880c91`). This is what production runs.
`lib/cityCoords.js`, `lib/geocode.js` and the related files are **not on `main`**.

## 0. Setup

```bash
git fetch origin
git checkout cursor/homepage-source-claims
git checkout -b fix/city-lookup
```

If you have `dwi-city-lookup.patch`, run `git apply dwi-city-lookup.patch`, then go to section 6. Otherwise make the changes below.

## 1. Bug: every unlisted city fails

`lib/cityCoords.js`, last line of `nearestObservedCity`. `km` exists only inside the loop, so this throws `ReferenceError: km is not defined`. `pages/api/resolve-city.js` catches it and shows "City lookup failed".

```diff
-  return best ? { cityKey: best, km: Math.round(km) } : null;
+  return best ? { cityKey: best, km: Math.round(bestKm) } : null;
```

## 2. Bug: some cities get another city's prices

`lib/geocode.js`, `matchNumbeoCityKey` matches on partial names. Once section 1 is fixed, Visakha**patna**m gets Patna's prices and **Goa**lpara gets Goa's. Adding Surat and Agra would also catch **Surat**garh and J**agra**on. Match whole names only:

```diff
-    if (nk === nq || nk === nc || nc.includes(nk) || nk.includes(nq)) return key;
+    if (nk === nq || nk === nc) return key;
```
```diff
-    if ((nq.includes(alias) || nc.includes(alias)) && numbeoKeys.includes(key)) return key;
+    if ((nq === alias || nc === alias) && numbeoKeys.includes(key)) return key;
```

Ship sections 1 and 2 together.

## 3. Add 6 cities with their own prices

Source: Numbeo city pages, INR, read 26 December 2026.

| Key | State | rent1brOut | utilities | monthlyPass | gasoline | inexpensiveMeal | fitness | family4ExclRent | contributors | confidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Coimbatore | Tamil_Nadu | 11280 | 3818.90 | 650 | 108.54 | 170 | 2166.67 | 107106.8 | 18 | low |
| Surat | Gujarat | 14050 | 4125.37 | 300 | 105.99 | 300 | 1723.50 | 111263.1 | 16 | low |
| Noida | Uttar_Pradesh | 18276.92 | 3538.23 | 800 | 105.42 | 300 | 3352.63 | 123105.3 | 30 | medium |
| Indore | Madhya_Pradesh | 12643.08 | 3854.96 | 300 | 110.26 | 200 | 3343.33 | 117217.5 | 18 | low |
| Agra | Uttar_Pradesh | 7013.33 | 4707.50 | 600 | 103.50 | 300 | 1733.33 | 121031.4 | 10 | low |
| Vijayawada | Andhra_Pradesh | 7203.33 | 4307.40 | 650 | 109.07 | 150 | 2882.86 | 122609.5 | 4 | low |

| Key | CITY_COORDS | CITY_WAGE_IDX | minWage |
|---|---|---|---|
| Coimbatore | 11.0168, 76.9558 | 0.88 | 13500 |
| Surat | 21.1702, 72.8311 | 0.82 | 13076 |
| Noida | 28.5355, 77.3910 | 0.65 | 11314 |
| Indore | 22.7196, 75.8577 | 0.70 | 12425 |
| Agra | 27.1767, 78.0081 | 0.65 | 11314 |
| Vijayawada | 16.5062, 80.6480 | 0.81 | 13650 |

`CITY_WAGE_IDX` and `minWage` are copied from each city's state, as Nashik already does.

Register each city in:

1. `lib/cityCosts.js`: `NUMBEO_NOV_2026` (add `asOf: '2026-12'` to each new entry), `CITY_PARENT`, `CITY_WAGE_IDX`.
2. `lib/cityCosts.js`, `scaleCityBasket`: `asOf: city.asOf || NUMBEO_AS_OF`. In `deriveFromObservedCity`: `asOf: base.asOf`.
3. `lib/cityCoords.js`: `CITY_COORDS`.
4. `lib/locations.js`: the state's `cities` list, via `city("Key", "Label")`.
5. `pages/api/dwi.js`: `FB_REGIONS.IN`, as `{ minWage, tier:'city', costIdx:1.00, currency:'INR' }`.
6. `lib/confidenceSummary.js`: `BASE_REGIONS`.

Vijayawada: the picker currently shows one entry, "Amaravati / Vijayawada", with region `Andhra_Pradesh`. Relabel it "Amaravati" and add Vijayawada separately. Split the seven translated labels the same way.

The Delhi reference stays at November 2026, so the new cities are one month newer than their baseline.

## 4. Add 13 worker hubs priced by distance

No usable price data, so costs come from the nearest priced city. Create `lib/hubCities.js` exporting `HUB_CITIES`:

| Key | State | lat | lon | Also accept |
|---|---|---|---|---|
| Tiruppur | Tamil_Nadu | 11.1085 | 77.3411 | tirupur |
| Erode | Tamil_Nadu | 11.3410 | 77.7172 | |
| Karur | Tamil_Nadu | 10.9601 | 78.0766 | |
| Madurai | Tamil_Nadu | 9.9252 | 78.1198 | |
| Ambur | Tamil_Nadu | 12.7904 | 78.7166 | |
| Sivakasi | Tamil_Nadu | 9.4533 | 77.8024 | shivakasi |
| Bhadohi | Uttar_Pradesh | 25.3956 | 82.5685 | |
| Varanasi | Uttar_Pradesh | 25.3176 | 82.9739 | banaras, benares |
| Moradabad | Uttar_Pradesh | 28.8386 | 78.7733 | |
| Ludhiana | Punjab | 30.9010 | 75.8573 | |
| Panipat | Haryana | 29.3909 | 76.9635 | |
| Vapi | Gujarat | 20.3893 | 72.9106 | |
| Ichalkaranji | Maharashtra | 16.6909 | 74.4605 | |

- `resolveLocationBasket(region)`: before the parent lookup, if `HUB_CITIES[region]` exists, call `nearestObservedCity(lat, lon, Object.keys(CITY_COSTS))`, then `deriveFromObservedCity(cityKey, km, { parentState: state, wageIdx: REGION_WAGE_IDX[state] })`. Return it with a `sourceMeta` of type `derived_from_observed_city` and the note: "No price data for {hub}. Costs derived from {city}, ~{km} km away. Not Anker/NSS."
- Add each hub to `CITY_PARENT` only **after** `CITY_COSTS` is built. A hub must never become a price source.
- `deriveFromObservedCity`: a derived city cannot be more confident than its source. Use `km > 120 || base.confidence === 'low' ? 'low' : ...`.
- `pages/wage-calculator.js` (about line 1225): show the source note for `derived_from_observed_city` too.
- `lib/locations.js`: let `city()` take an `aliases` array. Check it in `resolveTypedLocation` (exact) and `searchLocationsInState` (starts with).
- Add picker, `FB_REGIONS.IN` and `BASE_REGIONS` entries as in section 3, using the state's `minWage`: Tamil Nadu 13500, Uttar Pradesh 11314, Punjab 11726, Haryana 14000, Gujarat 13076, Maharashtra 13921.

## 5. Not in this change

- **Bhiwandi.** Its estimate comes out at ₹46,765 because it is priced from Mumbai, 29 km away. Leave it off the list until the distance rule is reviewed. Typing it will still return that figure.
- **Amaravati** is still priced from Hyderabad (₹18,472), while Vijayawada next door now shows ₹25,063. Review with the distance rule.
- **The one-earner assumption and the distance rule.** Change them together, in a separate pull request.
- **Translations.** New city names show in English in the other seven languages, except Vijayawada. Have native speakers supply them.

## 6. Acceptance checks

1. `node scripts/test-city-lookup.mjs` passes. It is in the patch and covers sections 1 to 4 with a fake geocoder. If you are not using the patch, write an equivalent.
2. `node scripts/test-city-costs.mjs` and `node scripts/test-confidence-floor.mjs` still pass.
3. `npx next build` succeeds.
4. All 67 existing regions return the same figure as before.
5. Monthly estimates for Textiles & Garments, employed, family of 4 (Bhadohi: family of 5):

| City | ₹/month | Priced from |
|---|---|---|
| Coimbatore | 26,444 | own prices |
| Surat | 29,304 | own prices |
| Noida | 35,909 | own prices |
| Indore | 29,491 | own prices |
| Agra | 24,616 | own prices |
| Vijayawada | 25,063 | own prices |
| Tiruppur | 23,193 | Coimbatore, 43 km |
| Erode | 20,669 | Coimbatore, 91 km |
| Karur | 19,289 | Coimbatore, 123 km |
| Madurai | 17,637 | Coimbatore, 176 km |
| Ambur | 24,386 | Bangalore, 123 km |
| Sivakasi | 16,282 | Thiruvananthapuram, 140 km |
| Bhadohi | 16,014 | Lucknow, 229 km |
| Varanasi | 14,598 | Patna, 219 km |
| Moradabad | 24,363 | Noida, 139 km |
| Ludhiana | 22,504 | Chandigarh, 90 km |
| Panipat | 29,554 | Gurgaon, 104 km |
| Vapi | 22,821 | Surat, 87 km |
| Ichalkaranji | 21,778 | Goa, 150 km |

6. On the Vercel preview, before promoting to production:
   - Tamil Nadu: pick Tiruppur, then type "Tirupur". Both give the same result.
   - Tamil Nadu: type an unlisted town, such as Dindigul. It returns an estimate, not "City lookup failed". This is the only check that uses the real geocoder.
   - Andhra Pradesh: type Visakhapatnam. The note must not mention Patna.
