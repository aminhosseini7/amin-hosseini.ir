# RESCO example datasets

All values, candidate sites, costs, emission factors and activity coefficients in the material-network examples are **synthetic**. Coordinates illustrate geographic workflows. These cases are reproducible teaching inputs. Open one JSON file in RESCO Studio via Projects → Import file, or choose the corresponding Overview example.

| File | Model behavior to inspect |
|---|---|
| `benchmark.json` | Facility A, 80 served and 260 CU, compared with 300 CU for B alone. |
| `biomass.json` | Two supplies, a collection hub, pelletizing and a market. Named harvest scenarios and separate cash-flow inputs. |
| `ethanol.json` | Conversion to ethanol and a solid coproduct. A disposal outlet balances two tonnes of excess coproduct. |
| `saf.json` | Optional processing installation. Used oil and purchased hydrogen are explicit material inputs in an illustrative pathway. |
| `pareto.json` | Cost and greenhouse gas alternatives. Run Pareto mode and inspect the payoff and sampled frontier. |
| `investment.json` | Two investment periods and one capacity module added during the second period. Total modeled cost 205 CU. |
| `disruption.json` | Compare an outage independently and with a shared design using robust optimization. |
| `uncertainty.json` | Compare expected cost 200 CU, robust cost 260 CU and EVPI 10 CU under two demand scenarios. |
| `multistage.json` | Four leaves and three periods. Shared two-stage cost 270 CU and adaptive multistage cost 262.5 CU. |
| `budgeted.json` | Two route cost exposures. The nominal design uses A and the Γ=1 robust design uses B. |
| `energy/` | Four synthetic capacity-planning cases, an environmental example and public NASA POWER weather with illustrative Canberra system assumptions. See the energy data README. |
| `benchmark-csv/` | Typed value-table representation of the facility benchmark. Upload each worksheet CSV only into its matching data table. |

Siting and process data for an industrial study should use documented licensed inputs and consistent units. The accompanying parameter schema and Excel Dictionary describe data field conventions.
