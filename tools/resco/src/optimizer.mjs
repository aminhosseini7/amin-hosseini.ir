import { meanScenarioParameters, normalizeProject, RELEASE, validateProject } from './project.mjs';
import { audit, buildNetwork, OBJECTIVES, solutionDetails, toHighsData, toLp, tolerance } from './network-model.mjs';

export const HIGHS_PACKAGE = '1.16.0';
export const MODES = {
  deterministic: 'Deterministic',
  scenarios: 'Independent scenario comparison',
  stochastic: 'Two-stage stochastic',
  robust: 'Finite-scenario robust',
  pareto: 'Cost–GHG Pareto sampling',
};

const TERMINATIONS = {
  7: 'optimal', 8: 'infeasible', 9: 'infeasible_or_unbounded', 10: 'unbounded',
  11: 'objective_bound', 12: 'objective_target', 13: 'time_limit', 14: 'iteration_limit',
  16: 'solution_limit', 17: 'interrupted', 18: 'memory_limit', 19: 'interrupted',
};

export const STATUS_LABELS = {
  optimal: 'Optimal',
  feasible: 'Feasible incumbent · optimality unproven',
  infeasible: 'Infeasible',
  infeasible_or_unbounded: 'Infeasible or unbounded',
  unbounded: 'Unbounded',
  time_limit: 'Time limit reached',
  numerical_error: 'Numerical or audit error',
  solver_failure: 'Solver failure',
  cancelled: 'Cancelled',
  invalid_input: 'Invalid or incomplete input',
  analysis_complete: 'Analysis completed',
  analysis_partial: 'Analysis incomplete',
};

const number = (v, name, min, max) => {
  if (!Number.isFinite(v) || v < min || v > max) throw new Error(`${name} must be between ${min} and ${max}.`);
  return v;
};

export function runSettings(input = {}) {
  const mode = input.mode ?? 'deterministic';
  const objective = input.objective ?? 'cost';
  if (!Object.hasOwn(MODES, mode) || !Object.hasOwn(OBJECTIVES, objective)) throw new Error('Unknown mode or objective.');
  if (mode === 'robust' && objective !== 'cost') throw new Error('The finite-scenario robust mode minimizes worst-case modeled cost.');
  if (mode === 'pareto' && objective !== 'cost') throw new Error('Pareto sampling uses both cost and modeled GHG.');
  if (objective === 'weighted' && mode !== 'deterministic') throw new Error('The weighted sum is available for deterministic runs.');
  if (objective === 'service' && !input.allowShortage) throw new Error('Enable demand shortfall before optimizing the demand service objective.');
  const points = number(input.points ?? 7, 'Pareto grid size', 2, 21);
  if (!Number.isInteger(points)) throw new Error('Pareto grid size must be an integer.');
  const epsilonMin = input.epsilonMin == null ? null : number(input.epsilonMin, 'Minimum ε', 0, 1e20);
  const epsilonMax = input.epsilonMax == null ? null : number(input.epsilonMax, 'Maximum ε', 0, 1e20);
  if (epsilonMin !== null && epsilonMax !== null && epsilonMin > epsilonMax) throw new Error('Minimum ε exceeds maximum ε.');
  return { mode, objective, scenario: input.scenario || null, allowShortage: input.allowShortage === true,
    timeLimit: number(input.timeLimit ?? 20, 'Analysis time limit', 0, 600),
    gap: number(input.gap ?? 0, 'Relative MIP gap', 0, 0.2),
    costWeight: number(input.costWeight ?? 0.5, 'Cost weight', 0, 1),
    points, epsilonMin, epsilonMax, valueMetrics: input.valueMetrics === true };
}

export function prepareInput(raw, input) {
  const p = normalizeProject(raw);
  const settings = runSettings(input);
  const { issues, warnings } = validateProject(p);
  const needsBoundary = ['energy', 'emissions', 'weighted'].includes(settings.objective)
    || settings.mode === 'pareto' || p.settings.emissionCap !== null || p.settings.energyCap !== null
    || p.settings.carbonPrice > 0 || p.periods.some((t) => t.emissionCap !== null || t.energyCap !== null)
    || p.overrides.some((o) => o.table === 'settings' && o.field === 'carbonPrice' && o.value > 0);
  if (needsBoundary && !p.settings.impactBoundary) issues.push('Enter an environmental accounting boundary before using impact objectives, caps or carbon pricing.');
  if (['scenarios', 'stochastic', 'robust'].includes(settings.mode) && !p.scenarios.length) issues.push('Define scenarios first.');
  if (settings.mode === 'stochastic' && (p.scenarios.some((s) => s.probability === null)
    || Math.abs(p.scenarios.reduce((s, r) => s + (r.probability ?? 0), 0) - 1) > 1e-8)) {
    issues.push('Enter positive scenario probabilities summing to one.');
  }
  if (settings.scenario && !p.scenarios.some((s) => s.id === settings.scenario)) issues.push('The selected scenario does not exist.');
  if (settings.allowShortage && settings.objective !== 'service' && p.demands.every((d) => !d.penalty)) {
    warnings.push('Demand shortfall is allowed. The base inputs apply no shortfall penalty.');
  }
  return { p, settings, issues, warnings };
}

export async function loadEngine(progress = () => {}) {
  progress({ phase: 'loading', message: 'Loading the HiGHS WebAssembly engine' });
  const { default: load } = await import('./vendor/highs.mjs');
  if (typeof process !== 'undefined' && process.versions?.node) return load({ print: () => {}, printErr: () => {} });
  const url = new URL('./vendor/highs.wasm', import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HiGHS download returned HTTP ${response.status}.`);
  const data = await response.arrayBuffer();
  if (data.byteLength < 8) throw new Error('The HiGHS WebAssembly file is incomplete.');
  progress({ phase: 'loading', message: 'Starting the downloaded engine', bytes: data.byteLength });
  return load({ wasmBinary: new Uint8Array(data), print: () => {}, printErr: () => {} });
}

function solverInfo(model, name) {
  try {
    const v = Number(model.info.get(name));
    return Number.isFinite(v) ? v : null;
  } catch { return null; }
}

export function invokeHighs(highs, data, { timeLimit = 20, gap = 0 } = {}) {
  const model = highs.createModel(data);
  const started = performance.now();
  try {
    model.options.set({ output_flag: false, time_limit: timeLimit, mip_rel_gap: gap, mip_abs_gap: 0,
      primal_feasibility_tolerance: 1e-7, dual_feasibility_tolerance: 1e-7, mip_feasibility_tolerance: 1e-7, random_seed: 0 });
    model.run();
    const code = model.getModelStatus();
    const termination = TERMINATIONS[code] ?? ([3, 4, 5].includes(code) ? 'numerical_error' : 'solver_failure');
    const supportPrimal = code === 7 || [11, 12, 13, 14, 16, 17, 18, 19].includes(code);
    const hasPrimal = supportPrimal && solverInfo(model, 'primal_solution_status') === highs.constants.solutionStatus.feasible;
    const x = hasPrimal ? model.getSolution().colValue : null;
    const status = x && termination !== 'optimal' ? 'feasible' : termination === 'optimal' && !x ? 'numerical_error' : termination;
    return { code, termination, status, x, objective: x ? model.getObjectiveValue() : null,
      gap: data.integrality && x ? solverInfo(model, 'mip_gap') : null,
      bound: data.integrality && (x || termination === 'time_limit') ? solverInfo(model, 'mip_dual_bound') : null,
      solverMs: performance.now() - started, wasmMemoryBytes: highs.memoryBytes };
  } finally { model.dispose(); }
}

async function optimizeOne(highs, p, options, budget, progress, title, detailed = true, meanParameters = null) {
  progress({ phase: 'solving', message: title });
  const start = performance.now();
  const m = buildNetwork(p, options, meanParameters);
  const timeLeft = Math.max(0, (budget.end - performance.now()) / 1000);
  const { x, ...solver } = invokeHighs(highs, toHighsData(m), { timeLimit: timeLeft, gap: options.gap });
  const output = { ...solver, size: m.size, modelOptions: { ...options }, objectiveName: OBJECTIVES[options.objective],
    elapsedMs: performance.now() - start };
  budget.passes += 1;
  for (const k of Object.keys(m.size)) budget.maxSize[k] = Math.max(budget.maxSize[k] ?? 0, m.size[k]);
  if (!x) return output;
  const check = audit(m, x, solver.objective);
  if (!check.valid) return { ...output, status: 'numerical_error', audit: check };
  const solution = solutionDetails(p, m, x, options);
  const delta = Math.abs(solution.ledger - solver.objective);
  const slackEpigraph = options.mode === 'robust' && solver.status === 'feasible' && solution.ledger <= solver.objective;
  if (delta > tolerance(solution.ledger, solver.objective) && !slackEpigraph) {
    return { ...output, status: 'numerical_error', audit: { ...check, valid: false, failures: ['Independent cost or impact ledger does not reconcile.'] } };
  }
  const metrics = { cost: solution.expected ?? solution.worstCase,
    emissions: solution.expectedGHG ?? (solution.scenarios.length === 1 ? solution.scenarios[0].emissions : null) };
  return { ...output, audit: { ...check, ledgerObjective: solution.ledger }, metrics,
    ...(meanParameters ? { meanDesign: Array.from(x.slice(0, m.designSize), (v, i) => m.variables[i].integer ? Math.round(v) : v) } : {}),
    ...(detailed ? { solution } : {}) };
}

const exactEnough = (r) => r.status === 'optimal' && (r.gap === null || r.gap <= 1e-8);
const within = (v) => 5e-6 + 1e-9 * Math.abs(v);
const resultSummary = (r) => ({
  status: r.status, termination: r.termination, objective: r.objective,
  cost: r.metrics?.cost ?? null, emissions: r.metrics?.emissions ?? null,
  gap: r.gap, elapsedMs: r.elapsedMs,
});

export function nonDominated(points) {
  const unique = [];
  for (const p of points) {
    if (!unique.some((q) => Math.abs(p.cost - q.cost) <= within(p.cost) && Math.abs(p.emissions - q.emissions) <= within(p.emissions))) unique.push(p);
  }
  return unique.filter((a) => !unique.some((b) =>
    b.cost <= a.cost + within(a.cost) && b.emissions <= a.emissions + within(a.emissions)
    && (b.cost < a.cost - within(a.cost) || b.emissions < a.emissions - within(a.emissions))
  )).sort((a, b) => a.emissions - b.emissions);
}

async function payoff(one, options) {
  const costFirst = await one({ ...options, objective: 'cost' }, 'Finding the minimum cost', false);
  const ghgFirst = await one({ ...options, objective: 'emissions' }, 'Finding the minimum GHG', false);
  const initial = [costFirst, ghgFirst];
  if (!initial.every(exactEnough)) return { initial, anchors: null };
  const costLimit = costFirst.metrics.cost + within(costFirst.metrics.cost);
  const ghgLimit = ghgFirst.metrics.emissions + within(ghgFirst.metrics.emissions);
  const costAnchor = await one({ ...options, objective: 'emissions', caps: [{ axis: 'cost', limit: costLimit }] }, 'Refining the cost anchor', false);
  const ghgAnchor = await one({ ...options, objective: 'cost', caps: [{ axis: 'emissions', limit: ghgLimit }] }, 'Refining the GHG anchor', false);
  const pair = [costAnchor, ghgAnchor];
  if (!pair.every(exactEnough)) return { initial: [...initial, ...pair], anchors: null };
  const ideal = { cost: costFirst.metrics.cost, emissions: ghgFirst.metrics.emissions };
  const nadir = { cost: Math.max(...pair.map((r) => r.metrics.cost)), emissions: Math.max(...pair.map((r) => r.metrics.emissions)) };
  return { initial: [...initial, ...pair], anchors: [
    { name: 'Minimum cost', ...costAnchor.metrics },
    { name: 'Minimum GHG', ...ghgAnchor.metrics },
  ], ideal, nadir };
}

export async function analyze(highs, raw, input = {}, progress = () => {}) {
  const { p, settings, issues, warnings } = prepareInput(raw, input);
  if (issues.length) return { status: 'invalid_input', issues, warnings };
  const start = performance.now();
  const budget = { end: start + settings.timeLimit * 1000, passes: 0, maxSize: {} };
  const one = (opts, message, detailed) => optimizeOne(highs, p, opts, budget, progress, message, detailed);
  const base = { ...settings, mode: 'deterministic', scenario: null };
  let outcome;
  if (settings.mode === 'scenarios') {
    const cases = [];
    let chosen = null;
    for (const sc of [{ id: null, name: 'Base inputs' }, ...p.scenarios]) {
      const r = await one({ ...base, scenario: sc.id }, `Solving ${sc.name}`, !chosen?.solution);
      cases.push({ id: sc.id, name: sc.name, ...resultSummary(r) });
      if (!chosen?.solution && r.solution) chosen = r;
      else if (!chosen) chosen = r;
    }
    outcome = { ...chosen, runs: cases, selectedCase: chosen.modelOptions.scenario,
      status: cases.every((r) => r.status === 'optimal') ? 'analysis_complete' : 'analysis_partial' };
  } else if (settings.mode === 'pareto' || settings.objective === 'weighted') {
    const deterministic = { ...base, scenario: settings.scenario };
    const anchors = await payoff(one, deterministic);
    if (!anchors.anchors) {
      outcome = { status: 'analysis_partial', payoff: [], runs: anchors.initial.map(resultSummary),
        issues: ['Both payoff anchors need audited optimal solves before generating a frontier or normalized weights.'] };
    } else if (settings.objective === 'weighted') {
      const costDelta = anchors.nadir.cost - anchors.ideal.cost;
      const ghgDelta = anchors.nadir.emissions - anchors.ideal.emissions;
      const cw = costDelta > within(anchors.ideal.cost) ? settings.costWeight / costDelta : 0;
      const ew = ghgDelta > within(anchors.ideal.emissions) ? (1 - settings.costWeight) / ghgDelta : 0;
      const offset = -cw * anchors.ideal.cost - ew * anchors.ideal.emissions;
      outcome = await one({ ...deterministic, costCoefficient: cw, emissionsCoefficient: ew, offset }, 'Solving the normalized weighted objective');
      Object.assign(outcome, { payoff: anchors.anchors, ideal: anchors.ideal, nadir: anchors.nadir });
    } else {
      const from = settings.epsilonMin ?? anchors.ideal.emissions;
      const to = settings.epsilonMax ?? anchors.nadir.emissions;
      if (from > to + within(to)) throw new Error('The chosen ε range is reversed.');
      const attempted = [];
      let selected = null;
      for (let i = 0; i < settings.points; i++) {
        const epsilon = from + (to - from) * i / (settings.points - 1);
        const slack = within(epsilon);
        const caps = [{ axis: 'emissions', limit: epsilon + slack }];
        const economic = await one({ ...deterministic, objective: 'cost', caps }, `Solving ε point ${i + 1} of ${settings.points}`, false);
        if (!exactEnough(economic)) {
          attempted.push({ epsilon, ...resultSummary(economic), accepted: false });
          continue;
        }
        const refinement = await one({ ...deterministic, objective: 'emissions', caps: [...caps,
          { axis: 'cost', limit: economic.metrics.cost + within(economic.metrics.cost) }] },
        `Refining ε point ${i + 1} of ${settings.points}`, selected === null);
        attempted.push({ epsilon, ...resultSummary(refinement), accepted: exactEnough(refinement) });
        if (exactEnough(refinement) && !selected) selected = refinement;
      }
      const points = nonDominated(attempted.filter((r) => r.accepted));
      const finished = attempted.every((r) => r.accepted || r.status === 'infeasible');
      outcome = { ...selected, points, runs: attempted, payoff: anchors.anchors, ideal: anchors.ideal, nadir: anchors.nadir,
        status: finished && points.length ? 'analysis_complete' : 'analysis_partial' };
    }
  } else {
    outcome = await one(settings, MODES[settings.mode] + ' solve');
    if (settings.mode === 'stochastic' && settings.valueMetrics && settings.objective === 'cost' && exactEnough(outcome)) {
      const comparisons = [];
      for (const s of p.scenarios) {
        const r = await one({ ...base, scenario: s.id }, `Perfect-information benchmark for ${s.name}`, false);
        comparisons.push({ ...resultSummary(r), exact: exactEnough(r), probability: s.probability, name: s.name });
      }
      if (comparisons.every((r) => r.exact)) {
        const sum = comparisons.reduce((a, r) => a + r.probability, 0);
        const perfect = comparisons.reduce((a, r) => a + r.probability * r.cost / sum, 0);
        const evpi = outcome.metrics.cost - perfect;
        outcome.evpi = evpi >= -within(perfect) ? Math.max(evpi, 0) : null;
        outcome.perfectInformationCost = perfect;
      }
      outcome.perfectInformationRuns = comparisons;
      const mean = await optimizeOne(highs, p, base, budget, progress, 'Solving with probability-weighted input parameters', false, meanScenarioParameters(p));
      outcome.meanInputRun = resultSummary(mean);
      if (exactEnough(mean)) {
        const compare = await one({ ...settings, fixedDesign: mean.meanDesign }, 'Evaluating the mean-input design across scenarios', false);
        outcome.fixedDesignRun = resultSummary(compare);
        if (exactEnough(compare)) {
          const benefit = compare.metrics.cost - outcome.metrics.cost;
          outcome.vss = benefit >= -within(outcome.metrics.cost) ? Math.max(benefit, 0) : null;
        }
      }
    }
  }
  return { ...outcome, requested: settings, warnings, passes: budget.passes, largestModel: budget.maxSize,
    elapsedTotalMs: performance.now() - start, modelVersion: RELEASE, solverVersion: highs.version.string,
    solverRevision: highs.version.gitHash, wrapperVersion: HIGHS_PACKAGE, analyzedAt: new Date().toISOString() };
}

export function exportModel(raw, input) {
  const { p, issues } = prepareInput(raw, input);
  if (issues.length) throw new Error(issues[0]);
  return toLp(buildNetwork(p, input));
}
