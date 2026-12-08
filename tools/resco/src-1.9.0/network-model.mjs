import { indexed, routeDistance, scenarioParameters } from './project.mjs';
import { exposurePremium, informationTree, tailRisk } from './uncertainty.mjs';

import { COST_PARTS } from './configuration.mjs';
export { COST_PARTS, OBJECTIVES } from './configuration.mjs';

const INF = Infinity;
const MAX_COLS = 100000;
const MAX_ROWS = 180000;
const MAX_NONZEROS = 900000;
export function plus(target, column, coefficient) {
  if (coefficient === 0) return target;
  const value = (target.get(column) ?? 0) + coefficient;
  if (value === 0) target.delete(column);
  else target.set(column, value);
  return target;
}

export function sumTerms(...items) {
  const terms = new Map();
  for (const [coefficients, weight = 1] of items) {
    for (const [index, v] of coefficients) plus(terms, index, v * weight);
  }
  return terms;
}

const terms = (...pairs) => new Map(pairs.filter(([, value]) => value !== 0));
export const dot = (coefficients, solution) => {
  let total = 0;
  for (const [i, v] of coefficients) total += v * solution[i];
  return total;
};

export class SparseProblem {
  constructor() {
    this.variables = [];
    this.rows = [];
    this.objective = new Map();
    this.offset = 0;
    this.nonzeros = 0;
  }

  variable(tag, upper, { lower = 0, integer = false } = {}) {
    if (this.variables.length >= MAX_COLS) throw new Error(`Model exceeds the ${MAX_COLS}-variable browser limit.`);
    return this.variables.push({ tag, lower, upper, integer }) - 1;
  }

  row(tag, coefficients, lower, upper) {
    for (const [column, value] of coefficients) {
      if (value === 0) coefficients.delete(column);
    }
    this.nonzeros += coefficients.size;
    if (this.rows.length >= MAX_ROWS || this.nonzeros > MAX_NONZEROS) throw new Error('Model exceeds the browser row or nonzero limit.');
    this.rows.push({ tag, coefficients, lower, upper });
  }

  le(tag, a, rhs) { this.row(tag, a, -INF, rhs); }
  eq(tag, a, rhs) { this.row(tag, a, rhs, rhs); }
}

export function problemSize(m) {
  return { columns: m.variables.length, rows: m.rows.length, nonzeros: m.nonzeros,
    integers: m.variables.filter((v) => v.integer).length };
}

function periodRows(records) {
  const byPeriod = new Map();
  for (const row of records) {
    if (!byPeriod.has(row.period)) byPeriod.set(row.period, []);
    byPeriod.get(row.period).push(row);
  }
  return byPeriod;
}

function sharedDesign(m, p) {
  const design = new Map();
  const facilityOpen = new Map();
  const build = new Map();
  const install = new Map();
  const expansion = new Map();
  const capex = new Map(p.periods.map((t) => [t.id, new Map()]));
  const stageColumns = new Map(p.periods.map((t) => [t.id, []]));
  const addVariable = (period, tag, upper, options) => {
    const column = m.variable(tag, upper, options);
    stageColumns.get(period).push(column);
    return column;
  };
  const put = (column, part, coefficient, t) => {
    if (column === undefined || coefficient === 0) return;
    design.set(column, { part, coefficient });
    if (part !== 'fixed') plus(capex.get(t), column, coefficient);
  };

  for (const f of p.facilities) {
    let prev;
    for (const { id: t } of p.periods) {
      const y = addVariable(t, `open ${f.id}/${t}`, 1, { lower: f.existing ? 1 : 0, integer: !f.existing });
      facilityOpen.set(`${f.id}|${t}`, y);
      put(y, 'fixed', f.fixedCost, t);
      if (!f.existing) {
        const k = addVariable(t, `build ${f.id}/${t}`, 1, { integer: true });
        const balance = terms([y, 1], [k, -1]);
        if (prev !== undefined) plus(balance, prev, -1);
        m.eq(`commission ${f.id}/${t}`, balance, 0);
        build.set(`${f.id}|${t}`, k);
        put(k, 'facility', f.buildCost, t);
      }
      prev = y;
    }
  }

  for (const k of p.technologies) {
    let previousInstall;
    const cumulative = [];
    for (const { id: t } of p.periods) {
      const key = `${k.id}|${t}`;
      const y = facilityOpen.get(`${k.node}|${t}`);
      let ready = y;
      let i;
      if (k.optional) {
        ready = addVariable(t, `installed ${key}`, 1, { integer: true });
        i = addVariable(t, `install ${key}`, 1, { integer: true });
        const row = terms([ready, 1], [i, -1]);
        if (previousInstall !== undefined) plus(row, previousInstall, -1);
        m.eq(`installation progression ${key}`, row, 0);
        if (y !== undefined) m.le(`facility before technology ${key}`, terms([ready, 1], [y, -1]), 0);
        previousInstall = ready;
        put(i, 'installation', k.installCost, t);
      }
      install.set(key, { ready, new: i });
      let add;
      if (k.maxExpansion > 0) {
        add = addVariable(t, `expansion units ${key}`, k.maxExpansion, { integer: true });
        cumulative.push(add);
        const limit = new Map(cumulative.map((x) => [x, 1]));
        if (ready !== undefined) plus(limit, ready, -k.maxExpansion);
        m.le(`expansion limit ${key}`, limit, ready === undefined ? k.maxExpansion : 0);
        put(add, 'expansion', k.expansionCost, t);
      }
      expansion.set(key, { add, cumulative: [...cumulative] });
    }
  }

  for (const t of p.periods) {
    if (t.budget !== null) m.le(`capital budget ${t.id}`, capex.get(t.id), t.budget);
  }
  const totalCapex = sumTerms(...[...capex.values()].map((part) => [part]));
  if (p.settings.budget !== null) m.le('capital budget horizon', totalCapex, p.settings.budget);
  return { design, facilityOpen, build, install, expansion, capex: totalCapex, stageColumns };
}

function block(m, p, lookup, byPeriod, design, sc, options, resolveParameters) {
  const ops = [];
  const techUse = [];
  const stageColumns = new Map();
  const inventoryPrevious = new Map();
  const params = resolveParameters ?? scenarioParameters(p, sc.id);
  const extra = params('settings', p.settings);
  const costs = Object.fromEntries(COST_PARTS.map((c) => [c, new Map()]));
  const emissions = new Map();
  const energy = new Map();
  const renewable = new Map();
  const water = new Map();
  const revenue = new Map();
  const shortShares = new Map();
  let totalPriority = 0;
  for (const [col, item] of design.design) plus(costs[item.part], col, item.coefficient);

  for (const [ti, period] of p.periods.entries()) {
    const firstColumn = m.variables.length;
    const t = period.id;
    const suffix = `${sc.id ?? 'base'}/${t}`;
    const balances = new Map();
    const perEmissions = new Map();
    const perEnergy = new Map();
    const get = (key, r) => params(key, r, t);
    const availability = (node) => {
      const f = lookup.facilities.get(node);
      return f ? get('facilities', f).availability : 1;
    };
    function balance(node, product) {
      const key = `${node}|${product}`;
      if (!balances.has(key)) balances.set(key, { a: new Map(), rhs: 0 });
      return balances.get(key);
    }
    function material(node, product, column, coefficient) {
      plus(balance(node, product).a, column, coefficient);
    }
    function activate(column, quantityBound, node, tag) {
      const y = design.facilityOpen.get(`${node}|${t}`);
      if (y !== undefined && quantityBound > 0) m.le(tag, terms([column, 1], [y, -quantityBound]), 0);
    }
    function addOperation(kind, row, upper, { lower = 0, part = null, rate = 0, distance = null, recipe = null } = {}) {
      const column = m.variable(`${kind} ${row.id}/${suffix}`, upper, { lower });
      const coeff = {
        emissions: (row.emissions ?? 0) + (row.emissionsPerKm ?? 0) * (distance?.km ?? 0),
        energy: (row.energy ?? 0) + (row.energyPerKm ?? 0) * (distance?.km ?? 0),
        renewable: (row.renewable ?? 0) + (row.renewablePerKm ?? 0) * (distance?.km ?? 0),
        water: row.water ?? 0,
      };
      if (part) plus(costs[part], column, rate);
      if (row.emissions !== undefined) plus(costs.carbon, column, coeff.emissions * extra.carbonPrice);
      plus(emissions, column, coeff.emissions);
      plus(energy, column, coeff.energy);
      plus(renewable, column, coeff.renewable);
      plus(water, column, coeff.water);
      plus(perEmissions, column, coeff.emissions);
      plus(perEnergy, column, coeff.energy);
      ops.push({ column, kind, row, period: t, distance, recipe, part, rate, coeff });
      return column;
    }

    for (const base of p.routes) {
      const r = get('routes', base);
      if (!r.enabled) continue;
      const ub = availability(r.from) === 0 || availability(r.to) === 0 ? 0 : r.capacity;
      const distance = routeDistance(r, lookup.nodes);
      const x = addOperation('flow', r, ub, { part: 'transport', rate: r.cost + r.costPerKm * (distance.km ?? 0), distance });
      activate(x, ub, r.from, `departure activation ${r.id}/${suffix}`);
      activate(x, ub, r.to, `arrival activation ${r.id}/${suffix}`);
      material(r.from, r.product, x, -1);
      material(r.to, r.product, x, 1 - r.loss);
    }
    for (const base of byPeriod.supplies.get(t) ?? []) {
      const r = get('supplies', base);
      const ub = availability(r.node) === 0 ? 0 : r.limit;
      const x = addOperation('supply', r, ub, { part: 'procurement', rate: r.cost });
      activate(x, ub, r.node, `supply activation ${r.id}/${suffix}`);
      material(r.node, r.product, x, 1);
    }
    for (const base of byPeriod.demands.get(t) ?? []) {
      const r = get('demands', base);
      const ub = availability(r.node) === 0 ? 0 : r.quantity;
      const lower = options.allowShortage ? 0 : r.quantity;
      const x = addOperation('served', r, ub, { lower: Math.min(lower, ub) });
      activate(x, ub, r.node, `delivery activation ${r.id}/${suffix}`);
      plus(revenue, x, r.price);
      material(r.node, r.product, x, -1);
      if (options.allowShortage) {
        const u = addOperation('unserved', r, r.quantity, { part: 'shortage', rate: r.penalty });
        m.eq(`serve or short ${r.id}/${suffix}`, terms([x, 1], [u, 1]), r.quantity);
        if (r.quantity > 0) {
          totalPriority += r.priority;
          plus(shortShares, u, r.priority / r.quantity);
        }
      } else if (ub !== lower) {
        m.eq(`strict demand ${r.id}/${suffix}`, terms([x, 1]), lower);
      }
    }
    for (const base of p.technologies) {
      const k = get('technologies', base);
      const key = `${k.id}|${t}`;
      const { ready } = design.install.get(key);
      const { cumulative } = design.expansion.get(key);
      const av = availability(k.node);
      const maximum = av * (k.capacity + k.expansionSize * k.maxExpansion);
      const recipe = (byPeriod.recipes.get(k.id) ?? []).map((r) => get('recipes', r));
      const q = addOperation('activity', k, maximum, { part: 'processing', rate: k.cost, recipe });
      const capacityTerms = new Map(cumulative.map((b) => [b, av * k.expansionSize]));
      const constant = ready === undefined ? av * k.capacity : 0;
      if (ready !== undefined) plus(capacityTerms, ready, av * k.capacity);
      const usage = sumTerms([terms([q, 1])], [capacityTerms, -1]);
      m.le(`throughput capacity ${key}/${suffix}`, usage, constant);
      if (k.minUtil > 0 && maximum > 0) {
        const active = m.variable(`operates ${key}/${suffix}`, 1, { integer: true });
        m.le(`operating switch ${key}/${suffix}`, terms([q, 1], [active, -maximum]), 0);
        const minBound = k.minUtil * maximum;
        const utilization = sumTerms([capacityTerms, k.minUtil], [terms([q, -1], [active, minBound])]);
        m.le(`minimum utilization ${key}/${suffix}`, utilization, minBound - k.minUtil * constant);
      }
      techUse.push({ id: k.id, node: k.node, period: t, column: q, capacityTerms, constant, activityUnit: k.activityUnit });
      for (const r of recipe) material(k.node, r.product, q, r.quantity * (r.side === 'Input' ? -1 : 1));
    }
    for (const base of p.storage) {
      const r = get('storage', base);
      const final = ti === p.periods.length - 1;
      const i = addOperation('stock', r, r.capacity, { lower: final ? r.terminal : 0, part: 'storage', rate: r.cost });
      activate(i, r.capacity, r.node, `storage activation ${r.id}/${suffix}`);
      const b = balance(r.node, r.product);
      plus(b.a, i, -1);
      const prev = inventoryPrevious.get(r.id);
      if (prev === undefined) b.rhs -= r.initial;
      else plus(b.a, prev, 1 - r.loss);
      inventoryPrevious.set(r.id, i);
    }
    for (const base of byPeriod.disposals.get(t) ?? []) {
      const r = get('disposals', base);
      const ub = availability(r.node) === 0 ? 0 : r.limit;
      const x = addOperation('waste', r, ub, { part: 'disposal', rate: r.cost });
      activate(x, ub, r.node, `disposal activation ${r.id}/${suffix}`);
      material(r.node, r.product, x, -1);
    }
    for (const [key, b] of balances) m.eq(`mass balance ${key}/${suffix}`, b.a, b.rhs);
    if (period.emissionCap !== null) m.le(`GHG limit ${suffix}`, perEmissions, period.emissionCap);
    if (period.energyCap !== null) m.le(`energy limit ${suffix}`, perEnergy, period.energyCap);
    if (options.mode === 'multistage') stageColumns.set(t, Array.from({ length: m.variables.length - firstColumn }, (_, i) => i + firstColumn));
  }
  if (p.settings.emissionCap !== null) m.le(`GHG limit ${sc.id ?? 'base'}`, emissions, p.settings.emissionCap);
  if (p.settings.energyCap !== null) m.le(`energy limit ${sc.id ?? 'base'}`, energy, p.settings.energyCap);
  const cost = sumTerms(...COST_PARTS.map((c) => [costs[c]]));
  const opex = sumTerms(...COST_PARTS.slice(3).filter((c) => c !== 'shortage').map((c) => [costs[c]]));
  const service = sumTerms([shortShares, totalPriority > 0 ? 1 / totalPriority : 0]);
  const profit = sumTerms([cost, 1], [costs.shortage, -1], [revenue, -1]);
  return { ...sc, design, stageColumns, ops, techUse, costs, revenue, renewable, water, carbonPrice: extra.carbonPrice, totalPriority,
    axes: { cost, capex: design.capex, opex, transport: costs.transport, energy, emissions, water, service, profit } };
}

function blocksFor(p, options) {
  if (['stochastic', 'multistage', 'robust'].includes(options.mode)) {
    if (!p.scenarios.length) throw new Error('Add at least one scenario in Data Manager.');
    const sum = p.scenarios.reduce((s, r) => s + (r.probability ?? 0), 0);
    if (options.mode !== 'robust' && (p.scenarios.some((r) => r.probability === null) || Math.abs(sum - 1) > 1e-8)) {
      throw new Error('Stochastic optimization needs positive scenario probabilities that sum to one.');
    }
    return p.scenarios.map((s) => ({ ...s, weight: options.mode === 'robust' ? null : s.probability / sum }));
  }
  if (options.scenario) {
    const s = p.scenarios.find((r) => r.id === options.scenario);
    if (!s) throw new Error('The requested scenario does not exist.');
    return [{ ...s, weight: 1 }];
  }
  return [{ id: null, name: 'Base inputs', probability: null, weight: 1 }];
}

function nonanticipativity(m, tree, blocks) {
  const byLeaf = new Map(blocks.map((b) => [b.id, b]));
  for (const node of tree) {
    const [first, ...others] = node.leaves;
    const columns = (id) => {
      const block = byLeaf.get(id);
      return [...block.design.stageColumns.get(node.period), ...block.stageColumns.get(node.period)];
    };
    const reference = columns(first);
    for (const leaf of others) {
      const current = columns(leaf);
      if (current.length !== reference.length) throw new Error('Unequal decisions in a shared information node.');
      for (const [i, c] of current.entries()) {
        m.eq(`nonanticipativity ${node.key}/${leaf}/${i}`, terms([c, 1], [reference[i], -1]), 0);
      }
    }
  }
}

function budgetedObjective(m, nominal, block, options) {
  const exposure = block.ops.filter((op) => op.row.costDeviation > 0 && m.variables[op.column].upper > 0);
  const gamma = options.box ? exposure.length : Math.min(options.gamma, exposure.length);
  const objective = new Map(nominal);
  if (gamma === exposure.length) {
    for (const op of exposure) plus(objective, op.column, op.row.costDeviation);
  } else if (gamma > 0) {
    const threshold = m.variable('uncertain cost budget dual', INF);
    plus(objective, threshold, gamma);
    for (const op of exposure) {
      const excess = m.variable(`uncertain cost excess ${op.row.id}/${op.period}`, INF);
      m.le(`upward cost deviation ${op.row.id}/${op.period}`,
        terms([op.column, op.row.costDeviation], [threshold, -1], [excess, -1]), 0);
      plus(objective, excess, 1);
    }
  }
  m.objective = objective;
  return { exposure, gamma };
}

function riskObjective(m, nominal, blocks, options) {
  const threshold = m.variable('cost quantile threshold', INF);
  const objective = sumTerms([nominal, 1 - options.riskWeight]);
  plus(objective, threshold, options.riskWeight);
  for (const block of blocks) {
    const excess = m.variable(`tail excess ${block.id}`, INF);
    m.le(`cost tail epigraph ${block.id}`, sumTerms([block.axes.cost], [terms([threshold, -1], [excess, -1])]), 0);
    plus(objective, excess, options.riskWeight * block.weight / (1 - options.confidence));
  }
  m.objective = objective;
}

export function buildNetwork(p, options, resolveParameters = null) {
  const scenarios = blocksFor(p, options);
  const commonCount = p.periods.length * (p.routes.length + p.technologies.length * 2 + p.storage.length);
  const recourseCount = commonCount + p.supplies.length + p.demands.length * 2 + p.disposals.length;
  if (recourseCount * scenarios.length > MAX_COLS) throw new Error('Reduce periods, scenarios or activities to fit the browser model limit.');
  const m = new SparseProblem();
  const lookup = indexed(p);
  const byPeriod = Object.fromEntries(['supplies', 'demands', 'disposals'].map((key) => [key, periodRows(p[key])]));
  byPeriod.recipes = new Map();
  for (const r of p.recipes) {
    if (!byPeriod.recipes.has(r.technology)) byPeriod.recipes.set(r.technology, []);
    byPeriod.recipes.get(r.technology).push(r);
  }
  const tree = options.mode === 'multistage' ? informationTree(p) : null;
  const design = sharedDesign(m, p);
  const designs = tree ? [design, ...scenarios.slice(1).map(() => sharedDesign(m, p))] : scenarios.map(() => design);
  if (options.fixedDesign) {
    if (options.fixedDesign.length !== m.variables.length) throw new Error('Fixed design does not match the shared investment variables.');
    for (const [i, v] of options.fixedDesign.entries()) m.eq(`fixed design ${i}`, terms([i, 1]), v);
  }
  const designSize = m.variables.length;
  const blocks = scenarios.map((sc, i) => block(m, p, lookup, byPeriod, designs[i], sc, options, resolveParameters));
  if (tree) nonanticipativity(m, tree, blocks);
  const axes = Object.fromEntries(Object.keys(blocks[0].axes).map((key) => [
    key, sumTerms(...blocks.map((s) => [s.axes[key], s.weight ?? 0])),
  ]));
  let uncertainty = null;
  if (options.mode === 'robust') {
    const z = m.variable('worst-case cost', INF);
    for (const s of blocks) m.le(`worst-case epigraph ${s.id}`, sumTerms([s.axes.cost], [terms([z, -1])]), 0);
    m.objective = terms([z, 1]);
  } else if (options.mode === 'budgeted') {
    uncertainty = budgetedObjective(m, axes.cost, blocks[0], options);
  } else if (options.riskWeight > 0 && (options.mode === 'stochastic' || options.mode === 'multistage')) {
    riskObjective(m, axes.cost, blocks, options);
  } else {
    m.objective = options.objective === 'weighted'
      ? sumTerms([axes.cost, options.costCoefficient], [axes.emissions, options.emissionsCoefficient])
      : axes[options.objective];
    m.offset = options.offset ?? 0;
    for (const { axis, limit } of options.caps ?? []) m.le(`analysis cap ${axis}`, axes[axis], limit);
  }
  return { ...m, blocks, axes, design, designSize, tree, uncertainty, size: problemSize(m) };
}

// Reject malformed model data before handing it to the native solver or LP exporter.
function validateNumericModel(m) {
  const bounds = (lower, upper) => (Number.isFinite(lower) || lower === -Infinity) && (Number.isFinite(upper) || upper === Infinity) && lower <= upper;
  const coefficient = (column, value) => Number.isInteger(column) && column >= 0 && column < m.variables.length && Number.isFinite(value);
  if (!Number.isFinite(m.offset)) throw new Error('Nonfinite objective offset.');
  for (const [column, value] of m.objective) if (!coefficient(column, value)) throw new Error('Invalid objective coefficient.');
  for (const v of m.variables) if (!bounds(v.lower, v.upper)) throw new Error('Invalid variable bounds: ' + v.tag);
  for (const row of m.rows) {
    if (!bounds(row.lower, row.upper)) throw new Error('Invalid row bounds: ' + row.tag);
    for (const [column, value] of row.coefficients) if (!coefficient(column, value)) throw new Error('Invalid row coefficient: ' + row.tag);
  }
}
export function toHighsData(m) {
  validateNumericModel(m);
  const starts = new Int32Array(m.rows.length + 1);
  const indices = new Int32Array(m.nonzeros);
  const values = new Float64Array(m.nonzeros);
  let cursor = 0;
  for (const [i, row] of m.rows.entries()) {
    starts[i] = cursor;
    for (const [column, value] of row.coefficients) {
      indices[cursor] = column;
      values[cursor++] = value;
    }
  }
  starts[m.rows.length] = cursor;
  const data = {
    numCols: m.variables.length, numRows: m.rows.length,
    colCost: Float64Array.from(m.variables, (_, i) => m.objective.get(i) ?? 0),
    colLower: Float64Array.from(m.variables, (v) => v.lower), colUpper: Float64Array.from(m.variables, (v) => v.upper),
    rowLower: Float64Array.from(m.rows, (r) => r.lower), rowUpper: Float64Array.from(m.rows, (r) => r.upper),
    matrix: { format: 'csr', numCols: m.variables.length, numRows: m.rows.length, starts, indices, values },
    offset: m.offset,
  };
  if (m.size.integers) data.integrality = m.variables.map((v) => v.integer ? 1 : 0);
  return data;
}

const format = (v) => String(Math.abs(v));
function linear(coeff, fallback = '0') {
  return [...coeff].map(([c, v], i) => `${v < 0 ? '- ' : i ? '+ ' : ''}${format(v)} x${c}`).join(' ') || fallback;
}

export function toLp(m) {
  validateNumericModel(m);
  const comments = m.variables.map((v, i) => `\\ x${i} ${v.tag}`).join('\n');
  const objective = linear(m.objective, m.variables.length ? '0 x0' : '0');
  const lines = [comments, 'Minimize', ` obj: ${objective}${m.offset ? ` ${m.offset < 0 ? '-' : '+'} ${format(m.offset)}` : ''}`, 'Subject To'];
  for (const [i, r] of m.rows.entries()) {
    const e = linear(r.coefficients, '0 x0');
    if (r.lower === r.upper) lines.push(` c${i}: ${e} = ${r.lower}`);
    else {
      if (r.lower !== -INF) lines.push(` c${i}l: ${e} >= ${r.lower}`);
      if (r.upper !== INF) lines.push(` c${i}u: ${e} <= ${r.upper}`);
    }
  }
  lines.push('Bounds');
  for (const [i, v] of m.variables.entries()) lines.push(v.upper === INF ? ` ${v.lower} <= x${i}` : ` ${v.lower} <= x${i} <= ${v.upper}`);
  const ints = m.variables.flatMap((v, i) => v.integer ? [` x${i}`] : []);
  if (ints.length) lines.push('Generals', ...ints);
  return lines.concat('End', '').join('\n');
}

export const tolerance = (a, b) => 2e-6 + 1e-9 * Math.max(Math.abs(a), Math.abs(b));

export function audit(m, x, objective) {
  const failures = [];
  let maxViolation = 0;
  const track = (deviation, scale, label) => {
    if (!Number.isFinite(deviation) || !Number.isFinite(scale)) {
      if (failures.length < 10) failures.push(label);
      return;
    }
    maxViolation = Math.max(maxViolation, deviation);
    if (deviation > scale && failures.length < 10) failures.push(label);
  };
  if (!x || x.length !== m.variables.length || x.some((v) => !Number.isFinite(v))) {
    return { valid: false, failures: ['Missing or invalid decision vector.'], maxViolation: null };
  }
  const bounds = (value, lower, upper, tag) => {
    if (!Number.isFinite(value) || !(Number.isFinite(lower) || lower === -Infinity) || !(Number.isFinite(upper) || upper === Infinity) || lower > upper) {
      track(NaN, 0, tag);
      return;
    }
    if (Number.isFinite(lower)) track(lower - value, tolerance(lower, value), tag);
    if (Number.isFinite(upper)) track(value - upper, tolerance(upper, value), tag);
  };
  for (const [i, v] of m.variables.entries()) {
    bounds(x[i], v.lower, v.upper, v.tag);
    if (v.integer) track(Math.abs(x[i] - Math.round(x[i])), 2e-6, v.tag);
  }
  for (const r of m.rows) bounds(dot(r.coefficients, x), r.lower, r.upper, r.tag);
  const rebuilt = dot(m.objective, x) + m.offset;
  if (!Number.isFinite(objective)) failures.push('Solver objective missing.');
  else track(Math.abs(rebuilt - objective), tolerance(rebuilt, objective), 'Objective reconciliation');
  return { valid: failures.length === 0, failures, maxViolation, rebuiltObjective: rebuilt };
}

function productBucket(buckets, id) {
  if (!buckets.has(id)) buckets.set(id, { product: id, supplied: 0, produced: 0, requested: 0, served: 0, disposed: 0, closingStock: 0, routeLoss: 0 });
  return buckets.get(id);
}

export function solutionDetails(p, m, x, options) {
  const zero = (value) => Math.abs(value) < 1e-9 ? 0 : value;
  const scenarioRows = m.blocks.map((s) => {
    const products = new Map();
    const rows = [];
    const costs = Object.fromEntries(COST_PARTS.map((key) => [key, 0]));
    for (const [i, item] of s.design.design) costs[item.part] += x[i] * item.coefficient;
    const impact = { emissions: 0, energy: 0, renewable: 0, water: 0 };
    let revenue = 0;
    let lossShare = 0;
    for (const op of s.ops) {
      const { kind, row: r, period, distance, recipe } = op;
      const q = zero(x[op.column]);
      const bucket = r.product && productBucket(products, r.product);
      let arrived = null;
      let rowCost = 0;
      if (op.part) {
        rowCost = q * op.rate;
        costs[op.part] += rowCost;
      }
      const quantities = {};
      for (const key of Object.keys(impact)) {
        quantities[key] = q * op.coeff[key];
        impact[key] += quantities[key];
      }
      costs.carbon += quantities.emissions * s.carbonPrice;
      switch (kind) {
        case 'supply': bucket.supplied += q; break;
        case 'flow':
          arrived = q * (1 - r.loss);
          bucket.routeLoss += q - arrived;
          break;
        case 'activity':
          for (const out of recipe.filter((a) => a.side === 'Output')) productBucket(products, out.product).produced += out.quantity * q;
          break;
        case 'served':
          bucket.requested += r.quantity;
          bucket.served += q;
          revenue += r.price * q;
          if (r.quantity > 0) lossShare += r.priority * (1 - q / r.quantity);
          break;
        case 'stock': if (period === p.periods.at(-1).id) bucket.closingStock += q; break;
        case 'waste': bucket.disposed += q; break;
      }
      rows.push({
        kind, record: r.id, period, node: r.node ?? null, product: r.product ?? null, quantity: q,
        from: r.from ?? null, to: r.to ?? null, mode: r.mode ?? null, arrived, distance: distance?.km ?? null,
        distanceBasis: distance?.basis ?? null, cost: rowCost, ...quantities,
      });
    }
    const tech = s.techUse.map((k) => {
      const capacity = k.constant + dot(k.capacityTerms, x);
      const activity = zero(x[k.column]);
      return { id: k.id, node: k.node, period: k.period, activityUnit: k.activityUnit, capacity, activity, utilization: capacity > 1e-9 ? activity / capacity : null };
    });
    const capex = costs.facility + costs.installation + costs.expansion;
    const opex = COST_PARTS.slice(3).filter((c) => c !== 'shortage').reduce((a, k) => a + costs[k], 0);
    const cost = capex + opex + costs.shortage;
    const priority = s.ops.filter((o) => o.kind === 'served' && o.row.quantity > 0).reduce((sum, o) => sum + o.row.priority, 0);
    const service = priority > 0 ? Math.max(0, Math.min(1, 1 - lossShare / priority)) : null;
    const functionalUnits = products.get(p.settings.functionalProduct)?.served;
    return { id: s.id, name: s.name, probability: s.probability, weight: s.weight, cost, capex, opex, revenue,
      profit: revenue - capex - opex, service, costs, ...impact,
      renewableShare: impact.energy > 0 ? impact.renewable / impact.energy : null,
      emissionIntensity: functionalUnits > 0 ? impact.emissions / functionalUnits : null,
      products: [...products.values()], operations: rows, technologies: tech, ...designDetails(p, s.design, x) };
  });
  const { facilities, installations } = scenarioRows[0];
  const costs = scenarioRows.map((r) => r.cost);
  const worstCase = Math.max(...costs);
  const expected = options.mode === 'robust' ? null : scenarioRows.reduce((sum, r) => sum + r.cost * r.weight, 0);
  const expectedGHG = options.mode === 'robust' ? null : scenarioRows.reduce((sum, r) => sum + r.emissions * r.weight, 0);
  const risk = ['stochastic', 'multistage'].includes(options.mode) ? tailRisk(scenarioRows, options.confidence ?? 0.95) : null;
  const premium = m.uncertainty ? exposurePremium(m.uncertainty.exposure.map((op) => Math.max(0, x[op.column]) * op.row.costDeviation), m.uncertainty.gamma) : null;
  const ledger = options.mode === 'robust' ? worstCase : options.mode === 'budgeted' ? expected + premium
    : risk && options.riskWeight > 0 ? (1 - options.riskWeight) * expected + options.riskWeight * risk.cvar : {
      cost: expected,
      capex: scenarioRows.reduce((sum, r) => sum + r.weight * r.capex, 0),
      opex: scenarioRows.reduce((sum, r) => sum + r.weight * r.opex, 0),
      transport: scenarioRows.reduce((sum, r) => sum + r.weight * r.costs.transport, 0),
      emissions: expectedGHG,
      energy: scenarioRows.reduce((sum, r) => sum + r.weight * r.energy, 0),
      water: scenarioRows.reduce((sum, r) => sum + r.weight * r.water, 0),
      profit: scenarioRows.reduce((sum, r) => sum - r.weight * r.profit, 0),
      service: scenarioRows.reduce((sum, r) => sum + r.weight * (r.service === null ? 0 : 1 - r.service), 0),
      weighted: expected * (options.costCoefficient ?? 0) + expectedGHG * (options.emissionsCoefficient ?? 0) + (options.offset ?? 0),
    }[options.objective];
  return { scenarios: scenarioRows, facilities, installations, worstCase, expected, expectedGHG, ledger, risk, tree: m.tree,
    uncertainty: m.uncertainty && { gamma: m.uncertainty.gamma, exposures: m.uncertainty.exposure.length, premium, worstCost: expected + premium } };
}

function designDetails(p, design, x) {
  const facilities = p.facilities.flatMap((f) => p.periods.map(({ id: period }) => {
    const key = `${f.id}|${period}`;
    const opening = design.build.get(key);
    return { node: f.id, period, existing: f.existing, open: x[design.facilityOpen.get(key)] > 0.5, commissioned: opening !== undefined && x[opening] > 0.5 };
  }));
  const installations = p.technologies.flatMap((k) => p.periods.map(({ id: period }) => {
    const key = `${k.id}|${period}`;
    const { ready, new: installedNow } = design.install.get(key);
    const { add, cumulative } = design.expansion.get(key);
    return { id: k.id, node: k.node, period, installed: ready === undefined || x[ready] > 0.5,
      commissioned: installedNow !== undefined && x[installedNow] > 0.5,
      expansionAdded: add === undefined ? 0 : Math.max(0, Math.round(x[add])),
      expansionCumulative: cumulative.reduce((a, c) => a + Math.round(x[c]), 0) };
  }));
  return { facilities, installations };
}
