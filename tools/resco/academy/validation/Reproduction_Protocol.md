# Reproducibility and comparison protocol

## Evidence produced in this kit
The exact local runtime was extracted from the user-supplied main-branch ZIP and overlaid with the published-DOI metadata patch. The executable files were not edited. `run_cases.mjs` solves 14 objective checks plus one sampled Pareto check with the actual HiGHS WASM engine. `case-results.json` records actual statuses and objectives; `new-portable-tests.txt` contains the fresh 15-group test run. These are local Node/VM tests, not a real browser or independent replication. Prior owner-reported Edge acceptance is included separately.

## Reproduction
Download the v2.0.4 archive from https://doi.org/10.5281/zenodo.25009899 and extract it. From the kit root run with Node 22:
```
node validation/run_cases.mjs /absolute/path/to/resco-studio/tools/resco/v2.0.4/src
```
The archived repository includes `tests/release-2.0.4/run.py` (Python 3 + Node). From its root run `python tests/release-2.0.4/run.py`. Check status and tolerance, not only the displayed rounded objective. Archive raw logs, operating system, browser/Node versions, data, settings and exact DOI.

## External comparison — scope, not speed ranking
| Tool | Purpose | Evidence available | Next fair comparison |
|---|---|---|---|
| RESCO | Structured network and bounded energy models, browser | 15 teaching runs; prior CBC comparisons | Export LP; audit and compare independent formulation |
| GAMS | General algebraic modeling | Published Dantzig transportation objective 153.675 thousand USD matched in historical v2.0.2 work | Build same mathematical constraints and check status/objective |
| Pyomo | Python algebraic modeling framework; solver separate | No new Pyomo run in this kit | Implement facility and storage constraints independently, choose same solver or CBC |
| PyPSA | Power and multi-carrier planning, network physics | No new PyPSA run in this kit | Rebuild identical two-period solar/store case with identical efficiencies, terminal conditions and costs |
| CBC | MILP solver | Historical independent cap71, Dantzig and Canberra comparisons | Repeat on independently acquired source and v2.0.4 |

The earlier v2.0.2 result JSON files remain in the research repository; they are not duplicated in this Academy package and are not fresh CBC reruns. The OR-Library raw data are not redistributed. The source transcription in the prior study was not independently byte-verified. No comparison of run times or claim of superiority is made.

## Industrial validation protocol
Use the supplied DATA-REQUEST.csv and MEASURED-CASE-PLAN.md. Obtain written authorization, measured supply/load, facility and route limits, historical actual costs and outputs with timestamps. Train/calibrate on one period and reserve a separate validation period. Compare physical service, costs under comparable accounting boundaries and constraint violations. Record missingness, uncertainty and error metrics. Do not publish operational inputs without permission. The historical weather file is public meteorological data; load and costs are synthetic, so the Canberra example is not industrial validation.

## References for comparison and submission
- [PyPSA optimization overview](https://docs.pypsa.org/latest/user-guide/optimization/overview/)
- [Pyomo documentation](https://pyomo.readthedocs.io/)
- [GAMS tutorial](https://www.gams.com/latest/docs/UG_Tutorial.html)
- [OR-Library capacitated warehouse data](https://people.brunel.ac.uk/~mastjjb/jeb/orlib/capinfo.html)
- [JOSS submission requirements](https://joss.readthedocs.io/en/latest/submitting.html)
- [JOSS review criteria](https://joss.readthedocs.io/en/latest/review_criteria.html)
- [NASA POWER](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/)
