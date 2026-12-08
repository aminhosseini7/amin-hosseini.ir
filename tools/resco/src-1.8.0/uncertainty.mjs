import { indexed, scenarioParameters } from './project.mjs';

const SEP = '|';

export function informationTree(p) {
  const byLeaf = new Map(p.scenarios.map((leaf) => [leaf.id, new Map()]));
  for (const { scenario, period, history } of p.histories) {
    if (!byLeaf.has(scenario)) throw new Error('A history references an unknown scenario.');
    if (byLeaf.get(scenario).has(period)) throw new Error('Set one information node per leaf and period.');
    byLeaf.get(scenario).set(period, history);
  }
  const index = indexed(p);
  const overrides = new Map(p.overrides.map(({ table, record }) => [table + SEP + record, {
    table, record: table === 'settings' ? p.settings : index[table].get(record),
  }]));
  const params = new Map(p.scenarios.map((r) => [r.id, scenarioParameters(p, r.id)]));
  const probability = new Map(p.scenarios.map((r) => [r.id, r.probability]));
  const total = p.scenarios.reduce((sum, r) => sum + r.probability, 0);
  const prior = new Map();
  const nodes = [];
  for (const { id: t } of p.periods) {
    const current = new Map();
    for (const [leaf, periods] of byLeaf) {
      const history = periods.get(t);
      if (!history) throw new Error(`Scenario ${leaf} needs an information node in period ${t}.`);
      const parent = prior.get(leaf) ?? null;
      const key = t + SEP + history;
      const node = current.get(key) ?? { key, history, period: t, parent: parent?.key ?? null, leaves: [], mass: 0, parentMass: parent?.mass ?? 1 };
      if (node.parent !== (parent?.key ?? null)) throw new Error(`Information node ${history} in ${t} merges different histories.`);
      node.leaves.push(leaf);
      node.mass += probability.get(leaf) / total;
      current.set(key, node);
    }
    if (!prior.size && current.size !== 1) throw new Error('All leaves must share a first-period information node.');
    for (const node of current.values()) {
      const [first, ...others] = node.leaves;
      for (const { table, record } of overrides.values()) {
        if (!record || (record.period && record.period !== t)) continue;
        const changed = params.get(first)(table, record, t);
        for (const leaf of others) {
          const candidate = params.get(leaf)(table, record, t);
          if (Object.keys(changed).some((key) => candidate[key] !== changed[key])) {
            throw new Error(`Inputs visible at ${node.history} in ${t} differ before the scenarios branch.`);
          }
        }
      }
      for (const leaf of node.leaves) prior.set(leaf, node);
      node.conditional = node.mass / node.parentMass;
      nodes.push(node);
    }
  }
  return nodes;
}

export function exposurePremium(amounts, gamma) {
  const sorted = [...amounts].sort((a, b) => b - a);
  const budget = Math.min(sorted.length, gamma);
  const whole = Math.floor(budget);
  return sorted.slice(0, whole).reduce((sum, value) => sum + value, 0)
    + (budget - whole) * (sorted[whole] ?? 0);
}

export function tailRisk(outcomes, confidence) {
  const sorted = [...outcomes].sort((a, b) => a.cost - b.cost);
  let cumulative = 0;
  const threshold = sorted.find(({ weight }) => (cumulative += weight) >= confidence)?.cost ?? sorted.at(-1).cost;
  const excess = sorted.reduce((sum, { cost, weight }) => sum + weight * Math.max(0, cost - threshold), 0);
  return { var: threshold, cvar: threshold + excess / (1 - confidence) };
}
