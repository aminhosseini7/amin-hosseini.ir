export const RELEASE = '1.7.0';
export const SCHEMA = 2;
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
const NUMBER_MAX = 1e9;
const ID = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;

const field = (key, label, type, extra = {}) => ({ key, label, type, ...extra });
const id = (key = 'id', label = 'ID') => field(key, label, 'id');
const str = (key, label, extra = {}) => field(key, label, 'text', extra);
const n = (key, label, unit, extra = {}) => field(key, label, 'number', { unit, min: 0, max: NUMBER_MAX, ...extra });
const z = (key, label, unit) => n(key, label, unit, { default: 0 });
const nullable = (key, label, unit, extra = {}) => n(key, label, unit, { default: null, ...extra });
const fraction = (key, label, defaultValue = 0) => n(key, label, 'fraction', { max: 1, default: defaultValue });
const flag = (key, label, defaultValue = false) => field(key, label, 'boolean', { default: defaultValue });
const choice = (key, label, choices, defaultValue) => field(key, label, 'choice', { choices, default: defaultValue });
const ref = (key, label, table, defaultValue) => field(key, label, 'id', { table, default: defaultValue });
const money = 'currency';
const activity = 'per activity unit';
const impact = (basis) => [
  z('emissions', 'GHG factor', `kg CO₂e ${basis}`),
  z('energy', 'Energy factor', `kWh ${basis}`),
  z('renewable', 'Renewable energy factor', `kWh ${basis}`),
  z('water', 'Water factor', `m³ ${basis}`),
];
const factors = impact('per product unit');
const kinds = ['Supplier', 'Collection', 'Process', 'Storage', 'Distribution', 'Market', 'Terminal', 'Recovery', 'Other'];

export const SETTINGS = [
  str('name', 'Project name', { default: 'Untitled network', maxLength: 120 }),
  str('description', 'Description', { default: '', maxLength: 1200 }),
  choice('datasetKind', 'Data classification', ['User data', 'Synthetic'], 'User data'),
  str('source', 'Dataset source', { default: '', maxLength: 400 }),
  str('currency', 'Currency or teaching unit', { default: 'USD', maxLength: 12 }),
  nullable('costYear', 'Price base year', 'year', { min: 1900, max: 2300, integer: true }),
  str('impactBoundary', 'Environmental accounting boundary', { default: '', maxLength: 500 }),
  ref('functionalProduct', 'Functional product', 'products', null),
  nullable('budget', 'Investment budget', money),
  nullable('emissionCap', 'GHG limit per scenario', 'kg CO₂e'),
  nullable('energyCap', 'Energy limit per scenario', 'kWh'),
  z('carbonPrice', 'Carbon price', 'currency per kg CO₂e'),
  nullable('discountRate', 'Annual discount rate', 'fraction', { max: 1 }),
  choice('valuationBasis', 'Cash-flow price basis', ['Real', 'Nominal'], 'Real'),
  nullable('inflation', 'Inflation assumption', 'fraction', { max: 1 }),
  choice('financeMetric', 'Levelized measure', ['None', 'LCOE', 'LCOH', 'LCOA', 'MFSP'], 'None'),
  ref('financeProduct', 'Financial output product', 'products', null),
  nullable('financeRate', 'MIRR finance rate', 'fraction', { max: 1 }),
  nullable('reinvestmentRate', 'MIRR reinvestment rate', 'fraction', { max: 1 }),
];

export const TABLES = {
  periods: { label: 'Periods', sheet: 'Periods', fields: [
    id(), str('name', 'Label'), nullable('budget', 'Investment budget', money),
    nullable('emissionCap', 'GHG limit', 'kg CO₂e'), nullable('energyCap', 'Energy limit', 'kWh'),
  ] },
  products: { label: 'Products', sheet: 'Products', fields: [
    id(), str('name', 'Product'), str('unit', 'Quantity unit', { maxLength: 24 }),
    nullable('massKg', 'Mass conversion', 'kg per product unit', { min: 1e-8 }),
  ] },
  nodes: { label: 'Nodes', sheet: 'Nodes', fields: [
    id(), str('name', 'Node'), choice('kind', 'Node type', kinds, 'Other'),
    nullable('lat', 'Latitude', 'degrees', { min: -90, max: 90 }),
    nullable('lon', 'Longitude', 'degrees', { min: -180, max: 180 }),
    nullable('xKm', 'Projected x', 'km', { min: -1e6, max: 1e6 }),
    nullable('yKm', 'Projected y', 'km', { min: -1e6, max: 1e6 }),
  ] },
  facilities: { label: 'Facilities', sheet: 'Facilities', fields: [
    ref('id', 'Node ID', 'nodes'), flag('existing', 'Existing'),
    z('buildCost', 'Construction cost', money), z('fixedCost', 'Operating cost while open', 'currency per period'),
    fraction('availability', 'Process availability', 1),
  ] },
  technologies: { label: 'Technologies', sheet: 'Technologies', fields: [
    id(), ref('node', 'Node', 'nodes'), str('name', 'Technology'),
    str('activityUnit', 'Activity unit', { default: 'activity', maxLength: 24 }),
    n('capacity', 'Base capacity', 'activity units per period'), flag('optional', 'Installation decision'),
    z('installCost', 'Installation cost', money), z('expansionSize', 'Capacity per expansion unit', 'activity units per period'),
    n('maxExpansion', 'Maximum expansion units', 'integer units', { default: 0, integer: true, max: 10000 }),
    z('expansionCost', 'Cost per expansion unit', money), fraction('minUtil', 'Minimum utilization when operating'),
    z('cost', 'Processing cost', `currency ${activity}`), ...impact(activity),
  ] },
  recipes: { label: 'Conversion recipes', sheet: 'Recipes', fields: [
    id(), ref('technology', 'Technology', 'technologies'), ref('product', 'Product', 'products'),
    choice('side', 'Direction', ['Input', 'Output'], 'Input'),
    n('quantity', 'Coefficient', 'product units per activity unit', { min: 1e-8 }),
  ] },
  routes: { label: 'Routes', sheet: 'Routes', fields: [
    id(), ref('from', 'From node', 'nodes'), ref('to', 'To node', 'nodes'), ref('product', 'Product', 'products'),
    str('mode', 'Transport mode', { default: 'Road' }), flag('enabled', 'Enabled', true),
    n('capacity', 'Dispatch capacity', 'product units per period'),
    nullable('distance', 'Distance override', 'km', { max: 1e6 }),
    choice('distanceBasis', 'Distance basis', ['Geographic', 'Planar', 'Road matrix'], 'Geographic'),
    fraction('loss', 'Transit loss'), z('cost', 'Dispatch cost', 'currency per product unit'),
    z('costDeviation', 'Maximum upward cost deviation', 'currency per product unit'),
    z('costPerKm', 'Distance cost', 'currency per product unit-km'),
    ...factors, z('emissionsPerKm', 'Distance GHG', 'kg CO₂e per product unit-km'),
    z('energyPerKm', 'Distance energy', 'kWh per product unit-km'),
    z('renewablePerKm', 'Distance renewable energy', 'kWh per product unit-km'),
  ] },
  supplies: { label: 'Supply', sheet: 'Supply', fields: [
    id(), ref('node', 'Node', 'nodes'), ref('product', 'Product', 'products'), ref('period', 'Period', 'periods'),
    n('limit', 'Available amount', 'product units'), z('cost', 'Procurement cost', 'currency per product unit'),
    z('costDeviation', 'Maximum upward cost deviation', 'currency per product unit'), ...factors,
  ] },
  demands: { label: 'Demand', sheet: 'Demand', fields: [
    id(), ref('node', 'Node', 'nodes'), ref('product', 'Product', 'products'), ref('period', 'Period', 'periods'),
    n('quantity', 'Demand', 'product units'), z('price', 'Selling price', 'currency per product unit'),
    z('penalty', 'Unserved penalty', 'currency per product unit'),
    n('priority', 'Service priority', 'relative weight', { default: 1, min: 1e-8, max: 1e4 }),
  ] },
  storage: { label: 'Storage', sheet: 'Storage', fields: [
    id(), ref('node', 'Node', 'nodes'), ref('product', 'Product', 'products'),
    n('capacity', 'Stock capacity', 'product units'), z('initial', 'Opening stock', 'product units'),
    z('terminal', 'Minimum final stock', 'product units'), fraction('loss', 'Loss on carryover'),
    z('cost', 'Holding cost', 'currency per product unit per period'), ...factors,
  ] },
  disposals: { label: 'Disposal', sheet: 'Disposal', fields: [
    id(), ref('node', 'Node', 'nodes'), ref('product', 'Product', 'products'), ref('period', 'Period', 'periods'),
    n('limit', 'Disposal capacity', 'product units'), z('cost', 'Disposal cost', 'currency per product unit'), ...factors,
  ] },
  scenarios: { label: 'Scenarios', sheet: 'Scenarios', fields: [
    id(), str('name', 'Scenario'), nullable('probability', 'Probability', 'fraction', { min: 1e-8, max: 1 }),
  ] },
  histories: { label: 'Scenario histories', sheet: 'Histories', fields: [
    id(), ref('scenario', 'Scenario', 'scenarios'), ref('period', 'Period', 'periods'),
    id('history', 'Information node'),
  ] },
  overrides: { label: 'Scenario overrides', sheet: 'Overrides', fields: [
    id(), ref('scenario', 'Scenario', 'scenarios'),
    choice('table', 'Table key', ['settings', 'facilities', 'technologies', 'recipes', 'routes', 'supplies', 'demands', 'storage', 'disposals'], 'supplies'),
    id('record', 'Record ID'), str('field', 'Field key'), ref('period', 'Period scope', 'periods', null),
    n('value', 'Replacement value', 'same as source field'),
  ] },
  provenance: { label: 'Parameter sources', sheet: 'Sources', fields: [
    id(), str('table', 'Table key'), id('record', 'Record ID'), str('field', 'Field key'),
    str('source', 'Source or citation', { maxLength: 500 }),
    nullable('year', 'Reference year', 'year', { min: 1900, max: 2300, integer: true }),
    str('unit', 'Source unit', { default: '', maxLength: 45 }),
    str('quality', 'Data quality', { default: '', maxLength: 100 }),
    str('assumptions', 'Parameter assumptions', { default: '', maxLength: 500 }),
    str('currency', 'Source currency', { default: '', maxLength: 12 }),
    nullable('lower', 'Uncertainty lower value', 'source unit'),
    nullable('upper', 'Uncertainty upper value', 'source unit'),
  ] },
  cashFlows: { label: 'Cash flows', sheet: 'CashFlows', fields: [
    n('year', 'Year offset', 'years', { integer: true, max: 100 }),
    z('capex', 'Capital spending', money), z('opex', 'Operating spending', money),
    z('revenue', 'Revenue', money), z('tax', 'Tax payment', money),
    z('salvage', 'Salvage / other credit', money), z('output', 'Saleable output', 'financial product units'),
    z('workingCapital', 'Working capital outlay', money), z('workingCapitalRecovery', 'Working capital recovery', money),
    z('fixedOpex', 'Fixed operating spending', money), z('variableOpex', 'Variable operating spending', money),
  ] },
};

export const OVERRIDE_FIELDS = {
  settings: ['carbonPrice'],
  facilities: ['availability'],
  technologies: ['cost', 'capacity', 'emissions', 'energy', 'renewable', 'water'],
  recipes: ['quantity'],
  routes: ['capacity', 'cost', 'costPerKm', 'loss', 'emissions', 'energy', 'renewable', 'water', 'emissionsPerKm', 'energyPerKm', 'renewablePerKm'],
  supplies: ['limit', 'cost', 'emissions', 'energy', 'renewable', 'water'],
  demands: ['quantity', 'price', 'penalty'],
  storage: ['cost', 'loss', 'emissions', 'energy', 'renewable', 'water'],
  disposals: ['limit', 'cost', 'emissions', 'energy', 'renewable', 'water'],
};

const plain = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => Object.hasOwn(value, key);

export function blankProject() {
  return {
    schemaVersion: SCHEMA,
    settings: Object.fromEntries(SETTINGS.map((f) => [f.key, f.default])),
    ...Object.fromEntries(Object.keys(TABLES).map((key) => [key, []])),
    periods: [{ id: 'P1', name: 'Period 1', budget: null, emissionCap: null, energyCap: null }],
  };
}

export function fieldValue(raw, f, convert = false) {
  if (raw === undefined || raw === null || raw === '') {
    if (f.default !== undefined) return f.default;
    throw new Error(`${f.label} is required.`);
  }
  if (f.type === 'number') {
    const value = convert && typeof raw === 'string' && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim()) ? Number(raw) : raw;
    if (!Number.isFinite(value) || value < f.min || value > f.max || (f.integer && !Number.isInteger(value))) {
      throw new Error(`${f.label} must be ${f.integer ? 'an integer' : 'a number'} from ${f.min} to ${f.max}.`);
    }
    return value;
  }
  if (f.type === 'boolean') {
    if (convert && /^(true|1|yes|false|0|no)$/i.test(String(raw))) return /^(true|1|yes)$/i.test(String(raw));
    if (typeof raw !== 'boolean') throw new Error(`${f.label} must be true or false.`);
    return raw;
  }
  if (typeof raw !== 'string') throw new Error(`${f.label} must be text.`);
  const value = raw.trim();
  if (value === '') return fieldValue('', f);
  if (f.type === 'id' && !ID.test(value)) throw new Error(`${f.label} must start with a letter and use up to 32 letters, digits, underscores or hyphens.`);
  if (f.choices && !f.choices.includes(value)) throw new Error(`${f.label} must be one of ${f.choices.join(', ')}.`);
  if (value.length > (f.maxLength ?? 100)) throw new Error(`${f.label} is too long.`);
  return value;
}

export function cleanRecord(raw, fields, { convert = false, rejectUnknown = false } = {}) {
  if (!plain(raw)) throw new Error('Expected a row object.');
  if (rejectUnknown) {
    for (const key of Object.keys(raw)) {
      if (!fields.some((f) => f.key === key)) throw new Error(`Unknown field ${key}.`);
    }
  }
  return Object.fromEntries(fields.map((f) => [f.key, fieldValue(own(raw, f.key) ? raw[f.key] : undefined, f, convert)]));
}

export function normalizeProject(raw) {
  if (!plain(raw) || ![1, SCHEMA].includes(raw.schemaVersion)) throw new Error(`Expected a RESCO project with schemaVersion 1 or ${SCHEMA}.`);
  for (const key of Object.keys(raw)) {
    if (key !== 'schemaVersion' && key !== 'settings' && !own(TABLES, key)) throw new Error(`Unknown project table ${key}.`);
  }
  const p = { schemaVersion: SCHEMA, settings: cleanRecord(raw.settings, SETTINGS, { rejectUnknown: true }) };
  for (const [key, table] of Object.entries(TABLES)) {
    const records = own(raw, key) ? raw[key] : [];
    const max = { periods: 24, scenarios: 16, cashFlows: 101, products: 200, nodes: 2000 }[key] ?? 12000;
    if (!Array.isArray(records) || records.length > max) throw new Error(`${table.label} needs an array with at most ${max} rows.`);
    p[key] = records.map((record, index) => {
      try { return cleanRecord(record, table.fields, { rejectUnknown: true }); }
      catch (error) { throw new Error(`${table.label} row ${index + 1}. ${error.message}`); }
    });
  }
  return p;
}

export function greatCircleKm(a, b) {
  if ([a?.lat, a?.lon, b?.lat, b?.lon].some((x) => !Number.isFinite(x))) return null;
  const rad = Math.PI / 180;
  const s = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742.0176 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, s))));
}

export function routeDistance(route, nodes) {
  if (route.distance != null) return { km: route.distance, basis: route.distanceBasis === 'Road matrix' ? 'Imported road distance' : 'User-supplied' };
  const a = nodes.get(route.from);
  const b = nodes.get(route.to);
  if (route.distanceBasis === 'Road matrix') return { km: null, basis: 'Unavailable' };
  if (route.distanceBasis === 'Planar') {
    const known = [a?.xKm, a?.yKm, b?.xKm, b?.yKm].every(Number.isFinite);
    return { km: known ? Math.hypot(b.xKm - a.xKm, b.yKm - a.yKm) : null, basis: known ? 'Planar Euclidean' : 'Unavailable' };
  }
  const km = greatCircleKm(a, b);
  return { km, basis: km === null ? 'Unavailable' : 'Great-circle' };
}

export const indexed = (project) => Object.fromEntries(Object.keys(TABLES).map((key) => [
  key, new Map(project[key].map((r) => [r.id ?? r.year, r])),
]));

export function scenarioParameters(p, scenario) {
  const replacements = new Map();
  for (const o of p.overrides) {
    if (o.scenario !== scenario) continue;
    const key = [o.table, o.record, o.period ?? ''].join('|');
    if (!replacements.has(key)) replacements.set(key, Object.create(null));
    replacements.get(key)[o.field] = o.value;
  }
  return (key, record, period) => {
    const id = record.id ?? 'Project';
    const all = replacements.get(`${key}|${id}|`);
    const specific = period && replacements.get(`${key}|${id}|${period}`);
    return all || specific ? { ...record, ...all, ...specific } : record;
  };
}

export function meanScenarioParameters(p) {
  const changed = new Map();
  for (const row of p.overrides) {
    const key = `${row.table}|${row.record}`;
    if (!changed.has(key)) changed.set(key, new Set());
    changed.get(key).add(row.field);
  }
  const sum = p.scenarios.reduce((a, s) => a + s.probability, 0);
  const cases = p.scenarios.map((s) => ({ params: scenarioParameters(p, s.id), weight: s.probability / sum }));
  return (key, row, period) => {
    const fields = changed.get(`${key}|${row.id ?? 'Project'}`);
    if (!fields) return row;
    const average = { ...row };
    const replacements = cases.map(({ params, weight }) => ({ row: params(key, row, period), weight }));
    for (const f of fields) average[f] = replacements.reduce((a, replacement) => a + replacement.weight * replacement.row[f], 0);
    return average;
  };
}

function unique(rows, keyOf, label, issues) {
  const keys = new Set();
  for (const row of rows) {
    const key = keyOf(row);
    if (keys.has(key)) issues.push(`${label} contains a duplicate for ${key}.`);
    keys.add(key);
  }
}

function checkFactors(r, label, issues) {
  if (r.renewable > r.energy || r.renewablePerKm > r.energyPerKm) issues.push(`${label} has renewable energy greater than energy use.`);
}

export function validateProject(p, { forSolve = true } = {}) {
  const issues = [];
  const warnings = [];
  const look = indexed(p);
  for (const [key, table] of Object.entries(TABLES)) {
    unique(p[key], (r) => r.id ?? r.year, table.label, issues);
    for (const r of p[key]) for (const f of table.fields) {
      if (f.table && r[f.key] !== null && !look[f.table].has(r[f.key])) issues.push(`${table.label} ${r.id}. ${f.label} ${r[f.key]} does not exist.`);
    }
  }
  for (const f of SETTINGS) {
    if (f.table && p.settings[f.key] !== null && !look[f.table].has(p.settings[f.key])) issues.push(`${f.label} does not exist.`);
  }
  unique(p.routes, (r) => `${r.from}/${r.to}/${r.product}/${r.mode.toLowerCase()}`, 'Routes', issues);
  unique(p.recipes, (r) => `${r.technology}/${r.product}/${r.side}`, 'Recipes', issues);
  for (const key of ['supplies', 'demands', 'storage', 'disposals']) {
    unique(p[key], (r) => `${r.node}/${r.product}${r.period ? '/' + r.period : ''}`, TABLES[key].label, issues);
  }
  for (const node of p.nodes) {
    if ((node.lat === null) !== (node.lon === null)) issues.push(`Node ${node.id} needs both latitude and longitude.`);
    if ((node.xKm === null) !== (node.yKm === null)) issues.push(`Node ${node.id} needs both projected coordinates.`);
  }
  unique(p.histories, (r) => `${r.scenario}/${r.period}`, 'Scenario histories', issues);
  for (const r of p.routes) {
    if (r.from === r.to) issues.push(`Route ${r.id} needs distinct endpoints.`);
    if (r.enabled && r.loss >= 1) issues.push(`Enabled route ${r.id} needs transit loss below one. Use Disposal to model elimination.`);
    if (r.distanceBasis === 'Road matrix' && r.distance === null) issues.push(`Route ${r.id} needs a distance from the road matrix.`);
    if (r.enabled && (r.costPerKm || r.emissionsPerKm || r.energyPerKm || r.renewablePerKm) && routeDistance(r, look.nodes).km === null) {
      issues.push(`Route ${r.id} needs a distance or two geocoded endpoints for its per-km factors.`);
    }
    checkFactors(r, `Route ${r.id}`, issues);
  }
  for (const r of p.storage) {
    if (Math.max(r.initial, r.terminal) > r.capacity) issues.push(`Storage ${r.id} has stock greater than capacity.`);
    if (r.initial > 0 && look.facilities.get(r.node)?.existing === false) issues.push(`Storage ${r.id} cannot start with stock at a candidate facility.`);
  }
  for (const r of p.technologies) {
    if ((r.maxExpansion === 0) !== (r.expansionSize === 0)) issues.push(`Technology ${r.id} needs both a positive expansion size and a positive expansion limit, or both zero.`);
    if (r.capacity + r.maxExpansion * r.expansionSize > NUMBER_MAX) issues.push(`Technology ${r.id} exceeds the supported capacity scale.`);
    if (!r.optional && r.installCost !== 0) issues.push(`Technology ${r.id} must enable the installation decision to charge installation cost.`);
  }
  const recipeByTech = Map.groupBy
    ? Map.groupBy(p.recipes, (r) => r.technology)
    : p.recipes.reduce((m, r) => m.set(r.technology, [...(m.get(r.technology) ?? []), r]), new Map());
  function checkRecipes(scenario, params) {
    for (const tech of p.technologies) {
      const recipe = recipeByTech.get(tech.id) ?? [];
      const input = recipe.filter((r) => r.side === 'Input');
      const output = recipe.filter((r) => r.side === 'Output');
      if (!input.length || !output.length) {
        if (forSolve && !scenario) issues.push(`Technology ${tech.id} needs at least one input and one output.`);
        continue;
      }
      if (!recipe.every((r) => look.products.get(r.product)?.massKg > 0)) continue;
      for (const t of scenario ? p.periods : [null]) {
        const mass = (rows) => rows.reduce((sum, r) => sum + params('recipes', r, t?.id).quantity * look.products.get(r.product).massKg, 0);
        const incoming = mass(input);
        if (mass(output) > incoming + Math.max(1e-7, 1e-9 * incoming)) {
          issues.push(`Technology ${tech.id}${scenario ? ` in ${scenario}/${t.id}` : ''} creates mass under the supplied kg conversions.`);
        }
      }
    }
  }
  checkRecipes(null, (_table, r) => r);
  for (const key of ['technologies', 'supplies', 'storage', 'disposals']) {
    for (const r of p[key]) checkFactors(r, `${TABLES[key].label} ${r.id}`, issues);
  }
  unique(p.overrides, (r) => [r.scenario, r.table, r.record, r.field, r.period ?? 'all'].join('/'), 'Overrides', issues);
  for (const r of p.overrides) {
    const fields = r.table === 'settings' ? SETTINGS : TABLES[r.table].fields;
    const target = r.table === 'settings' ? (r.record === 'Project' && p.settings) : look[r.table].get(r.record);
    if (!target || !OVERRIDE_FIELDS[r.table]?.includes(r.field)) {
      issues.push(`Override ${r.id} has an unsupported target or field.`);
      continue;
    }
    if ((target.period && r.period !== null) || (r.table === 'settings' && r.period !== null)) issues.push(`Override ${r.id} must leave the period scope blank for this target.`);
    try { fieldValue(r.value, fields.find((f) => f.key === r.field)); }
    catch (error) { issues.push(`Override ${r.id}. ${error.message}`); }
  }
  for (const scenario of p.scenarios) {
    const params = scenarioParameters(p, scenario.id);
    checkRecipes(scenario.id, params);
    const touched = new Map();
    for (const o of p.overrides) {
      if (o.scenario === scenario.id && o.table !== 'settings') touched.set(`${o.table}|${o.record}`, o);
    }
    for (const { table, record } of touched.values()) {
      const base = look[table]?.get(record);
      if (!base) continue;
      for (const t of p.periods) {
        if (base.period && base.period !== t.id) continue;
        const r = params(table, base, t.id);
        const label = `${scenario.id}/${t.id}/${record}`;
        checkFactors(r, label, issues);
        if (table === 'routes' && r.enabled && ((r.loss >= 1) ||
          ((r.costPerKm || r.emissionsPerKm || r.energyPerKm || r.renewablePerKm) && routeDistance(r, look.nodes).km === null))) {
          issues.push(`Scenario route ${label} needs loss below one and a distance when using per-km factors.`);
        }
        if (table === 'technologies' && r.capacity + r.maxExpansion * r.expansionSize > NUMBER_MAX) issues.push(`Scenario technology ${label} exceeds the supported capacity scale.`);
      }
    }
  }
  unique(p.provenance, (r) => `${r.table}/${r.record}/${r.field}`, 'Parameter sources', issues);
  for (const r of p.provenance) {
    const t = r.table === 'settings' ? (r.record === 'Project' ? SETTINGS : null) : (own(TABLES, r.table) ? TABLES[r.table].fields : null);
    const record = r.table === 'settings' ? p.settings : (own(look, r.table) ? look[r.table].get(r.table === 'cashFlows' ? Number(r.record.slice(1)) : r.record) : null);
    if (!t?.some((f) => f.key === r.field) || !record) issues.push(`Parameter source ${r.id} has an invalid field or record.`);
    if (r.lower !== null && r.upper !== null && r.lower > r.upper) issues.push(`Parameter source ${r.id} has a reversed range.`);
  }
  if (forSolve) {
    if (!p.periods.length || !p.nodes.length || !p.products.length) issues.push('Add at least one period, node and product.');
    if (!p.demands.length) issues.push('Add at least one demand row.');
    else if (!p.demands.some((r) => r.quantity > 0)) warnings.push('Base demand quantities are all zero.');
    if (!p.routes.some((r) => r.enabled)) warnings.push('There are no enabled routes. Only co-located activities can exchange product.');
    if (!p.settings.impactBoundary) warnings.push('The environmental accounting boundary is unspecified.');
    if (!p.settings.costYear && p.settings.datasetKind !== 'Synthetic') warnings.push('Add a price base year for comparing costs across studies.');
  }
  return { issues: [...new Set(issues)], warnings: [...new Set(warnings)] };
}
