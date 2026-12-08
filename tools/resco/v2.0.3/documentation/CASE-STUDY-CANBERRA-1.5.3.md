# Canberra: reproducible public-weather demonstration — RESCO 1.5.3

## Scope and provenance
The existing bundled `datasets/energy/canberra-power.csv` and `canberra.json` identify NASA POWER hourly reanalysis, 149.13°E, 35.28°S, 15–16 January 2024 UTC. The 48 weather observations are retained from the supplied project; the upstream source was not independently re-downloaded in this review. See `datasets/energy/README.md` for the exact API query and attribution. All loads, technology properties, land, and costs are illustrative, not measured industrial values. Credit: NASA Langley Research Center POWER Project.

## Method
Use the same 48 one-hour periods and weather profiles, existing PV performance ratio 0.8, 10-to-80 m wind power-law extrapolation exponent 0.14, illustrative battery round-trip parameters, and original model bounds. Change only hourly electricity demand from 0.15 MWh to 0.12 or 0.18 MWh. Solve each case with the bundled HiGHS 1.16.0 and audit the primal solution. Objective is modeled cost in AUD, not a real project quotation or annual LCOE.

| Demand multiplier | Total demand MWh | PV MW | Wind MW | Battery MWh | Modeled cost AUD | Status / gap |
|---:|---:|---:|---:|---:|---:|---|
| 0.8 | 5.76 | 1.151901 | 0 | 1.518194 | 1,113,102.52 | Optimal / 0% |
| 1.0 | 7.20 | 1.439877 | 0 | 1.897743 | 1,391,378.15 | Optimal / 0% |
| 1.2 | 8.64 | 1.727852 | 0 | 2.277291 | 1,669,653.78 | Optimal / 0% |

All three returned a valid primal audit. For this limited case, installed PV and battery capacities and costs scale approximately proportionally to demand. No wind investment is selected under these inputs; this is not evidence that wind is uncompetitive in Canberra generally.

## Reproduce
Open Research Workbench → Energy capacity planning → Canberra public-weather study. Solve the base case. Export or edit the JSON: multiply every element of `buses[0].electricity` by 0.8 or 1.2 relative to the original. Solve again. Alternatively, run `node canberra.mjs /path/to/tools/resco/src-1.5.3` from the companion audit package. The original dataset remains unmodified.

## Limitations
Two days do not establish annual yield, seasonal adequacy, reliability, bankability or investment feasibility. Real project assessment requires measured loads, a full representative year of resource data, site-specific costs and constraints, and independent engineering validation. The experiment is a reproducible sensitivity demonstration, not independent validation of the complete energy formulation.
