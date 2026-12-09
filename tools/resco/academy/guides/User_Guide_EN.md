# RESCO Studio | Research user guide

## 1. Start here — the exact version
Open [RESCO Studio v2.0.4](https://amin-hosseini.ir/tools/resco/v2.0.4/) online in a normal browser profile. Confirm the displayed release. The scientific archive is [Zenodo](https://doi.org/10.5281/zenodo.25009899); earlier experiments with 2.0.2 belong to its own DOI. Start with `cases/benchmark.json` (or Overview → Facility location). Select Run optimization. A correct run reports 260 CU, Facility A open, 80 units served and zero MIP gap. Record the solver status before interpreting costs.

## 2. The research workflow

1. Define the research question, system boundary, unit of each product, planning periods, currency/base year and source of every parameter.
2. Create or import a project; use a copy when changing assumptions. Keep a baseline JSON plus source files.
3. Validate input identifiers, references, capacity, demand and yields; run a deterministic case first.
4. Review the audit, cost breakdown, flows, installed capacity and demand service. Export complete result JSON and exact LP model.
5. Change only one input at a time for sensitivity, then move to scenarios, risk or environmental comparisons.
6. Export a Research Report with the relevant inputs and provenance. Record release, solver, time/gap settings, scenario, and limitations; do not share confidential project data.

## 3. Offline operation and backups — updated for v2.0.4
In Documentation select **Prepare / resume engine**. Open Import, storage & diagnostics and choose **Save app for offline use**. Keep the tab open; retry missing files without clearing storage. Wait for `Offline ready: all required files and engine chunks verified. (139/139)`. Request persistent storage (permission depends on browser). Save the project and export its JSON. Disconnect the network and press ordinary F5; do not use Ctrl+F5. Solve Facility Location, close the browser, reopen the exact version URL, and recover the saved project. The owner reported success in Edge on 9 December 2026. Other browsers/OSs have not all been tested. Cached files may be evicted; live data calls require a connection. Do not clear storage without backups.

## 4. Workspace map
| Workspace | Main purpose | Evidence to save |
|---|---|---|
| Overview / Projects | Select examples, import and save | Input JSON |
| Network Designer | Edit schematic and geographic topology | Node and route inputs, distances |
| Data Manager | Enter typed tables and sources | JSON and source register |
| Optimization Studio | Objective, mode, gap and time limit | Settings, LP |
| Results / Scenarios & Pareto | Audit decisions and trade-offs | Result JSON and detailed exports |
| Economic Analysis | Enter annual cash flows independently | Cash-flow inputs and results |
| Risk Lab | Seeded uncertainty experiments | Draws, statuses, results |
| Research Workbench | Chronological energy, environmental screening, data hub | Study JSON, registry, LP |
| Research Report | Collect separately scoped studies | Record JSON, digest, HTML |
| Documentation | Engine setup, offline storage, diagnostics | Diagnostics JSON |

## 5. Detailed material-network instructions
## Build a project

1. Open **Projects → New project** and enter a name, currency, price base year and dataset source. For emissions or energy studies, define the boundary and a functional product if you need intensity.
2. In **Data Manager**, enter **Periods** in planning order and add **Products**. Define each quantity unit and kg per unit where appropriate. For example, one tonne has a mass conversion equal to 1,000 kg per tonne.
3. Add **Nodes** with both coordinates when available. Configure existing or candidate **Facilities** at those IDs. Facility construction is a one-time cost and fixed operating cost recurs when open.
4. Add **Technologies** at processing nodes. Enter maximum activity per period, the activity unit, any technology installation cost, capacity modules and operating factors. In **Conversion recipes**, enter a positive coefficient for each input and output. Each coefficient is product units per activity unit.
5. Add mode-specific **Routes** by product and enter capacity, losses and operating factors. Enter road or other transport distance when known. Distance can use manually entered values, an imported measured road matrix, projected planar coordinates in km, or WGS84 great-circle distance.
6. Add **Supply** and **Demand** by node, product and period. Enter **Storage** for carryover and **Disposal** for bounded waste outlets. If a coproduct has production, provide demand, stock capacity, a consuming process or a disposal outlet.
7. Use **Validate**. Resolve duplicate IDs, invalid references, mis-scaled factors and recipe errors. Use **Parameter sources** to record assumptions, units, year and range by field.

In **Network Designer**, add and edit nodes or routes, select elements for details, and filter by product, period, scenario and node type. Routes with dispatch are thicker and have a solid green line after a run. The network uses supplied coordinates when available and a schematic otherwise.

## Spreadsheet and file exchange

**Projects → Import file** accepts an exported RESCO JSON or the Excel template. The template opens with the known-answer teaching benchmark. Its **Guide** and **Dictionary** describe workbook fields. For your own study, replace sample rows, set the classification to **User data**, and keep the sheet names and first-row field keys. Enter plain values, with sheet keys and IDs as text. The project/schema version appears in the Project sheet. The app accepts decimal points, genuine numbers and boolean values. Paste spreadsheet formula results as values for import.

Use **Import CSV** on a data table to replace that table after verification and confirmation. Use comma delimiters, double quotes for escaped text, and exact field-key headers. **Export CSV** supplies the proper headers. JSON is the most complete backup. Excel exports include typed, plain-value sheets. The maximum imported file is 8 MiB.

**Save project** writes to this site’s local browser database. Use **Projects** to reopen, copy or delete saved projects. A new deployment path or browser profile gets a separate workspace. Keep a JSON backup for portability and restoration after clearing browser data.

## Optimization modes

| Mode | Use |
|---|---|
| Deterministic | Solve base data or one selected input scenario. Choose the objective. |
| Independent scenario comparison | Re-optimize the base and each case independently. Read the cost, emissions and status in **Scenarios & Pareto**. |
| Two-stage stochastic | Use shared facility and capacity choices with scenario-specific operations. Probabilities must sum to one. For audited cost studies, optionally compute EVPI and VSS. |
| Multistage stochastic | Supply one Histories row for every scenario and period. Decisions and effective data are shared within each information node. |
| Budgeted robust cost | Set positive upward costDeviation values on supplies and routes. Set Γ, or turn on Full box. |
| One-at-a-time sensitivity | Sweep one demand, supply, dispatch-cost or carbon-price input with explicit multipliers. |
| Lexicographic cost and GHG | Minimize the primary axis, constrain its attained value within tolerance and minimize the secondary axis. |
| Finite-scenario robust | Minimize worst-case modeled cost with shared investment. Define the scenarios that the design should withstand. |
| Cost–GHG Pareto sampling | Add an inventory boundary, choose the number of grid points or optional ε endpoints, and read the audited points and rejected attempts. |
| Normalized weighted cost–GHG | In deterministic mode choose the weighted objective, with cost weight from 0 to 1. The other weight is its complement. |

Create named rows in **Scenarios**. In **Scenario overrides**, specify a target table, record ID, field and replacement value. Examples include `supplies/S1/limit`, `demands/D1/quantity`, `technologies/TA/cost` and `facilities/A/availability`. **Project** is the case-sensitive record ID for `settings/carbonPrice`. For data already tied to a period, leave the override period scope blank. See the technical reference for allowed fields.

Keep the default hard demand where requirements are fixed. With **Allow demand shortfall**, use an explicit penalty or a service objective to express the cost or priority of unmet demand. Use the relative gap as a fraction, for example 0.01 for 1%. The time limit is shared by model passes. **Cancel** stops the dedicated worker. Save the project independently of a solver run.

## Review and export

Check the run status before interpreting the results. **Optimal within solver tolerances** requires a verified feasible vector and a closed gap within numerical precision in MIP runs. **Feasible within requested MIP gap** includes a native gap-based stop with residual uncertainty. **Feasible incumbent** indicates an audited solution with optimality unproven. Compare the time limit, reported gap and bound if present. Inspect facility, expansion, inventory, demand and route output. In shared designs the scenario selector displays audited recourse for each trajectory.

Use **JSON** for a complete analysis record, **Excel** for the summary and detail sheets, **CSV** for operations, **Print report** for a local HTML report, or **Model LP** for the exact selected pass. Open the HTML report in a browser and use its print dialog to save PDF. Comparison summaries and Pareto points appear in **Scenarios & Pareto**. A single selected pass has a full operations dashboard and LP export.

## Economic analysis

In **Project settings** specify the cost year, price basis and a decimal discount rate. Define the financial output product and choose a levelized indicator when justified by its quantity unit. In **Cash flows**, enter a complete schedule from year zero through the final year. Enter annual cost, revenue, tax, credits, net working-capital movements and saleable quantities. Use either total OPEX or separated fixed and variable OPEX on any one row. Set financing and reinvestment rates for MIRR if they differ from the discount rate. Then open **Economic Analysis → Calculate**. The module reads the entered schedule independently of the optimized planning periods. Add the applicable tax, inflation and credit assumptions to the project alongside the data.

## Research Workbench

Open **Research Workbench** to run a separate chronological energy case or environmental screening inventory. The energy editor accepts the included JSON format and supports solar availability or irradiance, wind availability or speeds and a curve, conversion capacity, transfer and fixed per-period demand. Electricity flows are MWh and mass flows are kg. Use finite power and mass flow rates, hours for period duration, and well-defined opening and terminal stock. Check the original unit cost and data source assumptions. Choose **Results JSON** for the complete output or **Model LP** for the instantiated model. Save study inputs separately with **Download study JSON**.

In **Environmental screening**, choose a system boundary, functional quantity, GWP factors and horizon, allocation and activity data. The workbook example uses synthetic factors and records the GWP source. The workflow provides an inventory calculation for screening. Returns include totals, intensity, renewable share and attributed activity stages.

Use the **فارسی** or **English** switch. Most application controls and primary result labels are translated. Input identifiers, original example descriptions and some technical diagnostics retain their source language. Use the template Dictionary for interchange keys.


## 6. Geographic editor and data provenance
Choose Geographic map under Network Designer. Place/drag is a draft; Apply coordinates commits changes. WGS84 great-circle distance is not a road route. Import measured distances as `routeId,distanceKm`; review overrides after moving nodes. In Research Workbench → Data Hub select a provider and fetch explicitly; inspect response, date, missing values and units. Export registry JSON. World Bank indicators are national context, not plant demand. Open-Meteo terrain data are not engineering surveys. Do not silently substitute missing values with zero. ATB/EFDB records are manual reference entries, not automatic live cost feeds.

## 7. Risk Lab and Research Report
Risk Lab studies base data (not scenario overrides). Use fixed seed and 1–200 network samples; record the uniform ranges and optional route outage. Fixed design retains nominal investment, adaptive design reoptimizes with perfect information. Compare matched draws, report infeasible/timeout counts and only interpret cost statistics conditional on audited optima. Financial risk draws use a separate simplified discounted cash-flow model. Export inputs and results before closing. In Research Report, missing results are missing, not zero. Separate material, energy, environmental and financial results are not a coupled model. SHA-256 checks serialization integrity, not truth or authenticity.

## 8. Troubleshooting and study quality
If infeasible, inspect demand, supply, routes, conversion yields, period capacity, storage and caps; isolate scenarios. Do not treat a feasible incumbent as proven optimal. An LP may show no MIP gap. For a stalled offline download, retain verified files, reconnect, retry and save diagnostics. Use original data and code license terms; do not include private data in a public repo. For research publication, compare against an independently formulated oracle, not simply another solver on the same matrix. See the course and validation folder.
