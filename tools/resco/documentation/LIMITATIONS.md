# Release scope

RESCO Studio 1.0.0 models physical material flows and conversions using discrete periods and linear engineering factors. Its teaching projects use synthetic inputs. Industrial use requires calibrated process yields, route distances, local constraints, boundary-specific inventories and independent domain review.

## Physical and temporal assumptions

- Product units are fixed per product. A complete mass check depends on supplying compatible kilograms-per-unit factors for every recipe component. Untracked process losses need to be reflected in measured recipe yields. An explicit disposal row accounts for tracked waste.
- Transport occurs within one period. Transit loss is deterministic within a scenario. Haversine distance measures straight-line separation. Enter transport distance when road, rail or sea distance is required.
- Facility and optional technology installation persist after commissioning. Expansion is a count of identical modules. Capacity, conversion rates and coefficients are constant within the applicable period and scenario.
- The process availability multiplier scales technology capacity. A zero value stops access by flows and local procurement, demand and disposal. Existing stock can carry across an outage with normal decay.
- GHG, renewable energy, water and energy are engineering inventories covering entered activities. Comprehensive life-cycle boundaries, upstream exclusions and coproduct allocation require study-specific data and analysis.

## Methods and platform

- Stochastic optimization uses one shared investment schedule and full scenario revelation for operations. Robust optimization minimizes worst-case total cost over the supplied finite trajectories. The model requires hard feasibility in every trajectory unless demand shortfall is enabled.
- Pareto points come from a finite ε grid with two-stage tie refinement. Weighted objectives use a payoff normalization and depend on its sampled anchors. The number and distribution of points depend on the input and the grid.
- Techno-economics uses a separate entered schedule of annual costs, revenues, tax payments, credits and output. The workbook accepts explicit fiscal assumptions. Price-dependent taxes, working capital, debt and a depreciation schedule require a dedicated model.
- Browser file import supports the documented XLSX value tables, JSON v1 and comma-delimited table CSV. XLSX formula cells require pasted values. IndexedDB is scoped to the browser profile, address and app path.
- Tested sizes are in the test report. Limits guard memory use. For larger instances, export an LP or use the source project with a local solver.

## Planned

Dedicated electricity dispatch, grid physics and battery state-of-charge models. Hydrogen and ammonia production and transport physics. Multi-stage scenario trees, budgeted polyhedral uncertainty, richer resilience metrics, augmented ε-constraint methods and a larger independent performance campaign. GIS road routing, industrial case studies, source-specific life-cycle assessment and certified datasets.
