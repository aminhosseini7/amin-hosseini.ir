# Risk Lab 1.9.0 — reproducible uncertainty experiments

Open **Risk Lab** from the workspace menu. The network study uses the current project's base inputs, without applying previously defined scenario overrides. Save/export your project separately. No external connection or paid service is required beyond the existing solver preparation. New risk controls are bilingual; some table headers and solver diagnostics remain in English.

## Network Monte Carlo

Choose a seed (unsigned 32-bit integer), 1–200 samples, independent uniform multiplier intervals (0–3) for demand, available supply and transport costs, and optionally one enabled route with outage probability 0–1. The same sampled multiplier applies to all records of its type; a route outage sets dispatch capacity to zero for every period. It does not model geographic rerouting outside the existing graph, outage duration or correlated failures. A nominal cost-minimizing network is solved first. In fixed-design mode the original shared investment vector is fixed by equalities using the existing model's fixedDesign option. Operations can adapt with full knowledge of the sampled case; this is not a nonanticipative operational policy. Adaptive-design mode reoptimizes investments and is a perfect-information comparison, not a robust policy. Fixed-design and adaptive cases use the same draws when their parameters and seed match. An infeasible nominal solve prevents further solving. Cost optimization with permitted shortfall uses the project's penalties; zero penalty may permit zero service.

Solver calls have a 0.1–30 s requested time limit and a 1–300 s study budget; model construction and solver cleanup can exceed that budget. Cancel terminates the worker and discards the in-progress study, not existing project data. No partial study persistence. The reference network, energy and optimizer formulations are unchanged. Each reported optimum is checked using the existing primal audit and independently reconciled cost ledger. Timeouts, infeasibility and errors are kept as separate status records; only audited optimal results enter cost statistics. A completed study may contain infeasible cases. Report the denominator and statuses alongside conditional mean and tail statistics. Reproduction of draws is exact; ties in solver solutions or time limits may vary by device.

## Statistics

Sorted observations x(1)…x(n). Quantile Q(p) = x(ceil(np)), with index at least 1. Mean is arithmetic mean, SD uses divisor n. Upper CVaR at alpha is the empirical quantile integral from alpha to 1 divided by (1-alpha); fractional boundary observations are weighted by their included mass. Lower tail is the corresponding integral from 0 to (1-alpha), divided by (1-alpha). Cost uses upper tail and NPV downside uses lower tail. P05, median, P95 and empirical frequency plot are descriptive. Correlations are Spearman correlations of midranks; undefined for constant or fewer than three values. Conditional on optimum, these may be affected by selection bias; no causal inference. No calibrated probabilities or confidence intervals. Small samples cannot reliably estimate rare events.

## Financial NPV

Separately enter capital at year zero, annual revenue and operating expenditure, life (1–100 years), discount rate (fraction) and independent multiplier intervals. 1–10,000 draws. For each draw the sampled amounts are held constant over the lifetime: NPV = -capital*m_c + sum_{t=1}^T (revenue*m_r - opex*m_o)/(1+r)^t. Zero rate is supported. Reports share of simulated negative NPV, lower-tail mean and distribution. Same currency and real or nominal price basis must be used consistently. No taxes, debt, working capital, escalation, salvage, inflation or replacements in this simplified standalone model. It does not automatically derive annual cash flows from the optimization horizon. Not an investment recommendation or project forecast.

## Pareto comparison and reproducibility

Run the existing Pareto mode first. Risk Lab compares the accepted points using within-set min–max normalization for cost and emissions, and checks exact pairwise dominance among the displayed points. This does not generate new Pareto points, establish a complete frontier or pick a preferred design.

Export scenario draws as JSON (this is a portable set of inputs for the risk workflow, not a Schema 2 project file). Export results JSON with seed, multipliers, statuses and summaries, and a Markdown report. For complete input provenance explicitly select **Export with project inputs**; this may contain confidential project information. Files are downloaded locally, not sent to a server. Finance samples are all included in JSON, only the first 100 are displayed. Results remain in memory until replaced/cleared; export them before closing the page. No dedicated risk-result import is provided yet.

## Verification and limits

Run `node tests/risk-lab.mjs /absolute/path/to/tools/resco/src-1.9.0` from the research repository. Seeded Monte Carlo and financial analytical oracle tests use synthetic data. Browser and production verification, empirical parameter fitting, multi-component cascading disruptions, duration/recovery models, correlated draws, independent solver reruns and industrial validation remain open. No DOI has been assigned; owner review and rights approval are still required.
