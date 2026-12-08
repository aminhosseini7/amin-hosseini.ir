# RESCO Studio scientific validation

Release 1.5.0 · HiGHS 1.16.0 WebAssembly, source revision f3f113d

## Mandatory facility-location benchmark

The instance has 100 available units, 80 units of demand and a conversion yield of 1. Enumerating openings gives the following cost.

| Design | Hand calculation | Expected cost |
|---|---|---:|
| No facility | Demand inaccessible | Infeasible |
| A alone | 100 + (2 × 80) | 260 CU |
| B alone | 60 + (3 × 80) | 300 CU |
| Both | 100 + 60 + (2 × 80), using A at its cheaper marginal rate | 320 CU |

The application and the independently formulated SciPy MILP selected A and delivered 80. The WASM run reported objective 260, zero MIP gap and a zero maximum primal violation. Re-solving the exported LP through HiGHS's text parser returned the same 260. Chromium, Firefox and WebKit browser automation exercised the normal app entry point and verified the 260 result and the downloaded analysis.

## Known-answer cases

| Check | Expected | Observed |
|---|---|---|
| Facility B forced by disabled route to A | 300 CU | 300 CU |
| Capacity constraints with both plants required | A 50 + B 30, 350 CU | 350 CU, both plants open |
| Yield 0.8 with transit retention 0.8 | 100 input, 64 delivered, 300 CU | 100 input, 64 delivered, 300 CU |
| Optional technology and minimum use | Installation adds 10 to cost at 80% minimum. A 90% minimum blocks the restricted instance. | 270 CU at 80%, Infeasible at 90% |
| Timed integer expansion and budget | 105 CU capital, 205 CU total, one module in period 2 | 105 CU, 205 CU, modules [0, 1] |
| Inventory carryover | 10 end stock × 90% retention supplies 9, total cost 30 | 10 → 0 end stock, 9 delivered, 30 CU |
| Bioethanol coproduct | 120 produced, 118 served, 2 disposed | 120, 118, 2 product units |
| Independent outage comparison | Base 260, normal 260, outage 300 | 260, 260, 300 CU |
| Two-stage demand uncertainty | Shared A, expected 200, perfect information 190, EVPI 10, VSS 0 | 200, 190, 10, 0 CU and shared A |
| Finite-scenario robust demand uncertainty | Worst case 260 | 260 CU |
| Correlated demand and process cost | Stochastic 190, mean-input design evaluation 210, VSS 20, EVPI 60 | 190, 210, 20, 60 CU |
| Cost–GHG trade-off | (260 CU, 480 kg CO₂e) and (300 CU, 80 kg CO₂e). Grid point below achievable GHG is infeasible. | Both stated nondominated endpoints. Below-range point recorded Infeasible. |
| Shortfall at 60 available units, 80 demand | 75% service | 75% |
| Discounted finance | Cash flows −100 and 110 at 10% give NPV 0, IRR 10%, discounted payback 1 year and 11 CU per output unit | NPV within floating-point tolerance of 0, IRR 10%, discounted payback 1 year and 11 CU per output unit |

All eight published synthetic example designs returned audited deterministic optima. The largest scalable teaching network had 960 nodes and 1,920 directed routes over six periods. It returned 254,400 CU as expected by separability arithmetic. Its solver row matrix had 23,040 variables, 25,920 constraints and 68,640 nonzero coefficients.

## Independent checks and limits

The SciPy 1.17.0 verification directly builds its own activation and demand matrices. It uses the related native HiGHS solver family and independent model-generation code. Hand enumeration and explicit scalar calculations provide independent numerical oracles. Node and browser tests cover the sparse WASM API and a separate native LP text parser. Runtime primal checks include bounds, all rows, integrality and objective recomputation. A separate ledger reconciles modeled cost and impacts. See the mathematical model for tolerances and test evidence for individual cases.

This release’s evidence establishes the behavior of the supplied formulations and synthetic instances. Industrial validation, field-acquired data and technology-specific process calibration remain future work.

## 1.5.0 advanced cases

| Case | Independent check | RESCO result |
|---|---|---|
| Static robust procurement and transport costs | Separate SciPy maximization over a box with a budget. A-only inputs give 260, 340, 460, 500 CU at Γ 0, 0.5, 1.5 and 2. | All four agree. With two facilities, Γ=1 selects B at 300 CU versus the nominal A at 260 CU. |
| Four-leaf multistage investment | Enumerate allowed root and branch investments. Two-stage policy 270 CU and adaptive policy 262.5 CU. | Matches both costs, including identical history decisions and both branches’ conditional probabilities. Invalid merges and inconsistent histories are rejected. |
| Conditional tail expectation | Independently sort a discrete tail and split mass at its quantile. | CVaR=20 CU in the partial-mass test. A different two-case risk study gives expected cost 111 CU and minimum pure CVaR 260 CU, with a different design. |
| Day and night PV plus battery | Independent linear program eliminates the state dynamics. Solar builds 1 + 1/0.81 MW with 1/0.81 MWh charging. | 223.456790123 CU and 1 MWh discharged at night. Land or charging caps can render the case infeasible. |
| Wind and transmission | 0.9 MWh delivered in two hours and 0.45 in one hour, with factors 0.5 and 0.9. | 1 MW installed and 100 CU, including the first-period 0.1 MWh loss. |
| Electrolysis, pipeline conditioning and storage | 9 kg delivered with 10% loss calls for 10 kg hydrogen, 90 kg water and 0.52 MWh. | 144 CU with correct delivery and upstream electricity. Reducing the water cap by one kg/h makes the case infeasible. |
| Renewable ammonia | 17.755300484 kg H₂ and 82.244699516 kg N₂ to yield 100 kg. Synthesis draws 0.08 MWh and electrolysis about 0.887765024 MWh. | 100 kg delivered and 361.97062803 CU, with hydrogen production matching the consumption ledger. |
| Canberra public weather | 48 consecutive UTC records and 7,280.12 Wh/m² summed hourly irradiation. | Audited primal, 1,391,378.1470847272 AUD under illustrative engineering and cost inputs. |
| Screening inventory | For ten tonnes of product, 10 × (5 + 0.01 × 27.2 + 0.001 × 273) = 55.45. | 55.45 kg CO₂e, or 5.545 kg CO₂e/t. |
| Extended finance | One-year cash flows of −100 and 110 give NPV=0, MIRR=10% and profitability index=1 when rates are 10%. | Matches within tolerance. Combined and component OPEX on the same row are rejected. |

The independent native verification code builds the selected constraints or enumerates policies in Python without importing the application model builder. Numeric references also include closed-form balances. The new chronological examples establish model behavior on small controlled cases. NASA POWER contributes public weather series for the Canberra example. Plant costs, weather conversion and local demand are illustrative. No field or industrial performance claims follow from these runs. [NASA POWER hourly data](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/)


## 1.5.1 regression update
The original 1.5.0 report above is historical. 23 Node/WASM calculations repeated before and after the update returned identical status/objective/gap values and Pareto endpoints. Browser and independent SciPy tests referenced above were not rerun in this environment. See separately supplied regression logs.
