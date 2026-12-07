# RESCO Studio mathematical model

Version 1.0.0 · Physical renewable fuel and biomass network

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

For VSS, take the probability-weighted mean of each uncertain input after period-specific substitutions. Solve that deterministic mean-input network. Fix its first-stage decisions and evaluate optimal recourse over the original trajectories. Compute \(\mathrm{VSS}=C_{\rm EEV}-C_{\rm SP}\) when both costs have audited optimal status and negligible gaps. The reported value depends on which optimal mean-input design is returned when several tie. A mean-input design that is infeasible across the original scenarios is recorded as such. Budgeted polyhedral uncertainty is planned.

Payoff anchors minimize each axis and then refine the other axis with a tolerance on the attained minimum. Given estimated ideal \(i_j\) and payoff ranges \(r_j\), weighted mode minimizes \(\sum_j\lambda_j(f_j-i_j)/r_j\) for cost and GHG. Numerically constant axes contribute zero. ε sampling minimizes \(C\) subject to \(G\le\varepsilon+\tau\), then minimizes \(G\) with \(C\le C^*+\tau\). The tolerance is \(5\times10^{-6}+10^{-9}|v|\). The app filters duplicate and dominated points within tolerance and shows infeasible or unproven attempts in diagnostics. Both approaches return a sampled set. A weighted sum can omit unsupported MILP points. [Mavrotas (2009)](https://doi.org/10.1016/j.amc.2009.03.037)

## Audit and finance

The primal audit checks each bound, row and objective independently of the native solver's pass/fail test. Its inequality and objective tolerance is \(2\times10^{-6}+10^{-9}\max(|a|,|b|)\). Integer deviation is limited to \(2\times10^{-6}\). A separate calculation accumulates the activity ledger and reconciles the objective. The solver uses a fixed random seed and the WASM wrapper's single thread. Model equivalence may permit multiple feasible optima. [HiGHS options](https://ergo-code.github.io/HiGHS/stable/options/definitions/)

Cash flow in year \(y\) equals revenue plus salvage minus CAPEX, OPEX and tax. \(NPV=\sum_y CF_y/(1+r)^y\). Conventional IRR solves NPV equal to zero for one negative-to-positive sign change. Payback is the first cumulative crossing with linear within-year interpolation. A constant break-even price is discounted net cost divided by discounted output. LCOE requires kWh or MWh and LCOH requires user-declared hydrogen in kg. MFSP uses the declared selling unit. Real or nominal entered prices, tax payments and discount assumptions must be consistent. [NLR levelized cost definitions](https://samrepo.nlr.gov/help/mtf_lcoe.html)
