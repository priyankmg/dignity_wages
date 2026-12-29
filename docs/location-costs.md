# How a town gets its costs (v2.2)

Before v2.2 a town took all its prices from one city, reduced by distance. Now each town uses its own rent where there is one, and its two nearest cities for the rest. Costs ignore state borders. Wages and legal minimums always follow the worker's own state.

## Rules

| Place | Housing | Other six costs |
| --- | --- | --- |
| Base city (32 with Delhi), 8+ rent listings | Its own median rent | Its own Numbeo-scaled figures |
| Base city, fewer listings or held | Its earlier Numbeo figure | Its own Numbeo-scaled figures |
| Any other town, 8+ listings | Its own median rent | Two nearest base cities |
| 1–7 listings | Own rent blended with the estimate, own share n / (n + 2) | Two nearest base cities |
| No listings | Estimate from the two nearest cities with 5+ listings | Two nearest base cities |
| "Rural <state>" | A typical small town in the state, less 18% | Same |
| Statewide presets (not in the picker) | Unchanged from before v2.2 | Unchanged |
| Andaman & Nicobar, Ladakh | Chennai or Srinagar × fixed local multipliers | Same |

- Housing line = 12,000 × median rent ÷ 15,750 (Delhi's median), rounded to ₹50.
- Neighbour weight = 1 ÷ (km + 10)². No distance discount.
- Big metros and their satellite towns are not used as neighbours for other towns.
- Within 40 km of a metro, the estimate is the average of one with the metro and one without it. In 29 such towns with 3+ listings of their own, the average miss was 36%, against 42% without the metro and 46% using only the nearest cities, metro included.
- Elsewhere, estimates for towns outside the 97 listed cities are cut by 15%. In 24 such towns with 3+ listings, estimates still ran about 11% high after the cut (31% before it).
- If no city with 5+ listings is within 150 km, places with 3+ listings can be neighbours.
- Towns within 6 km of each other count as the same place. If one has no listings, it uses the other's.
- `hold` stops a city's rent being used. It is set where 5 or more usable listings were found and most were fully furnished flats.
- Kochi and Kozhikode count only listings known to be semi-furnished or unfurnished, because most were fully furnished flats. `neighbour` = yes lets them price nearby towns although few listings are left.
- One listing is noisy but still helps: in a test on 83 places, one real listing blended this way cut the average miss compared with the estimate alone.
- "Rural <state>" is one village estimate for the whole state, because a village could be anywhere in it. It takes the middle cost of the state's towns with no listings, line by line, less 18%.
- Where the 18% comes from: the 2011–12 all-India poverty lines were ₹816 rural and ₹1,000 urban, and Anker-method estimates for September 2025 put rural Tamil Nadu, Telangana and Karnataka 17%, 13% and 25% below their non-metro cities. Both average 18%.
- Every constant is in `PRICING` in `lib/locationPricing.js`.

- Suburbs inside a metro's city limits, such as Secunderabad or Borivli, use that metro's figures. So does all of Delhi.

## Files

| File | What it holds |
| --- | --- |
| `data/rents.csv` | One row per place looked up: listing count and median rent. **Edit this one.** |
| `data/towns.csv` | Town names, states, coordinates, spellings (GeoNames, CC BY 4.0) |
| `scripts/build-location-costs.mjs` | Builds the two files below from the two above |
| `lib/data/rentPlaces.js`, `lib/data/townCosts.js` | Generated. Do not edit |
| `lib/locationPricing.js` | The formulas |
| `lib/townTable.js` | Finds a town by name. Server only |

The site never looks up a rent online. A place missing from the table is priced with the same formulas from its coordinates.

## Refresh, about every six months

1. Edit `data/rents.csv`. Set `hold` to a short reason to stop a rent being used.
2. Run `node scripts/build-location-costs.mjs` and read the list of towns that moved more than 30%.
3. Run every `scripts/test-*.mjs`, then commit.

## Corrections from feedback

People who disagree with a result are asked what a one-room home rents for in that town. `db/add_feedback_rent.sql` adds the column and has a query listing towns with three or more reports. Check them, then update `data/rents.csv`. Nothing changes by itself.
