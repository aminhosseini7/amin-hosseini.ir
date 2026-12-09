# Limits of RESCO Studio 1.5.0

RESCO supports transparent research and teaching LP/MILP models. Users supply calibrated engineering and economic data for site and plant decisions. Industrial model calibration and external domain review remain open.

| Area | Scope in this release | Remaining work |
|---|---|---|
| Biological feedstocks and fuels | Generic recipes and physical product balances, with biomass, ethanol and illustrative used-oil SAF examples. | Calibrated feedstock logistics and process-specific HEFA, ATJ, FT, PtL, biodiesel or renewable diesel datasets and formulations. |
| Energy assets | Solar and wind availability, storage, small integrated electrolyzer/ammonia network and user-specified transfer losses. | Temperature/tilt and detailed turbine or wake effects, process dynamics, detailed hydrogen transport hydraulics, sustainable nitrogen sourcing and engineering-grade economics. |
| Capacity and finance | Discrete multi-period material investments and expansion, and continuous one-time energy capacity additions. Separate finance model with yearly entered cash flows. | Retirement, explicit construction lead times, learning and aging, depreciation and a calibrated contiguous year of dispatch. |
| Uncertainty | Finite-scenario recourse, multistage policy, expected cost and CVaR, static cost coefficient budgets. | Robust demand and capacity constraints, continuous adjustable recourse, scenario generation or reduction, decomposition and stochastic sensitivity. |
| Trade-off analysis | Two cost–GHG axes, normalized weighted sum, lexicographic runs, sampled ε levels and individual input sensitivity. | Goal programming, AUGMECON and comprehensive exact frontiers. |
| GIS | WGS84 positions, projected km, entered distances, measured road-matrix import and points/straight edges in GeoJSON. | Download or compute a road route automatically, import a coordinate-reference system, preserve full road alignment geometry, or perform land suitability analysis. |
| Environmental accounting | Linear model activities and declared factors, plus separate gas-characterization screening and a functional unit. | Multi-impact datasets, complete cradle inventories, end-of-life and independent ISO review. |
| Datasets | Synthetic teaching cases and two days of public NASA weather combined with illustrative inputs. | Public full-year dataset studies and industrial validation for Australia and the other technology-specific use cases. |
| Product | English/Persian layout and common controls, local project storage and offline runtime. | Finish specialized diagnostic translation and user-input localization. Browser verification covers headless desktop engines and narrow mobile layouts. |
| Performance | A bounded, single-threaded solver in a worker. Activity reports and diagrams limit on-screen rows. | Browser and system memory limits apply. Storage caches can be evicted. Browser payload measurements are local. Production deployment, live weak-network throttling and physical-device profiling remain open. |
| Ownership | Project credit, software citation package, and third-party notices. | Owner approval of public release and software license, public release date and any externally issued DOI. |

Experimental engineering assumptions apply to the chronological plant and lifecycle screening instances. Their outputs are identified by their source and case classification.


## Deployment reliability update 1.5.1
See [release notes](CHANGELOG-1.5.1.md) and [Persian deployment guide](DEPLOYMENT-1.5.1-FA.md). Scientific formulations unchanged. Offline persistence depends on the browser. Real-host and browser regression remain unverified.


## Release candidate 1.6.0
See [1.6 research and annual energy guide](RESEARCH-1.6.0.md). Time horizon now supports up to 8,784 chronological periods within the existing sparse limits. Annual weather endpoint, browser persistence, actual deployment and industrial case validation remain unverified. Physical totals and cost screening are not LCA or engineering-grade LCOE.

## 1.7.0 Data Hub
Public API client paths are implemented; real API, CORS, storage persistence and browser verification remain open. Cost and emission factors are user-transcribed, not verified price feeds. National indicators and terrain are contextual and do not automatically alter models. SHA-256 is an integrity check, not proof of source authenticity. See DATA-HUB-1.7.0.md.

## Risk Lab 1.9.0
Synthetic uniform independent inputs, one persistent route outage, fixed nominal investment or perfect-information redesign, operations reoptimized per sample, conditional statistics on audited optimal cases, and standalone simplified NPV. No calibrated probabilities, correlated disruption recovery, or production/browser confirmation. See RISK-LAB-1.9.0.md.
