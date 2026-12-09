# Mathematical reference | formulation and audit

## Reading note
This reference reproduces the mathematical documentation supplied in the research repository. Historical version headings refer to the formulation history, not a new release. v2.0.4 preserves the underlying solver and model modules. Equations are supplied in the editable Markdown as LaTeX; the printable HTML uses offline MathML where supported. Use LP export to inspect an instantiated model.


Version 1.5.0 · Physical material networks and chronological energy planning

## Sets, symbols and units

Let \(N\) be nodes, \(P\) products, \(T=(1,\ldots,H)\) ordered periods, and \(\Omega\) named scenario trajectories. Candidate and existing facilities are a subset \(F\subseteq N\). Each technology \(k\) belongs to a node \(n(k)\). Each directed route \(a\) has origin \(o(a)\), destination \(d(a)\), product \(p(a)\), mode and its own upper bound. Supplies, demand and disposal are keyed by node, product and period. Storage is keyed by node and product.

| Symbol | Domain and physical meaning |
|---|---|
| \(y_{ft},b_{ft}\) | Binary facility open and newly built. Existing facilities have \(y_{ft}=1\) and \(b_{ft}=0\). |
| \(z_{kt},h_{kt}\) | Binary installed and newly installed for an optional technology. |
| \(e_{kt}\) | Nonnegative integer capacity modules added. |
| \(x_{at\omega},s_{jt\omega},d_{jt\omega},u_{jt\omega},w_{jt\omega},I_{npt\omega}\) | Nonnegative dispatch, procurement, demand served, shortfall, disposal and end stock in declared product units. |
| \(q_{kt\omega}\) | Nonnegative technology throughput in the declared activity unit. |
| \(v_{kt\omega}\) | Binary run decision when a positive minimum use applies. |
| \(\eta\) | Nonnegative upper bound on scenario costs for the minimax model. |

Currency and price base year are shared within a project. Rates multiply product units, activity units or product-unit-km as indicated on the input rows. GHG, energy and water use kg CO₂e, kWh and m³. Capacity is an amount per modeled period. The optimization sums costs across periods. The separate financial module applies discounting.

## Strategic design and capacity

Initialize a candidate with \(y_{f0}=0\), and impose \(y_{ft}-y_{f,t-1}=b_{ft}\). Initialize optional technologies with \(z_{k0}=0\), and impose \(z_{kt}-z_{k,t-1}=h_{kt}\). Require \(z_{kt}\le y_{n(k),t}\) when the host is a facility. Readiness \(r_{kt}\) equals \(z_{kt}\) for optional technology, \(y_{n(k),t}\) for standard technology at a facility, and one at other nodes. With maximum module count \(\bar E_k\), module size \(\Delta_k\), base capacity \(B_{kt\omega}\) and availability \(\alpha_{n(k)t\omega}\),

$$
\sum_{\tau\le t}e_{k\tau}\le \bar E_k r_{kt}, \qquad
K_{kt\omega}=\alpha_{n(k)t\omega}\Big(B_{kt\omega}r_{kt}+\Delta_k\sum_{\tau\le t}e_{k\tau}\Big),\qquad q_{kt\omega}\le K_{kt\omega}.
$$

For a minimum use fraction \(\ell_k\), define \(M=\alpha_{n(k)t\omega}(B_{kt\omega}+\Delta_k\bar E_k)\). Impose \(q\le Mv\) and \(q\ge\ell_k K-\ell_k M(1-v)\). For route, supply, service, disposal or stock involving a facility, the analogous activation inequality is activity \(\le U y\) where \(U\) is its physical bound. Use the applicable bound for both ends of a route. At availability zero all actual flows involving the node and local handling stop. Stored quantity can carry forward with normal losses. Positive fractional availability derates technology throughput. Capital outlays satisfy any period or horizon budget.

## Material balance and demand

At each node, product, period and scenario, balance inputs and outputs. With route loss \(\rho\) and product conversion coefficients \(\gamma^\pm\),

$$
\sum s+\sum_{a:d(a)=n,\,p(a)=p}(1-\rho_a)x_a
+\sum_{k:n(k)=n}(\gamma^+_{kp}-\gamma^-_{kp})q_k + I^{\rm available}
=\sum d+\sum_{a:o(a)=n,\,p(a)=p}x_a+\sum w+I.
$$

Initial available stock is entered explicitly. Later available stock is \((1-\delta_t)I_{t-1}\). Stock and disposal have finite bounds. Terminal stock has a user-supplied lower bound. Routes dispatch and arrive within the same period. For hard demand, \(d=D\). Optional shortfall imposes \(d+u=D\). Service loss averages \(u/D\) over positive-demand rows with their declared priorities. Service is undefined if all demands are zero. Cycles use the same network equations and finite bounds.

Conversion coefficients mean product units per activity unit. When every recipe component has a compatible mass conversion \(m_p\) in kg per unit, check \(\sum_p m_p\gamma^+_{kp}\le\sum_p m_p\gamma^-_{kp}\). Any untracked process loss should be covered by calibrated yields. Track waste and coproducts explicitly when they are relevant to the study.

## Ledger and objectives

Capital charges apply to facility construction, technology installation and added capacity. Operating costs apply to open facilities, procurement, processing, dispatch, storage and disposal. Transport coefficients combine base per dispatched unit and the distance factor multiplied by user-supplied or great-circle distance. Optional carbon price multiplies aggregated GHG. Total modeled cost \(C\) equals capital plus operating cost including the carbon charge plus shortfall penalty. Revenue multiplies served quantities by their prices. The profit objective minimizes capital and operating cost minus revenue. Shortfall penalties stay outside accounting profit.

Energy \(E\), renewable energy \(E_R\), GHG \(G\) and water are linear activity inventories. GHG and energy can have period or horizon caps, applied by scenario. Calculate \(E_R/E\) if \(E>0\) and GHG intensity per served unit of the user-designated functional product. Disposal and production keep separate product units. The declared accounting boundary sets which activities the factors cover.

Single objectives minimize cost, CAPEX, OPEX, transport, energy, GHG, negative profit or weighted shortfall. The latter two signs refer to the internal minimization objective. A raw gap or bound always applies to that objective.

## Uncertainty and Pareto analysis

Deterministic mode uses one data case. Independent scenario comparison solves design and operations separately. The two-stage stochastic counterpart uses one copy of all investment decisions, with unrestricted scenario-specific operational recourse after an entire trajectory is revealed:

$$
\min\sum_{\omega\in\Omega}\pi_\omega C_\omega(y,z,e,x_\omega,q_\omega,\ldots),\qquad\sum_\omega\pi_\omega=1.
$$

Nonanticipativity follows from shared design variables for every investment period. Require feasibility in all supplied trajectories. For the finite adjustable robust model use \(\min\eta\) with \(\eta\ge C_\omega\) for each trajectory. Its protection covers the supplied scenario set. Probabilities are needed for stochastic optimization. If the stochastic cost and independent scenario solves have verified optimal status and negligible gaps, compute \(\mathrm{EVPI}=C_{\rm SP}-\sum_\omega\pi_\omega C_\omega^{\rm perfect}\).

For VSS, take the probability-weighted mean of each uncertain input after period-specific substitutions. Solve that deterministic mean-input network. Fix its first-stage decisions and evaluate optimal recourse over the original trajectories. Compute \(\mathrm{VSS}=C_{\rm EEV}-C_{\rm SP}\) when both costs have audited optimal status and negligible gaps. The reported value depends on which optimal mean-input design is returned when several tie. A mean-input design that is infeasible across the original scenarios is recorded as such.

Payoff anchors minimize each axis and then refine the other axis with a tolerance on the attained minimum. Given estimated ideal \(i_j\) and payoff ranges \(r_j\), weighted mode minimizes \(\sum_j\lambda_j(f_j-i_j)/r_j\) for cost and GHG. Numerically constant axes contribute zero. ε sampling minimizes \(C\) subject to \(G\le\varepsilon+\tau\), then minimizes \(G\) with \(C\le C^*+\tau\). The tolerance is \(5\times10^{-6}+10^{-9}|v|\). The app filters duplicate and dominated points within tolerance and shows infeasible or unproven attempts in diagnostics. Both approaches return a sampled set. A weighted sum can omit unsupported MILP points. [Mavrotas (2009)](https://doi.org/10.1016/j.amc.2009.03.037)

## Audit and finance

The primal audit checks each bound, row and objective independently of the native solver's pass/fail test. Its inequality and objective tolerance is \(2\times10^{-6}+10^{-9}\max(|a|,|b|)\). Integer deviation is limited to \(2\times10^{-6}\). A separate calculation accumulates the activity ledger and reconciles the objective. The solver uses a fixed random seed and the WASM wrapper's single thread. Model equivalence may permit multiple feasible optima. [HiGHS options](https://ergo-code.github.io/HiGHS/stable/options/definitions/)

Cash flow in year \(y\) equals revenue plus salvage minus CAPEX, OPEX, tax and net working-capital contributions. \(NPV=\sum_y CF_y/(1+r)^y\). Conventional IRR solves NPV equal to zero for one negative-to-positive sign change. Payback is the first cumulative crossing with linear within-year interpolation. A constant break-even price is discounted net cost divided by discounted output. LCOE requires kWh or MWh and LCOH requires user-declared hydrogen in kg. LCOA uses user-declared ammonia in kg or tonnes. MFSP uses the declared selling unit. Real or nominal entered prices, tax payments and discount assumptions must be consistent. [NLR levelized cost definitions](https://samrepo.nlr.gov/help/mtf_lcoe.html)

## Budgeted unit-cost uncertainty

For each positive deviation on procurement and on route dispatch in each period, let nonnegative exposure Yᵢ be dispatch or procurement quantity times the upper unit-cost increase. Route deviations apply to the per-dispatch cost. Distance-based terms stay at nominal values. Minimize nominal total cost plus the protection term

$$
\max_{0\le u_i\le1,\ \sum_i u_i\le\Gamma}\sum_i Y_i u_i
= \min_{p,q_i\ge0}\Gamma p + \sum_i q_i \quad\text{subject to }p+q_i\ge Y_i.
$$

Γ is global across the listed exposures. Γ=0 reproduces the selected nominal data case. Full Box applies each upper increase. The independent ledger sorts the Yᵢ and adds whole largest exposures and the fractional portion of the next. The reported premium for the chosen strategy is distinct from the difference between audited objective values at the nominal and robust optima. The strategy is static across cost realizations. Coefficients in hard constraints, correlations between continuous exposures and adaptive decisions under a continuous uncertainty set are outside this model. [Bertsimas and Sim, 2004](https://doi.org/10.1287/opre.1030.0065)

## Multistage policies and the tail of cost

A trajectory is a leaf with probability πω. A period–history pair defines an information node. Each leaf has a complete sequence of nodes. Two paths sharing a node have the same ancestor and the same effective current inputs. The node’s unconditional probability is the sum of its leaf probabilities, and the conditional probability is its mass divided by its parent’s mass. For every choice that occurs at t, including operations and capital, use equality x(t,ω) = x(t,ω′) when the two next decisions have the same observed history at t. Continuity and irreversible investment constraints remain on each trajectory. A path can respond to the current node’s data before action. The spreadsheet must model the revelation time consistently.

For expected cost plus risk, with confidence α and λ between 0 and 1, use

$$
\min (1-\lambda)\sum_\omega\pi_\omega C_\omega
+\lambda\left(v+\frac{1}{1-\alpha}\sum_\omega\pi_\omega w_\omega\right),
\qquad w_\omega\ge C_\omega-v,\quad w_\omega\ge0.
$$

Cω is the independently reconciled total cost for that leaf. VaR is the lower empirical α-quantile and reported CVaR is the mean of the upper probability mass 1−α, including partial mass at the quantile. The app reports mean, variance and tail metrics for the selected policy separately from its objective. EVPI and VSS use risk-neutral two-stage runs with audited optimal subproblems only. [Rockafellar and Uryasev, 2000](https://doi.org/10.21314/JOR.2000.038)

Lexicographic cost–GHG runs solve the first axis to solver tolerance before holding its bound and minimizing the second. Sensitivity runs repeat the chosen input variation and report each solver status. These runs can return partial results under the common time budget. A full grid of an exact discrete efficient frontier is beyond the scope of the implemented sampling.

## Chronological energy capacity planning

The independent energy model uses buses, a finite sequence of intervals of length hₜ in hours, and separate balances for electricity (MWh), hydrogen (kg) and ammonia (kg). Installed capacity is existing plus a bounded nonnegative addition x. Investment costs apply to additions. Variable costs apply to actual production, charging and transfer. An optional capital budget limits the same one-time additions. Land limits sum current and added MW times the technology-specific area. No period weighting is assumed.

For generator g, production and curtailment sum to hₜa(g,t) times installed MW. Solar a is an entered availability or the smaller of one and (mean W/m² divided by 1000) times a declared performance ratio. Wind a uses an entered availability or the normalized cubic interpolation between cut-in and rated speeds. It is zero below cut-in and at or above cut-out, and one between rated and cut-out. These are aggregate planning curves. [NREL PVWatts documentation for detailed model alternatives](https://pvwatts.nrel.gov/)

A directional transfer sending f units uses f at the origin and adds (1−ℓ)f at the destination. Its capacity is hourly rate multiplied by duration. For mass links a declared conditioning intensity kWh/kg consumes electricity at the origin. Storage obeys

$$
I_t = (1-\delta)^{h_t}I_{t-1} + \eta_{in}c_t - d_t/\eta_{out}.
$$

Input c and output d have separate hourly power or mass-rate limits multiplied by duration. A binary switch bars simultaneous charge and discharge at an asset. Energy or mass capacity bounds end stock, opening stock is an input and the final bound is a minimum. This lumped model applies standing losses to carried-in inventory. For long intervals, subperiod scheduling is a separate engineering decision.

Electrolysis produces X kg H₂ with demand kX/1000 MWh and withdrawal wX kg water. The screen enforces at least 33.33 kWh/kg H₂ and the theoretical mass ratio 18.01528/2.01588 for water. Plant-specific use can be higher. Ammonia synthesis consumes 3M(H₂)/(2M(NH₃)) × Y kg hydrogen and the complementary nitrogen mass for Y kg NH₃, with its own energy and nitrogen costs. Bus water and nitrogen availabilities have hourly bounds. For each carrier the sum of transported arrivals, generation, conversion outputs and discharge less sends, conversion inputs and charging equals hard interval demand. Electrolysis efficiency, compression, synthesis, stoichiometry and delivery are documented separately in the result ledger. Results demonstrate physical consistency at planning resolution. They depend on calibrated equipment data and off-take assumptions. [DOE technical targets for PEM electrolysis](https://www.energy.gov/cmei/fuels/technical-targets-proton-exchange-membrane-electrolysis) · [IEA ammonia roadmap](https://www.iea.org/reports/ammonia-technology-roadmap)

## Environmental screening and extended finance

For activity i with quantity Aᵢ, per-unit emissions of CO₂, CH₄ and N₂O, and an allocation share f, the reported characterized total is the sum of fAᵢ times the CO₂ factor plus CH₄ and N₂O factors times their respective GWP. Record the version and time horizon of GWP and preserve the declared geographic and system boundary. The intensity divides by entered functional output. The same allocation is applied to energy, water, land and waste. Non-renewable energy is the arithmetic residual of total minus renewable energy. Independent inventories are screening calculations separate from the network environmental coefficients. [IPCC AR6 WGI Table 7.15](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-7/) · [ISO 14040 overview](https://www.iso.org/standard/37456.html)

Profitability index divides discounted positive net flows by discounted outlays. MIRR is the terminal value of positive flows at the specified reinvestment rate divided by the discounted value of outlays at the financing rate, raised to 1/N minus one. Both require adequate nonzero denominators. Unit cost uses undiscounted net expenditures divided by undiscounted output. Levelized cost and minimum selling price use discounted net expenses divided by discounted delivered quantity. The app uses entered taxes and credits and a sensitivity table at five nearby nonnegative discount rates. Its annual cash-flow module is separate from network investment optimization.
