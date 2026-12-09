# 15 university laboratory exercises

## Instructions
Work before opening the answer key. For material cases use Projects → Import file; for energy cases import the study JSON in Research Workbench. Select the specified mode, run and record status, objective, gap, audit and settings. Compare objectives with tolerance 0.001 model units; report all assumptions. Except the Canberra weather inputs, the cases are illustrative.

## 01. Facility location
`../cases/benchmark.json` · **Deterministic cost**

Compare facilities A and B; report opening decisions, service and total cost.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 02. Biomass logistics
`../cases/biomass.json` · **Deterministic cost**

Trace feedstock through collection, conversion and market; explain transport versus capital/operating costs.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 03. Ethanol and coproducts
`../cases/ethanol.json` · **Deterministic cost**

Find the coproduct disposal outlet and explain why it maintains mass balance.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 04. Sustainable aviation fuel
`../cases/saf.json` · **Deterministic cost**

Identify oil and purchased hydrogen as explicit inputs; report installed capacity, service and model boundary.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 05. Capacity expansion
`../cases/investment.json` · **Deterministic cost**

Identify when the additional module is installed; explain irreversibility.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 06. Expected-cost planning
`../cases/uncertainty.json` · **Two-stage stochastic**

Use supplied probabilities; compare shared design with independent decisions and explain EVPI.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 07. Worst-case design
`../cases/uncertainty.json` · **Finite-scenario robust**

Solve with shared investment and compare the objective with expected-cost mode.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 08. Information and adaptation
`../cases/multistage.json` · **Multistage stochastic**

Inspect Histories and explain which decisions must agree before branches separate.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 09. Budgeted uncertainty
`../cases/budgeted.json` · **Budgeted robust cost (default Γ=1)**

Compare Γ=0 and Γ=1 and explain which exposures are protected.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 10. Solar plus storage
`../cases/energy/solar-battery.json` · **Energy solve**

Explain why charging/discharging efficiency makes installed PV exceed 2 MW.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 11. Wind and line loss
`../cases/energy/wind-line.json` · **Energy solve**

Account for period duration, 0.5 availability and 10% line loss.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 12. Green hydrogen screening
`../cases/energy/hydrogen.json` · **Energy solve**

Calculate production, electricity, transport losses and night demand.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 13. Ammonia synthesis
`../cases/energy/ammonia.json` · **Energy solve**

Inspect hydrogen, nitrogen and electricity coefficients and verify demand units.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 14. Historical weather case
`../cases/energy/canberra.json` · **Energy solve**

Check 48 hourly records, 0.15 MWh per hour, then report capacity and cost; distinguish measured context from assumed economics.

Deliver: input JSON, result JSON and one interpretation paragraph.

## 15. Cost–GHG trade-off
`../cases/pareto.json` · **Pareto sampling**

Plot cost and GHG; identify both non-dominated anchors and discuss missing unsupported points.

Deliver: input JSON, result JSON and one interpretation paragraph.

