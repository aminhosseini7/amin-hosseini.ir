# Next empirical validation: preregistration template, not executed

## Candidate A — public hourly system series
Source: Open Power System Data, 2020-10-06 version: https://doi.org/10.25832/time_series/2020-10-06 . It offers hourly load, wind/solar generation and other variables. The source landing page was checked; direct dataset download was not possible here. Do not treat a country's aggregate grid as an isolated microgrid; do not infer plant performance or capital costs from national aggregate data. Choose a single region and exact complete UTC time window, freeze the original CSV and metadata and record field units, source rights, missingness and checksum. If using actual wind/solar generation divided by installed capacity as an availability proxy, disclose curtailment and fleet effects; use documented resource data when possible. Normalize MW to MWh using duration, not arbitrary unit conversions. No missing values silently replaced by zero. If economic inputs are hypothetical, describe the result as a measured-profile counterfactual, not a validation of observed cost.

## Candidate B — industrial/partner biomass case
Obtain written permission and the actual supplier–facility–customer topology, capacity, seasonal feedstock volumes, product demand, yield, transport mode/distance/rates, investment/operating cost year and currency, and observed shipments/costs/service. Anonymize facility names and coordinates when required. Establish calibration/holdout periods, data dictionary, and data owner approval before running. Fit cost and yield assumptions on calibration only; evaluate fixed design on held-out scenarios, not perfect-foresight redesign. No claim of savings without a credible counterfactual and uncertainty analysis.

## Proposed acceptance criteria (lock with partner before evaluation)
- Unit and time consistency, required fields complete; flag all missing records and document handling; no secret data uploaded to public repositories.
- A feasible solution must pass material/energy balance and integrality checks using the solver/audit tolerances, with any residuals reported.
- Independently rebuild the identical model, compare objective with max(0.01 currency units, 1e-7 × absolute objective); compare feasibility/status and report nonunique designs.
- For held-out observations, report absolute and relative error for demand served, total shipments/energy and operating cost; use MAE and denominator-safe errors. A partner must agree to practical acceptance thresholds BEFORE evaluating observations. No chosen-after-the-fact success criterion.
- Record unsupported technical constraints (power flow, dynamics, equipment degradation, reliability) and do not present a simplified model as equivalent to the complete plant.
- Report failures, exclusions, unserved demand, gap, duration and uncertainty; no invented observations.
