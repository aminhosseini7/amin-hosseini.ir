export const COST_PARTS = ['facility', 'installation', 'expansion', 'fixed', 'procurement', 'processing', 'transport', 'storage', 'disposal', 'carbon', 'shortage'];
export const OBJECTIVES = {
  cost: 'Minimize total modeled cost',
  capex: 'Minimize capital spending',
  opex: 'Minimize operating cost',
  transport: 'Minimize transportation cost',
  energy: 'Minimize energy use',
  emissions: 'Minimize modeled GHG',
  water: 'Minimize modeled water use',
  profit: 'Maximize modeled profit',
  service: 'Maximize weighted demand service',
  weighted: 'Normalized cost–GHG weighted sum',
};

export const MODES = {
  deterministic: 'Deterministic',
  scenarios: 'Independent scenario comparison',
  stochastic: 'Two-stage stochastic',
  multistage: 'Multistage stochastic',
  robust: 'Finite-scenario robust',
  budgeted: 'Budgeted robust cost',
  sensitivity: 'One-at-a-time sensitivity',
  lexicographic: 'Lexicographic cost and GHG',
  pareto: 'Cost–GHG Pareto sampling',
};

export const STATUS_LABELS = {
  optimal: 'Optimal within solver tolerances',
  gap_satisfied: 'Feasible within requested MIP gap',
  feasible: 'Feasible incumbent · optimality unproven',
  infeasible: 'Infeasible',
  infeasible_or_unbounded: 'Infeasible or unbounded',
  unbounded: 'Unbounded',
  time_limit: 'Time limit without incumbent',
  numerical_error: 'Numerical or audit error',
  solver_failure: 'Solver failure',
  cancelled: 'Cancelled',
  invalid_input: 'Invalid or incomplete input',
  analysis_complete: 'Analysis completed',
  analysis_partial: 'Analysis incomplete',
};

export const COST_MODES = ['robust', 'budgeted', 'sensitivity', 'pareto', 'lexicographic'];
export const SENSITIVITY_FIELDS = { demands: 'quantity', supplies: 'limit', routes: 'cost', settings: 'carbonPrice' };
