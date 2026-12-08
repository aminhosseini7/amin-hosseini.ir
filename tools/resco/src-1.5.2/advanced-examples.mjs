import { EXAMPLES } from './examples.mjs';
import { normalizeProject } from './project.mjs';

const facility = () => EXAMPLES.find((x) => x.id === 'benchmark').create();

export function multistageExample() {
  const p = facility();
  p.settings.name = 'Three-stage facility policy';
  p.settings.description = 'Four leaves reveal demand over three periods. The investment budget allows one facility.';
  p.settings.budget = 100;
  p.periods = ['P1', 'P2', 'P3'].map((id, i) => ({ id, name: 'Period ' + (i + 1) }));
  const supply = p.supplies[0];
  const demand = p.demands[0];
  p.supplies = p.periods.map(({ id }, i) => ({ ...supply, id: 'S' + (i + 1), period: id }));
  p.demands = p.periods.map(({ id }, i) => ({ ...demand, id: 'D' + (i + 1), period: id, quantity: [0, 10, 10][i] }));
  const cases = [['LL', 10, 10], ['LH', 10, 20], ['HL', 60, 80], ['HH', 60, 90]];
  p.scenarios = cases.map(([id]) => ({ id, name: id, probability: .25 }));
  p.histories = cases.flatMap(([id]) => ['Root', id[0] === 'L' ? 'Low' : 'High', id].map((history, i) => ({
    id: 'Info' + id + (i + 1), scenario: id, period: 'P' + (i + 1), history,
  })));
  p.overrides = cases.flatMap(([id, mid, last]) => [[2, mid], [3, last]].map(([i, value]) => ({
    id: 'Demand' + id + i, scenario: id, table: 'demands', record: 'D' + i, field: 'quantity', period: null, value,
  })));
  return normalizeProject(p);
}

export function budgetedExample() {
  const p = facility();
  p.settings.name = 'Budgeted transport cost';
  p.settings.description = 'Positive upward unit-cost deviations apply on the two routes through facility A.';
  p.routes.find((r) => r.id === 'SA').costDeviation = 2;
  p.routes.find((r) => r.id === 'AM').costDeviation = 1;
  return normalizeProject(p);
}

export const ADVANCED_EXAMPLES = [
  { id: 'multistage', name: 'Multistage facility policy', type: 'Three periods · four leaves', create: multistageExample },
  { id: 'budgeted', name: 'Budgeted transport cost', type: 'Nominal and worst-case comparison', create: budgetedExample },
];
