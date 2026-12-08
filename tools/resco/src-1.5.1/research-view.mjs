import { ENERGY_CASES } from './energy-examples.mjs';
import { IMPACT_SAMPLE, screenInventory } from './impact-screening.mjs';
import { STATUS_LABELS } from './configuration.mjs';
import { button, element as e, fmt, panel, pct, selectField, tableView } from './ui.mjs';
import { message, t } from './i18n.mjs';

const format = (value) => JSON.stringify(value, null, 2);
const memory = {
  tab: 'energy', selected: ENERGY_CASES[0].id, energy: format(ENERGY_CASES[0].create()), impact: format(IMPACT_SAMPLE),
  results: { energy: null, impact: null }, errors: { energy: null, impact: null },
};
const body = (...contents) => e('div', { class: 'panel-body' }, contents);
const labels = [['energy', 'Energy capacity planning'], ['impact', 'Environmental screening']];
const textField = (label, control) => e('label', { class: 'field' }, e('span', {}, t(label)), control);
const data = (label, value) => [e('dt', {}, t(label)), e('dd', {}, value ?? '—')];
const dl = (items) => e('dl', { class: 'summary-list' }, items.map(([a, b]) => data(a, b)));
const metric = (currency, value) => Number.isFinite(value) ? currency + ' ' + fmt(value, 3) : '—';

function energyResults(r, actions) {
  if (!r) return null;
  const quantities = r.rows ?? [];
  return panel('Energy results', r.data?.name ?? null, actions,
    body(dl([
      ['Run status', t(STATUS_LABELS[r.status] ?? r.status)], ['Incumbent objective', metric(r.data?.currency, r.objective)],
      ['Best bound', metric(r.data?.currency, r.bound)], ['Relative MIP gap', pct(r.gap)],
      ['Capital spending', metric(r.data?.currency, r.capital)], ['Operating cost', metric(r.data?.currency, r.operating)],
      ['Solver', r.solverVersion ? 'HiGHS ' + r.solverVersion : '—'],
      ['Solve time', Number.isFinite(r.solverMs) ? fmt(r.solverMs, 0) + ' ms' : '—'],
      ['Validated primal', r.audit?.valid ? t('Passed') : '—'],
    ]), r.audit?.failures.length && e('p', { class: 'alert error' }, r.audit.failures.map(message).join(' · '))),
    quantities.length ? tableView(['Asset', 'Period', 'Process', 'Carrier', 'Quantity', 'Charge', 'Discharge', 'Curtailed', 'Loss'],
      quantities.slice(0, 120).map((a) => [a.id, a.period, t(a.kind), a.carrier, fmt(a.quantity, 4),
        fmt(a.charged, 4), fmt(a.discharged, 4), fmt(a.curtailed, 4), fmt(a.lost, 4)])) : null,
    r.capacities?.length ? tableView(['Asset', 'Bus', 'Capacity added', 'Installed capacity', 'Capital spending'],
      r.capacities.map((a) => [a.id, a.bus, fmt(a.capacityAdded, 4), fmt(a.capacity, 4), metric(r.data.currency, a.investment)])) : null);
}

function screeningResults(r, actions) {
  if (!r) return null;
  return panel('Inventory results', t(r.assessment) + ' · ' + r.boundary, actions,
    body(dl([
      ['GHG', fmt(r.totals.co2e, 4) + ' kg CO₂e'], ['GHG intensity', fmt(r.intensity, 4) + ' kg CO₂e / ' + r.functionalUnit],
      ['Energy use', fmt(r.totals.energy) + ' kWh'], ['Renewable share', pct(r.renewableShare)],
      ['Non-renewable energy', fmt(r.totals.nonRenewableEnergy) + ' kWh'], ['Water', fmt(r.totals.water) + ' m³'],
      ['Land', fmt(r.totals.land) + ' m²·year'], ['Waste', fmt(r.totals.waste) + ' kg'],
    ])),
    tableView(['Inventory stage', 'Activity', 'CO₂ kg', 'CH₄ kg', 'N₂O kg', 'GHG kg CO₂e', 'Factor source'],
      r.rows.slice(0, 150).map((a) => [a.stage, a.activity, fmt(a.co2, 4), fmt(a.ch4, 4), fmt(a.n2o, 4), fmt(a.co2e, 4), a.source])));
}

export function researchView({ busy, redraw, launch, saveExport, notice }) {
  const tab = memory.tab;
  const result = memory.results[tab];
  const input = e('textarea', { id: 'study-input', value: memory[tab], class: 'study-editor', dir: 'ltr', spellcheck: false,
    maxLength: 524288, disabled: busy, onInput: (event) => { memory[tab] = event.target.value; } });
  const load = e('input', { type: 'file', accept: '.json', hidden: true, onChange: async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;
      if (file.size > 524288) throw new Error('Study JSON exceeds 512 KiB.');
      const contents = await file.text();
      JSON.parse(contents);
      memory[tab] = contents;
      memory.results[tab] = null;
      memory.errors[tab] = null;
      redraw();
    } catch (error) { notice(error.message); }
  } });
  const run = () => {
    try {
      const raw = JSON.parse(memory[tab]);
      memory.errors[tab] = null;
      if (tab === 'energy') launch('energy', raw, (result) => {
        memory.results[tab] = result;
        memory.errors[tab] = result?.issues?.[0] ?? null;
      });
      else {
        memory.results[tab] = screenInventory(raw);
        redraw();
      }
    } catch (error) {
      memory.errors[tab] = error.message;
      memory.results[tab] = null;
      redraw();
    }
  };
  const reset = () => {
    memory[tab] = format(tab === 'energy' ? ENERGY_CASES.find((r) => r.id === memory.selected).create() : IMPACT_SAMPLE);
    memory.results[tab] = null;
    memory.errors[tab] = null;
    redraw();
  };
  const exportResult = result && button('Results JSON', () => saveExport(`resco-${tab}-results.json`, () => format(result), 'application/json'), { glyph: 'download' });
  const lp = tab === 'energy' && button('Model LP', () => {
    try { launch('energy-lp', result?.data ?? JSON.parse(memory[tab])); } catch (error) { notice(error.message); }
  }, { disabled: busy, glyph: 'download' });
  return [
    e('header', { class: 'page-head' }, e('div', {}, e('h1', {}, t('Research Workbench')),
      e('p', {}, t('Evaluate chronological energy networks and activity-based environmental inventories on this device.')))),
    e('div', { class: 'stack' },
      selectField('Module', labels, tab, (v) => { memory.tab = v; redraw(); }, 'study-module'),
      panel(tab === 'energy' ? 'Energy capacity planning' : 'Environmental screening',
        tab === 'energy' ? 'Electricity in MWh. Hydrogen and ammonia in kg. Chronological periods in hours.' : 'Record activity levels, source factors and a functional unit. Outputs are screening estimates.', null,
        body(
          tab === 'energy' && selectField('Energy case', ENERGY_CASES.map((r) => [r.id, r.label]), memory.selected, (v) => {
            if (busy) return;
            memory.selected = v;
            reset();
          }, 'energy-case'),
          textField('Editable study JSON', input),
          load,
          e('div', { class: 'actions' },
            button('Import study JSON', () => load.click(), { disabled: busy, glyph: 'upload' }),
            button('Restore example', reset, { disabled: busy }),
            button('Download study JSON', () => saveExport(`resco-${tab}-input.json`, () => memory[tab], 'application/json'), { glyph: 'download' }),
            button(tab === 'energy' ? 'Solve energy case' : 'Calculate inventory', run, { disabled: busy, glyph: 'play', kind: 'primary' }))),
        memory.errors[tab] && body(e('p', { class: 'alert error', attr: { role: 'alert' } }, message(memory.errors[tab])))),
      tab === 'energy' ? energyResults(result, [exportResult, lp]) : screeningResults(result, exportResult)),
  ];
}
