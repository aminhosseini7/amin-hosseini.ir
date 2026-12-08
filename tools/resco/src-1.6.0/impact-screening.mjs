import { cleanRecord } from './project.mjs';

const label = (key, text, maxLength = 100) => ({ key, label: text, type: 'text', maxLength });
const number = (key, text, required = false, min = 0, max = 1e9) => ({
  key, label: text, type: 'number', min, max, ...(required ? {} : { default: 0 }),
});
const METRICS = ['co2', 'ch4', 'n2o', 'energy', 'renewable', 'water', 'land', 'waste'];
const FACTORS = [label('stage', 'Inventory stage'), label('activity', 'Activity'), label('unit', 'Activity unit', 24),
  label('source', 'Factor source', 400), number('quantity', 'Activity quantity', true),
  ...METRICS.map((k) => number(k, k))];
const META = [label('name', 'Inventory name'), label('scope', 'Geographic scope'), label('functionalUnit', 'Functional unit', 120),
  number('referenceYear', 'Reference year', true, 1900, 2300), label('quality', 'Data quality'),
  { key: 'boundary', label: 'System boundary', type: 'choice', choices: ['Gate-to-gate', 'Cradle-to-gate', 'Well-to-tank', 'Well-to-wheel'] },
  number('functionalQuantity', 'Functional quantity', true, 1e-9), label('gwpSource', 'GWP source and horizon', 500),
  number('gwpCH4', 'Methane GWP', true), number('gwpN2O', 'Nitrous oxide GWP', true),
  { key: 'allocation', label: 'Allocation method', type: 'choice', choices: ['None', 'Mass', 'Energy', 'Economic'], default: 'None' },
  { ...number('share', 'Allocation share', true, 0, 1), default: 1 }];

export const IMPACT_SAMPLE = {
  name: 'Synthetic pellet inventory', scope: 'Illustrative region', functionalUnit: 'tonne pellets', referenceYear: 2026,
  boundary: 'Gate-to-gate', quality: 'Synthetic screening factors', functionalQuantity: 10,
  gwpSource: 'Illustrative GWP100 for non-fossil methane and nitrous oxide. IPCC AR6 WGI Table 7.15, 27.2 and 273.',
  gwpCH4: 27.2, gwpN2O: 273, allocation: 'None', share: 1,
  inventory: [
    { stage: 'Conversion', activity: 'Pellet mill', unit: 'tonne', quantity: 10, co2: 5, ch4: .01, n2o: .001,
      energy: 180, renewable: 50, water: .12, land: .1, waste: .25, source: 'Synthetic demonstration coefficients' },
  ],
};

export function screenInventory(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.inventory) || !raw.inventory.length || raw.inventory.length > 4000) {
    throw new Error('Provide an inventory with 1–4,000 rows.');
  }
  const { inventory, ...metadata } = raw;
  const meta = cleanRecord(metadata, META, { rejectUnknown: true });
  if (!Number.isInteger(meta.referenceYear)) throw new Error('Reference year must be an integer.');
  if (meta.allocation === 'None' && meta.share !== 1) throw new Error('An unallocated inventory requires an allocation share of one.');
  const totals = Object.fromEntries([...METRICS, 'co2e', 'nonRenewableEnergy'].map((key) => [key, 0]));
  const rows = inventory.map((input) => {
    const row = cleanRecord(input, FACTORS, { rejectUnknown: true });
    if (row.renewable > row.energy) throw new Error('Renewable energy exceeds total energy.');
    const amounts = Object.fromEntries(METRICS.map((k) => [k, row[k] * row.quantity * meta.share]));
    amounts.co2e = amounts.co2 + meta.gwpCH4 * amounts.ch4 + meta.gwpN2O * amounts.n2o;
    amounts.nonRenewableEnergy = amounts.energy - amounts.renewable;
    for (const key of Object.keys(totals)) totals[key] += amounts[key];
    return { stage: row.stage, activity: row.activity, source: row.source, ...amounts };
  });
  return { assessment: 'Screening assessment', ...meta, totals, rows,
    intensity: totals.co2e / meta.functionalQuantity, renewableShare: totals.energy ? totals.renewable / totals.energy : null };
}
