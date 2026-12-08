import { summarizeEnergy } from './energy-summary.mjs';
import { SparseProblem, audit, plus, problemSize, toHighsData, toLp, tolerance } from './network-model.mjs';
import { invokeHighs } from './optimizer.mjs';
import { RELEASE } from './project.mjs';

export const ENERGY_FORMAT = 'resco-energy-1';
const CARRIERS = ['electricity', 'hydrogen', 'ammonia'];
const H2_SHARE = 3 * 2.01588 / (2 * 17.03052);
const MIN_WATER = 18.01528 / 2.01588;
const H2_LHV = 33.33;
const LIMIT = 1e6;

const text = (value, label, max = 120) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`${label} requires text (up to ${max} characters).`);
  return value.trim();
};
const integerId = (value) => {
  if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(value)) throw new Error('Energy case identifiers must be 1–32 ASCII letters, numbers, underscores or hyphens, starting with a letter.');
  return value;
};
function number(value, label, min = 0, max = LIMIT) {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return value;
}
function object(row, keys, label) {
  if (!row || Array.isArray(row) || typeof row !== 'object') throw new Error(`Expected a ${label} record.`);
  for (const key of Object.keys(row)) if (!keys.includes(key)) throw new Error(`Unknown ${label} field ${key}.`);
}
const pick = (value, allowed, label) => {
  if (!allowed.includes(value)) throw new Error(`Unknown ${label}.`);
  return value;
};
const electricityUse = (value) => value / 1000;
export const ammoniaFractions = () => ({ hydrogen: H2_SHARE, nitrogen: 1 - H2_SHARE });

export function solarAvailability(irradiance, performanceRatio) {
  return Math.min(1, number(irradiance, 'Solar irradiance', 0, 1500) * number(performanceRatio, 'PV performance ratio', .01, 1) / 1000);
}

export function windAvailability(speed, cutIn, rated, cutOut) {
  number(speed, 'Wind speed', 0, 100);
  if (![cutIn, rated, cutOut].every(Number.isFinite) || !(0 <= cutIn && cutIn < rated && rated < cutOut && cutOut <= 100)) {
    throw new Error('Wind speeds must satisfy 0 ≤ cut-in < rated < cut-out ≤ 100 m/s.');
  }
  if (speed < cutIn || speed >= cutOut) return 0;
  if (speed >= rated) return 1;
  return (speed ** 3 - cutIn ** 3) / (rated ** 3 - cutIn ** 3);
}

export function normalizeEnergyCase(raw) {
  object(raw, ['format', 'name', 'currency', 'classification', 'source', 'budget', 'periods', 'buses',
    'generators', 'links', 'stores', 'electrolyzers', 'synthesis'], 'energy case');
  if (raw.format !== ENERGY_FORMAT) throw new Error(`Expected format ${ENERGY_FORMAT}.`);
  const ids = new Set();
  const key = (id) => {
    const value = integerId(id);
    if (ids.has(value)) throw new Error(`Duplicate energy case ID ${value}.`);
    ids.add(value);
    return value;
  };
  function rows(records, label, max, each, min = 0) {
    if (!Array.isArray(records) || records.length < min || records.length > max) throw new Error(`${label} requires ${min}–${max} rows.`);
    return records.map((row) => each(row));
  }
  const periods = rows(raw.periods, 'Periods', 8784, (r) => {
    object(r, ['id', 'hours'], 'period');
    return { id: key(r.id), hours: number(r.hours, 'Period hours', 1 / 60, 8760) };
  }, 1);
  function profile(values, label, max = LIMIT) {
    if (!Array.isArray(values) || values.length !== periods.length) throw new Error(`${label} requires one value per period.`);
    return values.map((v) => number(v, label, 0, max));
  }
  const zeroDemand = periods.map(() => 0);
  const optionalLimit = (v, label) => v == null ? null : number(v, label);
  const buses = rows(raw.buses, 'Buses', 24, (r) => {
    object(r, ['id', 'electricity', 'hydrogen', 'ammonia', 'landHa', 'waterKgHour', 'nitrogenKgHour'], 'bus');
    return { id: key(r.id), landHa: optionalLimit(r.landHa, 'Land area'),
      waterKgHour: optionalLimit(r.waterKgHour, 'Water supply per hour'), nitrogenKgHour: optionalLimit(r.nitrogenKgHour, 'Nitrogen supply per hour'),
      ...Object.fromEntries(CARRIERS.map((c) => [c, profile(r[c] ?? zeroDemand, c + ' demand')])) };
  }, 1);
  const known = new Set(buses.map((b) => b.id));
  const bus = (v) => {
    if (!known.has(v)) throw new Error('An energy asset references an unknown bus.');
    return v;
  };
  const unit = (r, label) => ({ id: key(r.id), bus: bus(r.bus),
    existing: number(r.existing ?? 0, label + ' existing capacity'), maxNew: number(r.maxNew ?? 0, label + ' expansion limit'),
    capex: number(r.capex ?? 0, label + ' capital per capacity unit', 0, 1e9),
    variable: number(r.variable ?? 0, label + ' cost per output unit', 0, 1e9) });
  const unitKeys = ['id', 'bus', 'existing', 'maxNew', 'capex', 'variable'];
  const generators = rows(raw.generators ?? [], 'Generators', 48, (r) => {
    object(r, [...unitKeys, 'kind', 'availability', 'irradiance', 'performanceRatio', 'windSpeed', 'cutIn', 'rated', 'cutOut', 'haPerMW'], 'generator');
    const kind = pick(r.kind, ['solar', 'wind'], 'generator technology');
    const choices = [r.availability, r.irradiance, r.windSpeed].filter((v) => v !== undefined);
    if (choices.length !== 1 || (r.irradiance && kind !== 'solar') || (r.windSpeed && kind !== 'wind')) {
      throw new Error('Supply one compatible solar or wind profile.');
    }
    let factors;
    if (r.availability) factors = profile(r.availability, 'Availability', 1);
    else if (r.irradiance) factors = profile(r.irradiance, 'Irradiance', 1500).map((v) => solarAvailability(v, r.performanceRatio ?? 0.8));
    else factors = profile(r.windSpeed, 'Wind speed', 100).map((v) => windAvailability(v, r.cutIn ?? 3, r.rated ?? 12, r.cutOut ?? 25));
    return { ...unit(r, 'Generator'), kind, availability: factors, haPerMW: number(r.haPerMW ?? 0, 'Land per MW') };
  });
  const links = rows(raw.links ?? [], 'Link', 96, (r) => {
    object(r, ['id', 'from', 'to', 'carrier', 'mode', 'rate', 'loss', 'variable', 'kWhPerUnit'], 'link');
    if (r.from === r.to) throw new Error('A transfer link requires distinct buses.');
    const carrier = pick(r.carrier, CARRIERS, 'link carrier');
    const kWhPerUnit = number(r.kWhPerUnit ?? 0, 'Transfer electricity per mass unit', 0, 250);
    if (carrier === 'electricity' && kWhPerUnit) throw new Error('Use line loss to represent electricity transfer losses.');
    return { id: key(r.id), from: bus(r.from), to: bus(r.to), carrier, mode: text(r.mode ?? 'Transfer', 'Transfer mode', 32),
      rate: number(r.rate, 'Link capacity per hour'), loss: number(r.loss ?? 0, 'Link loss', 0, .99),
      variable: number(r.variable ?? 0, 'Link operating cost', 0, 1e9), kWhPerUnit };
  });
  const stores = rows(raw.stores ?? [], 'Storage', 36, (r) => {
    object(r, [...unitKeys, 'carrier', 'chargeRate', 'dischargeRate', 'etaIn', 'etaOut', 'lossPerHour', 'initial', 'terminal'], 'storage');
    const u = unit(r, 'Storage');
    return { ...u, carrier: pick(r.carrier, ['electricity', 'hydrogen', 'ammonia'], 'storage carrier'),
      chargeRate: number(r.chargeRate, 'Charge rate per hour'), dischargeRate: number(r.dischargeRate, 'Discharge rate per hour'),
      etaIn: number(r.etaIn ?? 1, 'Charging efficiency', .01, 1), etaOut: number(r.etaOut ?? 1, 'Discharging efficiency', .01, 1),
      lossPerHour: number(r.lossPerHour ?? 0, 'Hourly storage loss', 0, .99),
      initial: number(r.initial ?? 0, 'Initial stock', 0, u.existing),
      terminal: number(r.terminal ?? r.initial ?? 0, 'Minimum terminal stock', 0, u.existing + u.maxNew) };
  });
  const electrolyzers = rows(raw.electrolyzers ?? [], 'Electrolyzers', 24, (r) => {
    object(r, [...unitKeys, 'kWhKg', 'waterKgKg'], 'electrolyzer');
    return { ...unit(r, 'Electrolyzer'), kWhKg: number(r.kWhKg, 'Electrolyzer kWh/kg H₂', H2_LHV, 250),
      waterKgKg: number(r.waterKgKg ?? 9, 'Water kg/kg H₂', MIN_WATER, 1000) };
  });
  const synthesis = rows(raw.synthesis ?? [], 'Ammonia units', 24, (r) => {
    object(r, [...unitKeys, 'kWhKg', 'nitrogenCost'], 'ammonia unit');
    return { ...unit(r, 'Ammonia'), kWhKg: number(r.kWhKg, 'Ammonia kWh/kg excluding electrolyzer', 0, 100),
      nitrogenCost: number(r.nitrogenCost ?? 0, 'Nitrogen cost per kg', 0, 1e9) };
  });
  if (![...generators, ...links, ...stores, ...electrolyzers, ...synthesis].length) throw new Error('Add at least one energy technology or transfer.');
  return { format: ENERGY_FORMAT, name: text(raw.name, 'Case name'), currency: text(raw.currency ?? 'CU', 'Currency', 12),
    classification: pick(raw.classification ?? 'User inputs', ['User inputs', 'Synthetic', 'Public weather and illustrative system'], 'data classification'),
    source: text(raw.source, 'Dataset source and assumptions', 1800),
    budget: raw.budget == null ? null : number(raw.budget, 'Investment budget', 0, 1e12),
    periods, buses, generators, links, stores, electrolyzers, synthesis };
}

function energyProblem(p) {
  const columns = p.generators.length + p.stores.length + p.electrolyzers.length + p.synthesis.length + p.periods.length * (2*p.generators.length + p.links.length + p.stores.reduce((n,r)=>n+3+Number(r.chargeRate>0 && r.dischargeRate>0),0) + p.electrolyzers.length + p.synthesis.length);
  if (columns > 100000) throw new Error('Energy model exceeds the 100000-variable browser limit. Reduce assets or time periods.');
  const m = new SparseProblem();
  const newCapacity = new Map();
  const components = [];
  const storageModes = [];
  const add = (tag, upper, rate = 0, settings = {}) => {
    const col = m.variable(tag, upper, settings);
    plus(m.objective, col, rate);
    return col;
  };
  for (const r of [...p.generators, ...p.stores, ...p.electrolyzers, ...p.synthesis]) {
    const col = add(`capacity ${r.id}`, r.maxNew, r.capex);
    newCapacity.set(r.id, col);
  }
  if (p.budget !== null) m.le('investment budget', new Map(m.objective), p.budget);
  for (const b of p.buses.filter((r) => r.landHa !== null)) {
    const here = p.generators.filter((r) => r.bus === b.id);
    m.le(`generation land at ${b.id}`, new Map(here.map((r) => [newCapacity.get(r.id), r.haPerMW])),
      b.landHa - here.reduce((sum, r) => sum + r.existing * r.haPerMW, 0));
  }
  const previous = new Map();
  for (const [i, { id: t, hours }] of p.periods.entries()) {
    const balance = new Map(p.buses.flatMap((b) => CARRIERS.map((c) => [b.id + ':' + c, new Map()])));
    const water = new Map(p.buses.map((b) => [b.id, new Map()]));
    const nitrogen = new Map(p.buses.map((b) => [b.id, new Map()]));
    const addFlow = (bus, carrier, column, coefficient) => plus(balance.get(bus + ':' + carrier), column, coefficient);
    const periodLimit = (r, label, column, scale) => m.le(`${label} ${r.id}/${t}`, new Map([[column, 1], [newCapacity.get(r.id), -scale]]), r.existing * scale);
    for (const r of p.generators) {
      const power = r.availability[i] * hours;
      const upper = power * (r.existing + r.maxNew);
      const generated = add(`generated ${r.id}/${t}`, upper, r.variable);
      const curtailed = add(`curtailed ${r.id}/${t}`, upper);
      m.eq(`weather limit ${r.id}/${t}`, new Map([[generated, 1], [curtailed, 1], [newCapacity.get(r.id), -power]]), power * r.existing);
      addFlow(r.bus, 'electricity', generated, 1);
      components.push({ id: r.id, period: t, kind: r.kind, carrier: 'electricity', quantity: generated, curtailed });
    }
    for (const r of p.links) {
      const x = add(`transfer ${r.id}/${t}`, r.rate * hours, r.variable);
      addFlow(r.from, r.carrier, x, -1);
      addFlow(r.to, r.carrier, x, 1 - r.loss);
      addFlow(r.from, 'electricity', x, -electricityUse(r.kWhPerUnit));
      components.push({ id: r.id, period: t, kind: 'transfer', carrier: r.carrier, quantity: x, lostFraction: r.loss, kWhKg: r.kWhPerUnit });
    }
    for (const r of p.stores) {
      const charge = add(`charge ${r.id}/${t}`, r.chargeRate * hours, r.variable);
      const discharge = add(`discharge ${r.id}/${t}`, r.dischargeRate * hours);
      const stock = add(`stock ${r.id}/${t}`, r.existing + r.maxNew, 0, { lower: i === p.periods.length - 1 ? r.terminal : 0 });
      const retention = (1 - r.lossPerHour) ** hours;
      const dynamics = new Map([[stock, 1], [charge, -r.etaIn], [discharge, 1 / r.etaOut]]);
      if (i > 0) plus(dynamics, previous.get(r.id), -retention);
      m.eq(`storage continuity ${r.id}/${t}`, dynamics, i === 0 ? r.initial * retention : 0);
      periodLimit(r, 'storage capacity', stock, 1);
      if (r.chargeRate > 0 && r.dischargeRate > 0) {
        const charging = add(`charge enabled ${r.id}/${t}`, 1, 0, { integer: true });
        storageModes.push({charging,charge,discharge});
        m.le(`charge power ${r.id}/${t}`, new Map([[charge, 1], [charging, -r.chargeRate * hours]]), 0);
        m.le(`discharge power ${r.id}/${t}`, new Map([[discharge, 1], [charging, r.dischargeRate * hours]]), r.dischargeRate * hours);
      }
      addFlow(r.bus, r.carrier, charge, -1);
      addFlow(r.bus, r.carrier, discharge, 1);
      previous.set(r.id, stock);
      components.push({ id: r.id, period: t, kind: 'storage', carrier: r.carrier, quantity: stock, charge, discharge });
    }
    for (const r of p.electrolyzers) {
      const x = add(`hydrogen ${r.id}/${t}`, (r.existing + r.maxNew) * hours, r.variable);
      periodLimit(r, 'electrolysis capacity', x, hours);
      addFlow(r.bus, 'hydrogen', x, 1);
      addFlow(r.bus, 'electricity', x, -electricityUse(r.kWhKg));
      plus(water.get(r.bus), x, r.waterKgKg);
      components.push({ id: r.id, period: t, kind: 'electrolysis', carrier: 'hydrogen', quantity: x, kWhKg: r.kWhKg, waterKgKg: r.waterKgKg });
    }
    for (const r of p.synthesis) {
      const x = add(`ammonia ${r.id}/${t}`, (r.existing + r.maxNew) * hours, r.variable + r.nitrogenCost * (1 - H2_SHARE));
      periodLimit(r, 'ammonia capacity', x, hours);
      addFlow(r.bus, 'hydrogen', x, -H2_SHARE);
      addFlow(r.bus, 'ammonia', x, 1);
      addFlow(r.bus, 'electricity', x, -electricityUse(r.kWhKg));
      plus(nitrogen.get(r.bus), x, 1 - H2_SHARE);
      components.push({ id: r.id, period: t, kind: 'ammonia synthesis', carrier: 'ammonia', quantity: x, kWhKg: r.kWhKg, hydrogenKgKg: H2_SHARE });
    }
    for (const b of p.buses) {
      for (const c of CARRIERS) m.eq(`${c} balance ${b.id}/${t}`, balance.get(b.id + ':' + c), b[c][i]);
      if (b.waterKgHour !== null) m.le(`water supply ${b.id}/${t}`, water.get(b.id), b.waterKgHour * hours);
      if (b.nitrogenKgHour !== null) m.le(`nitrogen supply ${b.id}/${t}`, nitrogen.get(b.id), b.nitrogenKgHour * hours);
    }
  }
  m.size = problemSize(m);
  return { m, newCapacity, components, storageModes };
}

export function energyModelLP(raw) {
  return toLp(energyProblem(normalizeEnergyCase(raw)).m);
}

export function solveEnergy(highs, raw, { timeLimit = 20, gap = 0 } = {}) {
  const p = normalizeEnergyCase(raw);
  const { m, newCapacity, components, storageModes } = energyProblem(p);
  const settings = { timeLimit: number(timeLimit, 'Time limit', 0, 600), gap: number(gap, 'Relative MIP gap', 0, .2) };
  const matrix = toHighsData(m);
  let solution, certificate = null, relaxationMs = 0;
  // An optimal LP relaxation is a lower bound. Recover a binary mode only when the
  // exact original model audit passes, without changing physical flows or costs.
  // Otherwise run the original MILP with the remaining solver time budget.
  const start = performance.now();
  if (p.periods.length > 96 && storageModes.length && settings.timeLimit >= 2) {
    const {integrality, ...relaxed} = matrix;
    const candidate = invokeHighs(highs, relaxed, {...settings,timeLimit:settings.timeLimit/2});
    relaxationMs = candidate.solverMs;
    if (candidate.status === 'optimal' && candidate.x) {
      const vector = candidate.x.slice();
      for (const {charging,charge,discharge} of storageModes) vector[charging] = vector[charge] >= vector[discharge] ? 1 : 0;
      const verified = audit(m, vector, candidate.objective);
      if (verified.valid) {
        solution = {...candidate,x:vector,bound:candidate.objective,gap:0,absoluteGap:0,integralityTolerance:0};
        certificate = 'Optimal LP relaxation bound attained by a feasible binary solution; original MILP audited. Native status is LP; gap is derived.';
      }
    }
  }
  if (!solution) solution = invokeHighs(highs, matrix, {...settings,timeLimit:Math.max(0,settings.timeLimit-(performance.now()-start)/1000)});
  const { x, ...solver } = solution;
  const meta = { relaxationMs, modelVersion: RELEASE, model: ENERGY_FORMAT, solverVersion: highs.version.string, solverRevision: highs.version.gitHash,
    analyzedAt: new Date().toISOString(), settings, ...(certificate ? {certificate} : {}) };
  if (!x) return { ...solver, ...meta, size: m.size, data: p };
  const check = audit(m, x, solver.objective);
  const capacities = [...p.generators, ...p.stores, ...p.electrolyzers, ...p.synthesis].map((r) => ({
    id: r.id, bus: r.bus, capacityAdded: x[newCapacity.get(r.id)], capacity: r.existing + x[newCapacity.get(r.id)], investment: r.capex * x[newCapacity.get(r.id)],
  }));
  const rows = components.map(({ quantity, charge, discharge, curtailed, lostFraction, kWhKg, waterKgKg, hydrogenKgKg, ...c }) => ({
    ...c, quantity: x[quantity], charged: charge == null ? null : x[charge], discharged: discharge == null ? null : x[discharge],
    curtailed: curtailed == null ? null : x[curtailed], lost: lostFraction == null ? null : lostFraction * x[quantity],
    electricityMWh: kWhKg == null ? null : electricityUse(kWhKg) * x[quantity],
    waterKg: waterKgKg == null ? null : waterKgKg * x[quantity],
    hydrogenKg: hydrogenKgKg == null ? null : hydrogenKgKg * x[quantity],
    nitrogenKg: hydrogenKgKg == null ? null : (1 - hydrogenKgKg) * x[quantity],
  }));
  const assets = new Map([...p.generators, ...p.links, ...p.stores, ...p.electrolyzers, ...p.synthesis].map((r) => [r.id, r]));
  const capital = capacities.reduce((sum, r) => sum + r.investment, 0);
  const operating = rows.reduce((sum, r) => {
    const asset = assets.get(r.id);
    return sum + asset.variable * (r.charged ?? r.quantity) + (r.nitrogenKg ?? 0) * (asset.nitrogenCost ?? 0);
  }, 0);
  if (Math.abs(capital + operating - solver.objective) > tolerance(capital + operating, solver.objective)) {
    check.valid = false;
    check.failures.push('Energy case cost ledger did not reconcile.');
  }
  const result = { ...solver, ...meta, status: check.valid ? solver.status : 'numerical_error', size: m.size, audit: check, data: p,
    ...(check.valid ? { capacities, rows, capital, operating } : {}) };
  if (check.valid) result.summary = summarizeEnergy(result);
  return result;
}
