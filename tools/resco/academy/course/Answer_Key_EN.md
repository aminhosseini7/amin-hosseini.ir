# Instructor answer key

## Marking key
Per exercise: 4 points correct setup and result, 3 audit and units, 3 interpretation and limits. Numerical objectives were rerun with v2.0.4. Qualitative checks follow the bundled examples.

## 01. Facility location
A: 100 + 2×80 = 260 CU; B: 60 + 3×80 = 300 CU. A wins, service 80.

`Objective = 260.000000000 CU; status = optimal; gap = 0`

## 02. Biomass logistics
36,771.300661 USD; inspect 100% service and the modeled cost ledger, not realized profit.

`Objective = 36771.300661464 USD; status = optimal; gap = 0`

## 03. Ethanol and coproducts
45,027.045293 modeled objective; two tonnes of excess coproduct require disposal; LP gap is not applicable.

`Objective = 45027.045293149 USD; status = optimal; gap = N/A`

## 04. Sustainable aviation fuel
515,469.387187 modeled cost. It is an illustrative route, not a certified SAF process or lifecycle claim.

`Objective = 515469.387187214 USD; status = optimal; gap = 0`

## 05. Capacity expansion
205 CU; one module added in period 2.

`Objective = 205.000000000 CU; status = optimal; gap = 0`

## 06. Expected-cost planning
200 CU expected cost; documented EVPI 10 CU when enabled and audited.

`Objective = 200.000000000 CU; status = optimal; gap = 0`

## 07. Worst-case design
260 CU worst-case cost versus 200 CU expected cost; objectives differ, so 60 is not automatically a comparable premium.

`Objective = 260.000000000 CU; status = optimal; gap = 0`

## 08. Information and adaptation
262.5 CU; bundled two-stage reference 270 CU. Adaptation is conditioned on observed history.

`Objective = 262.500000000 CU; status = optimal; gap = 0`

## 09. Budgeted uncertainty
Nominal 260 CU with A; Γ=1 objective 300 CU with B. Γ is not a probability.

`Objective = 300.000000000 CU; status = optimal; gap = 0`

## 10. Solar plus storage
2.23456790 MW PV; objective 223.456790 CU; service 1 MWh per period.

`Objective = 223.456790123 CU; status = optimal; gap = 0`

## 11. Wind and line loss
1 MW wind, objective 100 CU. Distinguish MWh from MW.

`Objective = 100.000000000 CU; status = optimal; gap = N/A`

## 12. Green hydrogen screening
10 kg generated, 9 kg delivered, 0.52 MWh electric use; PV 0.52 MW × 200 + electrolyzer 10 × 4 = 144 CU.

`Objective = 144.000000000 CU; status = optimal; gap = 0`

## 13. Ammonia synthesis
100 kg NH3 delivered; objective 361.970628 CU; no feasibility claim for actual plant.

`Objective = 361.970628025 CU; status = optimal; gap = N/A`

## 14. Historical weather case
7.2 MWh served; objective AUD 1,391,378.147085. Historical NASA POWER data, assumed loads/costs.

`Objective = 1391378.147084727 AUD; status = optimal; gap = 0`

## 15. Cost–GHG trade-off
(300,80) and (260,480). Neither dominates; a sampled frontier is not necessarily complete.

`Status = analysis_complete; points = [[300, 80], [260, 480]]`

