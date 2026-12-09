# Worked capstone: demand sensitivity

## Research question
At what demand does the optimal facility switch from B to A, and when does the network become infeasible? Import `benchmark.json`, save a separate copy for each demand, and change only quantity of D1. Total supply is 100 and each technology can process 100. Keep hard demand and the deterministic cost objective.

## Independent calculation
A costs 100+2D and B costs 60+3D. At D=40 they tie. Below 40 choose B, above 40 choose A. Opening both cannot improve the solution: each single facility can meet all feasible demand, and an additional fixed charge is positive. Above 100, supply is insufficient. The results below were actually rerun with the 2.0.4 solver during this preparation.

| Demand | Optimal cost (CU) | Status / analytical design |
|---:|---:|---|
| 30 | 150 | Optimal; B |
| 40 | 180 | Optimal; A or B tie |
| 60 | 220 | Optimal; A |
| 80 | 260 | Optimal; A |
| 100 | 300 | Optimal; A |
| 110 | — | Infeasible |

## Discussion and deliverables
A tie does not require the solver to choose one specific facility. Infeasibility is not a zero cost result. Save input, output JSON, LP, and audit/status for each case. The results are synthetic and not generalizable to an actual plant. Reproduce with `node validation/run_capstone.mjs /absolute/path/to/resco-studio/tools/resco/v2.0.4/src`. The actual outputs are in `validation/capstone-results.json`.