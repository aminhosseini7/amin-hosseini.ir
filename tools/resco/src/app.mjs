import { blankProject, cleanRecord, MAX_FILE_BYTES, normalizeProject, RELEASE, routeDistance, SETTINGS, TABLES, validateProject } from './project.mjs';
import { EXAMPLES } from './examples.mjs';
import { COST_PARTS, OBJECTIVES } from './network-model.mjs';
import { MODES, STATUS_LABELS } from './optimizer.mjs';
import { deleteProject, listProjects, saveProject } from './storage.mjs';
import { networkView } from './network-view.mjs';
import { bars, button, element as e, fmt, icon, panel, pct, scatter, selectField, tableView } from './ui.mjs';

const PAGES = [
  ['overview', 'Overview', 'overview'], ['network', 'Network Designer', 'network'], ['data', 'Data Manager', 'database'],
  ['optimize', 'Optimization Studio', 'optimize'], ['results', 'Results', 'results'], ['pareto', 'Scenarios & Pareto', 'compare'],
  ['economics', 'Economic Analysis', 'finance'], ['docs', 'Documentation', 'book'],
];
const COST_LABELS = ['Construction', 'Technology installation', 'Capacity expansion', 'Fixed operation', 'Procurement', 'Processing', 'Transportation', 'Inventory', 'Disposal', 'Carbon charges', 'Shortfall penalty'];
const defaultSettings = () => ({ mode: 'deterministic', objective: 'cost', scenario: '', allowShortage: false,
  timeLimit: 20, gap: 0, costWeight: .5, points: 7, epsilonMin: null, epsilonMax: null, valueMetrics: false });
const defaultMap = () => ({ product: '', nodeKind: '', period: '', scenario: '' });
const state = { project: EXAMPLES[0].create(), page: 'overview', table: 'nodes', id: null, revision: null, dirty: false,
  result: null, finance: null, job: null, saving: false, progress: null, settings: defaultSettings(), map: defaultMap(),
  resultScenario: null, pageNum: 0, engineLoaded: false, localCache: false };
const main = document.getElementById('main');
const dialog = document.getElementById('dialog');
const fileInput = document.getElementById('file-input');
const notice = document.getElementById('notification');
let importTarget = null;
let noticeTimer;

function showNotice(text) {
  notice.textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 6500);
}
function pageHead(title, description, tools) {
  return e('header', { class: 'page-head' }, e('div', {}, e('h1', {}, title), description && e('p', {}, description)),
    tools && e('div', { class: 'actions' }, tools));
}
function body(...children) { return e('div', { class: 'panel-body' }, ...children); }
function badge(text, kind) { return e('span', { class: `badge ${kind ?? ''}` }, text); }
function stat(name, value, glyph, caption) {
  return e('div', { class: 'stat' }, e('div', {}, e('p', { class: 'stat-label' }, name),
    e('strong', {}, value), caption && e('small', {}, caption)), e('span', { class: 'stat-icon' }, icon(glyph)));
}
function alertBlock(messages, kind = '') {
  if (!messages?.length) return null;
  return e('div', { class: `alert ${kind}` }, messages.length === 1 ? messages[0]
    : e('ul', {}, messages.slice(0, 20).map((m) => e('li', {}, m)), messages.length > 20 ? e('li', {}, `${messages.length - 20} additional issues.`) : null));
}
function readStatus(data) {
  if (data?.status === 'optimal' && data.gap > 1e-8) return 'Optimal within requested gap';
  if (data?.status === 'feasible' && data.termination === 'time_limit') return 'Time limit reached · feasible incumbent';
  return STATUS_LABELS[data?.status] ?? 'No run yet';
}
function link(label, href, kind = 'secondary') { return e('a', { class: `button ${kind}`, href }, label); }
function listPairs(items) { return e('dl', { class: 'summary-list' }, items.map(([label, value]) => [e('dt', {}, label), e('dd', {}, value ?? '—')])); }
const currency = (value) => Number.isFinite(value) ? `${state.project.settings.currency} ${fmt(value)}` : '—';
const caseId = (r) => r.id ?? '';
const projectName = () => state.project.settings.name;
const fileName = () => projectName().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'resco-project';

function go(page, focus = true) {
  state.page = page;
  render();
  if (focus) main.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function setTable(table) {
  state.table = table;
  state.pageNum = 0;
  go('data');
}
function allowReplace() {
  if (state.job || state.saving) { showNotice('Wait for the current operation to finish.'); return false; }
  return !state.dirty || window.confirm('Discard unsaved changes to this project?');
}
function switchProject(project, record = null, target = 'overview') {
  state.project = normalizeProject(project);
  state.id = record?.id ?? null;
  state.revision = record?.revision ?? record?.updated ?? null;
  state.dirty = false;
  state.result = null;
  state.finance = null;
  state.resultScenario = null;
  state.settings = defaultSettings();
  state.map = defaultMap();
  state.pageNum = 0;
  dialog.close();
  go(target);
}
function dirtyProject(next) {
  state.project = next;
  state.dirty = true;
  state.result = null;
  state.finance = null;
  if (!next.scenarios.some((s) => s.id === state.settings.scenario)) state.settings.scenario = '';
  if (!next.periods.some((t) => t.id === state.map.period)) state.map.period = '';
  if (!next.products.some((p) => p.id === state.map.product)) state.map.product = '';
  render();
}
function loadExample(ex) {
  if (allowReplace()) switchProject(ex.create());
}
function showDialog(title, content, actions = null) {
  dialog.replaceChildren(e('header', { class: 'dialog-head' }, e('h2', { id: 'dialog-title' }, title),
    button('Close', () => dialog.close(), { glyph: 'close', kind: 'text' })),
  e('div', { class: 'dialog-body' }, content), actions && e('footer', { class: 'dialog-actions' }, actions) || '');
  if (!dialog.open) dialog.showModal();
}

async function saveCurrent(copy = false) {
  if (state.saving || state.job) return;
  state.saving = true;
  renderTop();
  try {
    const project = normalizeProject(state.project);
    if (copy) project.settings.name = `${project.settings.name.slice(0, 112)} (copy)`;
    const record = await saveProject(project, copy ? null : state.id, copy ? null : state.revision);
    state.id = record.id;
    state.revision = record.revision;
    state.project = record.project;
    state.dirty = false;
    if (copy) { state.result = null; state.finance = null; }
    showNotice(copy ? 'Project copy saved on this device.' : 'Project saved on this device.');
    dialog.close();
  } catch (error) {
    showNotice(error.message + ' You can export a JSON backup.');
  } finally { state.saving = false; render(); }
}

async function browseProjects() {
  if (state.job || state.saving) return;
  showDialog('Projects on this device', e('p', { class: 'quiet' }, 'Opening project storage…'));
  try {
    const projects = await listProjects();
    if (!dialog.open || dialog.querySelector('h2')?.textContent !== 'Projects on this device') return;
    showDialog('Projects on this device', projects.length ? projects.map((r) => e('div', { class: 'project-row' },
      e('div', {}, e('strong', {}, r.project.settings.name), e('small', { class: 'quiet' }, new Date(r.updated).toLocaleString())),
      e('div', { class: 'actions' },
        button('Open', () => { if (allowReplace()) switchProject(r.project, r); }, { kind: 'compact' }),
        button('Delete', async () => {
          if (!window.confirm(`Delete the saved copy of “${r.project.settings.name}” from this browser?`)) return;
          try {
            await deleteProject(r.id);
            if (state.id === r.id) { state.id = null; state.revision = null; state.dirty = true; render(); }
            await browseProjects();
          } catch (error) { showNotice(error.message); }
        }, { kind: 'danger compact' })))) : e('p', { class: 'quiet' }, 'Save a project to reopen it here later.'),
    [button('New project', () => {
      if (!allowReplace()) return;
      switchProject(blankProject(), null, 'data');
      editSettings();
    }, { glyph: 'plus', kind: 'primary' }), button('Import file', () => chooseFile(null), { glyph: 'upload' }),
    button('Save a copy', () => saveCurrent(true), { glyph: 'save' })]);
  } catch (error) { showDialog('Projects on this device', alertBlock([error.message], 'error')); }
}

function recordForm(fields, existing, submit) {
  const form = e('form', { class: 'stack' });
  const error = e('div', { attr: { role: 'alert' } });
  function inputField(f) {
    const value = existing?.[f.key] ?? f.default ?? '';
    const id = 'edit-' + f.key;
    const frozen = Boolean(existing && ('id' in existing || 'year' in existing) && ['id', 'year'].includes(f.key));
    let control;
    if (f.type === 'boolean') {
      control = e('input', { id, name: f.key, type: 'checkbox', checked: value === true });
      return e('label', { class: 'check-field' }, control, f.label);
    }
    if (f.choices || f.table) {
      const candidates = f.choices?.map((key) => [key, key]) ?? state.project[f.table].map((row) => [row.id, row.name ? `${row.name} (${row.id})` : row.id]);
      control = e('select', { id, name: f.key, disabled: frozen, required: f.default === undefined },
        e('option', { value: '' }, f.default === null ? 'None' : 'Choose a value'),
        candidates.map(([key, caption]) => e('option', { value: key }, caption)));
      control.value = value;
    } else if (f.maxLength > 120) {
      control = e('textarea', { id, name: f.key, value, maxLength: f.maxLength });
    } else {
      control = e('input', { id, name: f.key, value, type: f.type === 'number' ? 'number' : 'text', readOnly: frozen,
        required: f.default === undefined, ...f.type === 'number' ? { min: f.min, max: f.max, step: f.integer ? 1 : 'any' } : { maxLength: f.maxLength ?? 100 } });
    }
    return e('label', { class: `field${f.maxLength > 120 ? ' wide' : ''}`, htmlFor: id },
      e('span', {}, f.label + (f.default === undefined ? ' *' : '')), control, f.unit && e('small', {}, f.unit));
  }
  form.append(e('div', { class: 'fields' }, fields.map(inputField)), error,
    e('div', { class: 'actions' }, button('Apply changes', null, { type: 'submit', glyph: 'check', kind: 'primary' }),
      button('Cancel', () => dialog.close())));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const raw = Object.fromEntries(fields.map((f) => {
        const input = form.elements.namedItem(f.key);
        return [f.key, f.type === 'boolean' ? input.checked : input.value];
      }));
      submit(cleanRecord(raw, fields, { convert: true }));
      dialog.close();
    } catch (err) { error.replaceChildren(alertBlock([err.message], 'error')); }
  });
  return form;
}

function editSettings() {
  if (state.job || state.saving) return;
  showDialog('Project settings', recordForm(SETTINGS, state.project.settings, (settings) => dirtyProject({ ...state.project, settings })));
}
function editRow(key, id = null) {
  if (state.job || state.saving) return;
  const tab = TABLES[key];
  const rows = state.project[key];
  const row = rows.find((r) => (r.id ?? r.year) === id);
  const desc = key === 'overrides'
    ? e('p', { class: 'quiet' }, 'Use a documented field key such as quantity, limit, cost, or availability. Use Project as the record for carbonPrice.')
    : null;
  const form = recordForm(tab.fields, row, (value) => {
    const keyValue = value.id ?? value.year;
    if (rows.some((r) => r !== row && (r.id ?? r.year) === keyValue)) throw new Error('That ID or year already exists.');
    const next = row ? rows.map((r) => r === row ? value : r) : [...rows, value];
    dirtyProject(normalizeProject({ ...state.project, [key]: next }));
  });
  showDialog(row ? `Edit ${tab.label} · ${id}` : `Add record · ${tab.label}`, [desc, form],
    row && button('Delete record', () => {
      if (!window.confirm(`Delete record “${id}”? Connected records may need updating.`)) return;
      dialog.close();
      dirtyProject({ ...state.project, [key]: rows.filter((r) => r !== row) });
    }, { kind: 'danger' }));
}
function inspectNetwork(key, id) {
  const row = state.project[key].find((r) => r.id === id);
  if (!row) return;
  const lookup = new Map(state.project.nodes.map((n) => [n.id, n]));
  const mapped = state.result?.solution?.scenarios.find((s) => caseId(s) === state.map.scenario) ?? selectedScenario();
  const activity = mapped?.operations.find((r) => r.record === id && r.kind === 'flow' && r.period === (state.map.period || state.project.periods[0]?.id));
  const readout = key === 'routes'
    ? [['Endpoints', row.from + ' → ' + row.to], ['Mode and product', row.mode + ' · ' + row.product],
      ['Distance', `${fmt(routeDistance(row, lookup).km)} km · ${routeDistance(row, lookup).basis}`],
      ['Dispatch capacity', fmt(row.capacity)], ['Transit loss', pct(row.loss)],
      ['Dispatched / arrived', activity ? fmt(activity.quantity) + ' / ' + fmt(activity.arrived) : 'Solve to view flows']]
    : [['Node type', row.kind], ['Latitude / longitude', `${fmt(row.lat, 4)} / ${fmt(row.lon, 4)}`],
      ['Facility status', state.project.facilities.some((f) => f.id === id) ? 'Facility configured' : 'Network node'],
      ['Technologies', state.project.technologies.filter((k) => k.node === id).map((k) => k.name).join(', ') || '—']];
  showDialog(key === 'routes' ? `Route ${id}` : row.name, listPairs(readout),
    button('Edit record', () => editRow(key, id), { glyph: 'edit', disabled: Boolean(state.job) }));
}

function chooseFile(key) {
  if (key ? state.job || state.saving : !allowReplace()) return;
  importTarget = key;
  fileInput.value = '';
  fileInput.accept = key ? '.csv' : '.json,.xlsx';
  fileInput.click();
}
async function importFile() {
  const file = fileInput.files[0];
  if (!file) return;
  const target = importTarget;
  const initialProject = state.project;
  function checkDestination() {
    if (state.project !== initialProject || state.job || state.saving) throw new Error('The workspace changed while reading the file. Open the file again.');
  }
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('Maximum input file size is 8 MiB.');
    const io = await import('./exchange.mjs');
    if (target) {
      if (!/\.csv$/i.test(file.name)) throw new Error('Select a CSV for this table.');
      const records = io.importRows(io.parseCsv(await file.text()), TABLES[target].fields);
      checkDestination();
      const project = normalizeProject({ ...state.project, [target]: records });
      const { issues } = validateProject(project, { forSolve: false });
      if (issues.length) throw new Error(issues[0]);
      if (!window.confirm(`Replace ${TABLES[target].label} with ${records.length} imported rows?`)) return;
      dirtyProject(project);
      showNotice(`Imported ${records.length} rows.`);
      return;
    }
    const project = /\.xlsx$/i.test(file.name) ? await io.readXlsx(await file.arrayBuffer())
      : /\.json$/i.test(file.name) ? normalizeProject(JSON.parse(await file.text())) : null;
    if (!project) throw new Error('Select a RESCO JSON project or an XLSX workbook.');
    checkDestination();
    const { issues } = validateProject(project, { forSolve: false });
    if (issues.length) throw new Error(issues[0]);
    switchProject(project);
    state.dirty = true;
    renderTop();
    showNotice('Project imported. Save it to keep it on this device.');
  } catch (error) { showNotice(`Import failed. ${error.message}`); }
}
fileInput.addEventListener('change', importFile);

async function saveExport(name, getContent, type) {
  try {
    const io = await import('./exchange.mjs');
    io.download(name, await getContent(io), type);
  } catch (error) { showNotice(`Export failed. ${error.message}`); }
}
const projectJson = () => saveExport(fileName() + '.json', () => JSON.stringify(state.project, null, 2), 'application/json');
const projectXlsx = () => saveExport(fileName() + '.xlsx', (io) => io.createXlsx(io.projectSheets(state.project)));
function checkoutExports() {
  showDialog('Export project', e('p', { class: 'quiet' }, 'Keep an editable backup of the current input data.'), [
    button('Project JSON', projectJson, { glyph: 'download' }),
    button('Project Excel', projectXlsx, { glyph: 'download' }),
    link('Excel input template', './templates/RESCO_Excel_Input_Template.xlsx'),
  ]);
}

function modeSetting(value) {
  state.settings.mode = value;
  if (['robust', 'pareto'].includes(value) || (value !== 'deterministic' && state.settings.objective === 'weighted')) state.settings.objective = 'cost';
  renderMain();
}
function objectiveSetting(value) {
  state.settings.objective = value;
  if (value === 'service') state.settings.allowShortage = true;
  renderMain();
}
function setProgress(text) {
  state.progress = text;
  const inline = document.getElementById('progress-message');
  if (inline) inline.textContent = text ?? '';
  const short = document.getElementById('engine-now');
  if (short) short.textContent = text ?? '';
}
function endJob(job) {
  if (state.job !== job) return false;
  clearTimeout(job.guard);
  job.worker.terminate();
  state.job = null;
  state.progress = null;
  return true;
}
function cancel() {
  const job = state.job;
  if (!job || !endJob(job)) return;
  if (job.type === 'solve') state.result = { status: 'cancelled', requested: { ...state.settings } };
  render();
  showNotice('Worker stopped.');
}
function launch(type = 'solve') {
  if (state.job || state.saving) return;
  let worker;
  try { worker = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }); }
  catch (error) { showNotice(`Worker could not start. ${error.message}`); return; }
  const options = type === 'solve' ? { ...state.settings } : state.result?.modelOptions;
  const job = { worker, type };
  state.job = job;
  if (type === 'solve') state.result = null;
  setProgress(type === 'solve' ? 'Validating project data' : 'Building LP export');
  const errorDone = (message) => {
    if (!endJob(job)) return;
    if (type === 'solve') {
      state.result = { status: 'solver_failure', issues: [message], requested: options };
      go('results');
    } else { render(); showNotice(message); }
  };
  job.guard = setTimeout(() => errorDone('The worker exceeded its response window. Retry with a smaller model or a working local connection.'), (90 + (options?.timeLimit ?? 20)) * 1000);
  worker.addEventListener('error', (event) => errorDone(event.message || 'The worker script failed to load.'));
  worker.addEventListener('messageerror', () => errorDone('The worker response could not be read.'));
  worker.addEventListener('message', ({ data }) => {
    if (state.job !== job) return;
    if (data.type === 'progress') { setProgress(data.message); return; }
    if (data.type === 'error') { errorDone(data.message); return; }
    if (!endJob(job)) return;
    if (data.type === 'lp') {
      saveExport(fileName() + '.lp', () => data.content);
      render();
    } else if (data.type === 'result') {
      state.result = data.result;
      state.engineLoaded ||= Boolean(data.result.solverVersion);
      if (data.result.solverVersion) navigator.serviceWorker?.ready.then((registration) => registration.active?.postMessage('cache-downloaded-engine')).catch(() => {});
      state.resultScenario = null;
      state.map.scenario = '';
      go(['scenarios', 'pareto'].includes(options.mode) ? 'pareto' : 'results');
    }
  });
  worker.postMessage({ type, project: state.project, settings: options });
  render();
}

function renderTop() {
  document.getElementById('nav').replaceChildren(...PAGES.map(([key, label, glyph]) =>
    e('button', { class: 'nav-button', type: 'button', attr: { 'aria-current': state.page === key ? 'page' : 'false' },
      onClick: () => go(key) }, icon(glyph, 17), label)));
  document.getElementById('crumb').replaceChildren('Workspace', icon('chevron', 13),
    e('strong', {}, PAGES.find(([x]) => x === state.page)[1]));
  const disabled = Boolean(state.job || state.saving);
  document.getElementById('top-actions').replaceChildren(
    button('Projects', browseProjects, { glyph: 'folder', disabled }),
    button(state.saving ? 'Saving…' : state.dirty ? 'Save changes' : 'Save project', () => saveCurrent(), { glyph: 'save', disabled }),
    state.job ? button('Cancel', cancel, { glyph: 'stop' }) : button('Run optimization', () => launch(), { glyph: 'play', kind: 'primary' }));
  document.getElementById('sidebar-foot').replaceChildren(e('div', { class: 'local-note' }, icon('shield', 19),
    e('div', {}, 'On-device workspace', e('small', {}, state.localCache ? 'App shell saved for offline use' : 'Project data stays in this browser'))));
}
function smallNetwork(compact = false) {
  return networkView(state.project, state.result?.solution, state.map, (key, value) => {
    state.map[key] = value;
    renderMain();
    const id = { product: 'network-product', nodeKind: 'network-type', period: 'network-period', scenario: 'network-scenario' }[key];
    document.getElementById(id)?.focus();
  }, inspectNetwork, { compact });
}

function engineCard() {
  const controls = selectField('Objective', Object.entries(OBJECTIVES).filter(([key]) =>
    (!['robust', 'pareto'].includes(state.settings.mode) || key === 'cost') && (state.settings.mode === 'deterministic' || key !== 'weighted')),
  state.settings.objective, objectiveSetting);
  const card = panel('Optimization', MODES[state.settings.mode], null, body(controls,
    e('div', { class: 'engine-ready' }, e('i'), e('span', { id: 'engine-now' }, state.progress ?? (state.engineLoaded ? 'HiGHS engine available' : 'HiGHS · loads on first solve'))),
    e('div', { class: 'engine-actions' }, state.job ? button('Cancel run', cancel, { glyph: 'stop' }) : button('Solve network', () => launch(), { glyph: 'play', kind: 'light' }),
      button('Solver settings', () => go('optimize'), { glyph: 'optimize' }))));
  card.classList.add('engine-card');
  return card;
}

function overview() {
  const { project: p, result } = state;
  return [
    e('header', { class: 'hero' }, e('div', {}, badge(p.settings.datasetKind === 'Synthetic' ? 'Synthetic dataset' : 'User dataset', p.settings.datasetKind === 'Synthetic' ? 'synthetic' : ''),
      e('h1', {}, p.settings.name), p.settings.description && e('p', {}, p.settings.description)),
    e('div', { class: 'actions' }, button('Project settings', editSettings, { glyph: 'edit', disabled: Boolean(state.job) }))),
    e('div', { class: 'stats' },
      stat('Network nodes', p.nodes.length, 'pin', `${p.facilities.filter((f) => !f.existing).length} candidate facilities`),
      stat('Enabled routes', p.routes.filter((r) => r.enabled).length, 'network', `${p.products.length} products`),
      stat('Planning periods', p.periods.length, 'layers', `${p.scenarios.length} named scenarios`),
      stat(result?.solution ? 'Modeled cost' : 'Last run', result?.solution ? currency(result.metrics.cost) : result ? readStatus(result) : '—', 'results',
        result?.solution ? readStatus(result) : 'Current project')),
    e('div', { class: 'split' },
      panel('Supply chain network', 'Select a node or route to inspect its data.', button('Open designer', () => go('network')), smallNetwork(true)),
      e('div', { class: 'stack' }, engineCard(), panel('Project files', null, null, body(e('div', { class: 'actions' },
        button('Import', () => chooseFile(null), { glyph: 'upload', disabled: Boolean(state.job) }),
        button('Export', checkoutExports, { glyph: 'download' })))))),
    e('div', { class: 'stack' }, panel('Example projects', 'Illustrative data for reproducing model behavior.', null,
      body(e('div', { class: 'examples-list' }, EXAMPLES.map((ex) => e('button', { type: 'button', class: 'example-card', disabled: Boolean(state.job),
        onClick: () => loadExample(ex) }, e('strong', {}, ex.name), e('small', {}, ex.type))))))),
  ];
}

function networkPage() {
  const { project: p } = state;
  return [
    pageHead('Network Designer', 'Inspect links and facilities. Define transport distance directly or use the great-circle distance.', [
      button('Add node', () => editRow('nodes'), { glyph: 'plus', disabled: Boolean(state.job) }),
      button('Add route', () => editRow('routes'), { glyph: 'plus', disabled: Boolean(state.job) }),
    ]),
    e('div', { class: 'stack' },
      panel('Network and flows', null, null, smallNetwork()),
      e('div', { class: 'pair' },
        panel('Nodes', null, button('Edit nodes', () => setTable('nodes')), tableView(['ID', 'Name', 'Type'],
          p.nodes.slice(0, 20).map((n) => [n.id, n.name, n.kind]))),
        panel('Routes', null, button('Edit routes', () => setTable('routes')), tableView(['ID', 'From', 'To', 'Product', 'Enabled'],
          p.routes.slice(0, 20).map((r) => [r.id, r.from, r.to, r.product, r.enabled ? 'Yes' : 'No']))))),
  ];
}

function dataPage() {
  const key = state.table;
  const tab = TABLES[key];
  const records = state.project[key];
  const selected = tab.fields.slice(0, 7);
  const pageCount = Math.max(1, Math.ceil(records.length / 25));
  state.pageNum = Math.min(state.pageNum, pageCount - 1);
  const start = state.pageNum * 25;
  const menu = e('div', { class: 'panel data-menu', attr: { 'aria-label': 'Input tables' } },
    Object.entries(TABLES).map(([k, t]) => e('button', { type: 'button', attr: { 'aria-current': String(k === key) },
      onClick: () => { state.table = k; state.pageNum = 0; renderMain(); } }, t.label, e('small', {}, state.project[k].length))));
  return [
    pageHead('Data Manager', 'Edit the input tables or import values from a RESCO workbook.', [
      button('Project settings', editSettings, { glyph: 'edit', disabled: Boolean(state.job) }),
      button('Validate', () => {
        const report = validateProject(normalizeProject(state.project));
        showDialog('Input validation', [report.issues.length ? alertBlock(report.issues, 'error') : e('p', {}, 'Input structure and cross-references passed.'), alertBlock(report.warnings)]);
      }, { glyph: 'check' }), button('Export', checkoutExports, { glyph: 'download' }),
    ]),
    e('div', { class: 'record-grid' }, menu,
      panel(tab.label, `${records.length} records`, [
        button('Import CSV', () => chooseFile(key), { glyph: 'upload', disabled: Boolean(state.job) }),
        button('Export CSV', () => saveExport(key + '.csv', (io) => io.toCsv(io.tableRows(records, tab.fields))), { glyph: 'download' }),
        button('Add record', () => editRow(key), { glyph: 'plus', kind: 'primary', disabled: Boolean(state.job) }),
      ], tableView([...selected.map((f) => f.label), 'Record'],
      records.slice(start, start + 25).map((r) => [...selected.map((f) => f.type === 'boolean' ? (r[f.key] ? 'Yes' : 'No') : r[f.key]),
        button('Edit', () => editRow(key, r.id ?? r.year), { kind: 'compact', title: 'Edit ' + (r.id ?? r.year), disabled: Boolean(state.job) })])),
      pageCount > 1 && body(e('div', { class: 'actions' },
        button('Previous', () => { state.pageNum--; renderMain(); }, { disabled: state.pageNum === 0 }),
        e('span', { class: 'quiet' }, `Page ${state.pageNum + 1} of ${pageCount}`),
        button('Next', () => { state.pageNum++; renderMain(); }, { disabled: state.pageNum === pageCount - 1 }))))),
  ];
}

function numericSetting(key, label, min, max, step = 'any') {
  return e('label', { class: 'field' }, e('span', {}, label), e('input', { type: 'number', min, max, step,
    value: state.settings[key] ?? '', onInput: (event) => {
      state.settings[key] = event.target.validity.badInput ? NaN : event.target.value === '' ? null : event.target.valueAsNumber;
    } }));
}
function checkbox(key, label) {
  return e('label', { class: 'check-field' }, e('input', { type: 'checkbox', checked: state.settings[key],
    onChange: (event) => { state.settings[key] = event.target.checked; } }), label);
}
function optimizePage() {
  const s = state.settings;
  const run = state.job ? button('Cancel run', cancel, { glyph: 'stop' }) : button('Run optimization', () => launch(), { glyph: 'play', kind: 'primary' });
  return [
    pageHead('Optimization Studio', 'Choose the information available to the model and the objective to optimize.', run),
    e('div', { class: 'pair' },
      panel('Model configuration', null, null, body(
        selectField('Analysis mode', Object.entries(MODES), s.mode, modeSetting, 'analysis-mode'),
        selectField('Objective', Object.entries(OBJECTIVES).filter(([key]) =>
          (!['robust', 'pareto'].includes(s.mode) || key === 'cost') && (s.mode === 'deterministic' || key !== 'weighted')),
        s.objective, objectiveSetting, 'objective'),
        ['deterministic', 'pareto'].includes(s.mode) ? selectField('Input scenario', [['', 'Base inputs'], ...state.project.scenarios.map((r) => [r.id, r.name])],
          s.scenario, (v) => { s.scenario = v; }, 'input-scenario') : null,
        checkbox('allowShortage', 'Allow demand shortfall'),
        s.mode === 'stochastic' && s.objective === 'cost' ? checkbox('valueMetrics', 'Calculate EVPI and VSS') : null,
        s.objective === 'weighted' ? numericSetting('costWeight', 'Normalized cost weight', 0, 1, .01) : null,
        s.mode === 'pareto' ? e('div', { class: 'fields' }, numericSetting('points', 'Sample points', 2, 21, 1),
          numericSetting('epsilonMin', 'Minimum ε (kg CO₂e, optional)', 0, 1e20),
          numericSetting('epsilonMax', 'Maximum ε (kg CO₂e, optional)', 0, 1e20)) : null)),
      panel('Solver settings', 'HiGHS 1.16.0 · WebAssembly', null, body(
        numericSetting('timeLimit', 'Analysis time limit (seconds)', 0, 600, 1),
        numericSetting('gap', 'Relative MIP gap (fraction)', 0, .2, .0001),
        e('p', { class: 'quiet' }, 'The time budget is shared across analysis passes. A separate worker keeps the project editable after cancellation.'),
        button('Manage scenario data', () => setTable('scenarios'))))),
  ];
}

function selectedScenario(result = state.result) {
  const scenarios = result?.solution?.scenarios;
  return scenarios?.find((r) => caseId(r) === state.resultScenario) ?? scenarios?.[0];
}
function outcomeMeta(r) {
  return listPairs([['Run status', readStatus(r)], ['Termination', r.termination],
    ['Solver', r.solverVersion && `HiGHS ${r.solverVersion} · ${r.solverRevision}`],
    ['Raw objective', fmt(r.objective, 6)], ['MIP gap', pct(r.gap)], ['MIP bound', fmt(r.bound, 5)],
    ['Analysis time', r.elapsedTotalMs != null ? `${fmt(r.elapsedTotalMs, 1)} ms` : '—'],
    ['Largest model', r.largestModel?.columns ? `${fmt(r.largestModel.columns, 0)} columns · ${fmt(r.largestModel.rows, 0)} rows` : '—'],
    ['Validated primal', r.audit?.valid ? 'Bounds, rows, integrality and objective reconciled' : '—']]);
}

async function resultExport(type) {
  const r = state.result;
  if (!r) return;
  const p = state.project;
  const rows = r.solution?.scenarios.flatMap((sc) => sc.operations.map((op) => [sc.name, op.kind, op.record, op.period,
    op.product, op.from ?? op.node, op.to, op.quantity, op.arrived, op.distance, op.distanceBasis, op.cost, op.emissions, op.energy, op.renewable, op.water])) ?? [];
  rows.unshift(['Scenario', 'Kind', 'Record', 'Period', 'Product', 'Node or from', 'To', 'Quantity', 'Arrived',
    'Distance km', 'Distance basis', `Activity cost (${p.settings.currency})`, 'GHG kg CO2e', 'Energy kWh', 'Renewable kWh', 'Water m3']);
  const summary = [['Scenario', 'Probability', 'Total modeled cost', 'CAPEX', 'OPEX', 'GHG kg CO2e', 'Energy kWh', 'Revenue', 'Service fraction'],
    ...(r.solution?.scenarios.map((x) => [x.name, x.probability, x.cost, x.capex, x.opex, x.emissions, x.energy, x.revenue, x.service]) ?? [])];
  if (type === 'csv') return saveExport(fileName() + '-operations.csv', (io) => io.toCsv(rows), 'text/csv;charset=utf-8');
  if (type === 'json') return saveExport(fileName() + '-results.json', () => JSON.stringify({ input: p, analysis: r }, null, 2), 'application/json');
  const meta = [['Field', 'Value'], ['Dataset', p.settings.name], ['Classification', p.settings.datasetKind], ['Source', p.settings.source],
    ['Analysis date (UTC)', r.analyzedAt], ['App / solver', `${r.modelVersion ?? RELEASE} / HiGHS ${r.solverVersion ?? '—'}`],
    ['Mode', MODES[r.requested?.mode]], ['Objective', OBJECTIVES[r.requested?.objective]],
    ['Status', readStatus(r)], ['Raw termination', r.termination], ['Gap fraction', r.gap],
    ['Time limit (s)', r.requested?.timeLimit], ['Requested gap fraction', r.requested?.gap],
    ['Allow demand shortfall', r.requested?.allowShortage], ['Input scenario', r.requested?.scenario],
    ['Currency', p.settings.currency], ['Price year', p.settings.costYear], ['Impact boundary', p.settings.impactBoundary],
    ['Model assumptions', 'Linear fixed-yield conversions, ordered periods, synchronous dispatch and explicit capacity constraints. See mathematical model.'],
    ['Functional product', p.settings.functionalProduct], ['Product units', p.products.map((x) => x.id + ' = ' + x.unit).join(', ')]];
  const comparisons = [['Scenario or ε', 'Status', 'Cost', 'GHG'], ...(r.runs ?? []).map((q) => [q.name ?? q.epsilon, readStatus(q), q.cost, q.emissions])];
  if (type === 'xlsx') return saveExport(fileName() + '-results.xlsx', (io) => io.createXlsx([['Run', meta], ['Summary', summary], ['Operations', rows], ['Comparison', comparisons]]));
  return saveExport(fileName() + '-report.html', (io) => {
    const table = (items) => '<table>' + items.map((row, i) => '<tr>' + row.map((v) => {
      const tag = i === 0 ? 'th' : 'td';
      return `<${tag}>${io.escapeXml(v ?? '—')}</${tag}>`;
    }).join('') + '</tr>').join('') + '</table>';
    return `<!doctype html><html lang="en"><meta charset="utf-8"><title>RESCO analysis report</title><style>body{font:15px system-ui;color:#182e29;margin:24px}table{border-collapse:collapse;width:100%;margin:16px 0}th,td{border:1px solid #c9d8d1;padding:6px 9px;text-align:left;overflow-wrap:anywhere}th{background:#e8f2e9}@media print{body{margin:0}tr{break-inside:avoid}}</style><h1>${io.escapeXml(p.settings.name)}</h1><h2>Analysis record</h2>${table(meta)}<h2>Scenario summary</h2>${table(summary)}${comparisons.length > 1 ? '<h2>Analysis passes</h2>' + table(comparisons) : ''}<h2>Operations</h2>${table(rows)}</html>`;
  }, 'text/html;charset=utf-8');
}
function exportButtons(result) {
  if (!result?.analyzedAt) return [];
  return [
    button('JSON', () => resultExport('json'), { glyph: 'download' }),
    button('Excel', () => resultExport('xlsx'), { glyph: 'download' }),
    button('CSV', () => resultExport('csv'), { glyph: 'download' }),
    button('Print report', () => resultExport('html'), { glyph: 'report' }),
    result.modelOptions && button('Model LP', () => launch('lp'), { glyph: 'download', disabled: Boolean(state.job) }),
  ];
}

function resultsPage() {
  const r = state.result;
  const sc = selectedScenario();
  const p = state.project;
  const caseSelector = r?.solution?.scenarios.length > 1 ? selectField('Result scenario',
    r.solution.scenarios.map((x) => [caseId(x), x.name]), caseId(sc), (v) => {
      state.resultScenario = v; state.map.scenario = v; renderMain(); document.getElementById('result-case')?.focus();
    }, 'result-case') : null;
  return [
    pageHead('Results', r?.requested ? `${MODES[r.requested.mode] ?? ''} for ${p.settings.name}` : 'View the audited solution after an optimization run.', exportButtons(r)),
    e('div', { class: 'stack' },
      alertBlock(r?.issues, 'error'), alertBlock(r?.audit?.failures, 'error'), alertBlock(r?.warnings),
      !r ? panel('No results yet', 'Run a project to view decisions, flows and modeled costs.', button('Open Optimization Studio', () => go('optimize'))) : null,
      r && !sc ? panel('Run outcome', null, null, body(outcomeMeta(r))) : null,
      r?.solution && e('div', { class: 'stats' },
        stat(r.requested.mode === 'robust' ? 'Worst-case modeled cost' : r.requested.mode === 'stochastic' ? 'Expected modeled cost' : 'Total modeled cost',
          currency(r.metrics.cost), 'finance', r.requested?.mode === 'stochastic' || r.requested?.mode === 'robust' ? 'Across modeled scenarios' : sc.name),
        stat('Capital spending', currency(sc.capex), 'network', 'Across planning periods'),
        stat('Modeled GHG', `${fmt(sc.emissions)} kg`, 'layers', `${sc.name} · CO₂e`),
        stat('Weighted service', pct(sc.service), 'check', sc.name)),
      sc && e('div', { class: 'pair' },
        panel('Cost breakdown', `${sc.name} · ${p.settings.currency}`, caseSelector, body(bars(COST_PARTS.map((k, i) => [COST_LABELS[i], sc.costs[k]]).filter(([, v]) => v > 0), 'Modeled cost by component'),
          listPairs([['Operating cost', currency(sc.opex)], ['Revenue', currency(sc.revenue)], ['Profit before shortfall penalty', currency(sc.profit)]]))),
        panel('Run outcome', null, null, body(outcomeMeta(r)))),
      sc && panel('Environmental inventory', p.settings.impactBoundary || 'Add an accounting boundary to document coverage.', null,
        body(listPairs([['Energy use', `${fmt(sc.energy)} kWh`], ['Renewable share', pct(sc.renewableShare)], ['Water', `${fmt(sc.water)} m³`],
          ['GHG intensity', sc.emissionIntensity == null ? '—' : `${fmt(sc.emissionIntensity, 5)} kg CO₂e per ${p.products.find((x) => x.id === p.settings.functionalProduct)?.unit} served`]]))),
      sc && panel('Material by product', `${sc.name} · quantities retain their own product units`, null,
        tableView(['Product', 'Unit', 'Supplied', 'Produced', 'Demand', 'Served', 'Disposed', 'Final stock', 'Transit loss'],
          sc.products.map((row) => [p.products.find((m) => m.id === row.product)?.name ?? row.product,
            p.products.find((m) => m.id === row.product)?.unit, ...['supplied', 'produced', 'requested', 'served', 'disposed', 'closingStock', 'routeLoss'].map((k) => fmt(row[k]))]))),
      sc && panel('Facilities and capacity', `${sc.name} · shared design shown by period`, null,
        tableView(['Facility', 'Period', 'Open', 'Commissioned'], r.solution.facilities.slice(0, 120).map((f) => [f.node, f.period, f.open ? 'Yes' : 'No', f.commissioned ? 'Yes' : 'No'])),
        tableView(['Technology', 'Period', 'Activity', 'Capacity', 'Activity unit', 'Utilization', 'Added units'],
          sc.technologies.slice(0, 120).map((k, i) => [k.id, k.period, fmt(k.activity), fmt(k.capacity), k.activityUnit, pct(k.utilization), r.solution.installations[i]?.expansionAdded]))),
      sc && panel('Network and optimized flows', 'Select route details or download all operation records.', button('Open designer', () => go('network')),
        smallNetwork(true),
        tableView(['Route', 'Period', 'Product', 'Dispatched', 'Arrived', 'GHG kg CO₂e', 'Energy kWh'],
          sc.operations.filter((op) => op.kind === 'flow' && op.quantity > 1e-8).slice(0, 120).map((op) =>
            [op.record, op.period, op.product, fmt(op.quantity), fmt(op.arrived), fmt(op.emissions), fmt(op.energy)]))),
    ),
  ];
}

function comparePage() {
  const r = state.result;
  const p = state.project;
  const runMode = (mode) => { state.settings.mode = mode; state.settings.objective = 'cost'; launch(); };
  const indexes = r?.solution;
  return [
    pageHead('Scenarios & Pareto', 'Compare independent designs, shared investment and sampled cost–GHG trade-offs.', [
      button('Edit scenarios', () => setTable('scenarios'), { glyph: 'edit' }),
      button('Compare scenarios', () => runMode('scenarios'), { disabled: Boolean(state.job) }),
      button('Sample Pareto frontier', () => runMode('pareto'), { kind: 'primary', glyph: 'play', disabled: Boolean(state.job) }),
    ]),
    e('div', { class: 'stack' },
      alertBlock(r?.issues, 'error'), r && e('p', { class: 'quiet' }, readStatus(r)),
      Boolean(r?.payoff?.length) && panel('Cost–GHG payoff table', 'Anchors refined with a second objective and a numerical tolerance.', null,
        tableView(['Anchor', `Modeled cost (${p.settings.currency})`, 'GHG (kg CO₂e)'],
          [...r.payoff, { name: 'Ideal estimates', ...r.ideal }, { name: 'Nadir estimates', ...r.nadir }]
            .map((a) => [a.name, fmt(a.cost), fmt(a.emissions)]))),
      r?.points && panel('Sampled nondominated solutions', 'Each point is audited. Grid sampling can leave gaps between integer designs.', null,
        body(scatter(r.points, p.settings.currency)), tableView(['ε (kg CO₂e)', 'Cost', 'GHG'], r.points.map((a) => [fmt(a.epsilon), currency(a.cost), fmt(a.emissions)]))),
      r?.runs && panel('Analysis attempts', null, exportButtons(r), tableView(['Case / ε', 'Status', 'Cost', 'GHG (kg CO₂e)'],
        r.runs.map((a, i) => [a.name ?? (a.epsilon != null ? fmt(a.epsilon) : `Payoff pass ${i + 1}`), readStatus(a), currency(a.cost), fmt(a.emissions)]))),
      indexes?.scenarios.length > 1 && panel('Shared investment outcomes', `Worst case ${currency(indexes.worstCase)}`, null,
        tableView(['Scenario', 'Probability', 'Cost', 'GHG (kg CO₂e)', 'Service'],
          indexes.scenarios.map((x) => [x.name, pct(x.probability), currency(x.cost), fmt(x.emissions), pct(x.service)])),
        body(listPairs([['Expected cost', currency(indexes.expected)], ['Perfect information cost', currency(r.perfectInformationCost)],
          ['EVPI', currency(r.evpi)], ['Mean-input design cost across scenarios', currency(r.fixedDesignRun?.cost)],
          ['VSS', currency(r.vss)], ...(r.fixedDesignRun && r.fixedDesignRun.status !== 'optimal'
            ? [['Mean-input design evaluation', readStatus(r.fixedDesignRun)]] : [])]))),
      panel('Scenario definitions', null, button('Overrides', () => setTable('overrides'), { glyph: 'edit' }),
        tableView(['Scenario', 'Probability', 'Overrides'], p.scenarios.map((a) =>
          [a.name, pct(a.probability), p.overrides.filter((o) => o.scenario === a.id).length]))),
    ),
  ];
}

async function financeRun() {
  try {
    const { evaluateEconomics } = await import('./economics.mjs');
    state.finance = { value: evaluateEconomics(state.project) };
  } catch (error) { state.finance = { error: error.message }; }
  renderMain();
}
function economicPage() {
  const r = state.finance?.value;
  return [
    pageHead('Economic Analysis', 'Evaluate yearly cash flows on the declared real or nominal price basis.', [
      button('Edit cash flows', () => setTable('cashFlows'), { glyph: 'edit' }),
      button('Assumptions', editSettings), button('Calculate', financeRun, { glyph: 'finance', kind: 'primary' }),
    ]),
    e('div', { class: 'stack' }, alertBlock(state.finance?.error ? [state.finance.error] : [], 'error'),
      panel('Financial assumptions', null, null, body(listPairs([
        ['Price basis', state.project.settings.valuationBasis], ['Price base year', state.project.settings.costYear],
        ['Discount rate', pct(state.project.settings.discountRate)], ['Inflation metadata', pct(state.project.settings.inflation)],
        ['Output metric', state.project.settings.financeMetric], ['Years of inputs', String(state.project.cashFlows.length)],
      ]))),
      r && e('div', { class: 'stats' },
        stat('Net present value', currency(r.npv), 'finance'), stat('Internal rate of return', pct(r.irr), 'results'),
        stat('Simple payback', fmt(r.payback), 'layers', 'Years'),
        stat(r.metric === 'None' ? 'Break-even price' : r.metric, currency(r.breakeven), 'box', r.unit ? `Per ${r.unit}` : null)),
      r && panel('Cash flows and sensitivity', `Discounted payback ${fmt(r.discountedPayback)} years`, null,
        body(listPairs([['Total CAPEX', currency(r.capex)], ['Total OPEX', currency(r.opex)], ['Total revenue', currency(r.revenue)]])),
        tableView(['Year', 'Output', 'Revenue', 'CAPEX', 'OPEX', 'Tax', 'Credits', 'Net flow', 'Discounted flow', 'Cumulative discounted'],
          r.rows.map((row) => [row.year, ...['output', 'revenue', 'capex', 'opex', 'tax', 'salvage', 'net', 'discounted', 'cumulative'].map((k) => fmt(row[k]))])),
        tableView(['Discount rate', 'Net present value'], r.sensitivity.map((a) => [pct(a.rate), currency(a.npv)])))),
  ];
}

function docsPage() {
  const docs = [
    ['User manual', 'RESCO_User_Manual.md'], ['Mathematical model', 'RESCO_Mathematical_Model.md'],
    ['Scientific validation', 'RESCO_Validation_Report.md'], ['Release limitations', 'LIMITATIONS.md'],
  ];
  const downloadLink = ([label, file]) => e('a', { class: 'button secondary', href: './documentation/' + file, download: file }, icon('download'), label);
  return [pageHead('Documentation', `RESCO Studio ${RELEASE} · Network model, data and reproducibility.`),
    panel('Workflow', null, null, body(e('div', { class: 'docs' },
      e('ol', {}, e('li', {}, 'Open an example or create a new project from Projects.'),
        e('li', {}, 'Define products, periods, facilities, routes, conversion recipes and demand. Validate the inputs.'),
        e('li', {}, 'Select a mode and run. Check the solution status and the audit before using results.'),
        e('li', {}, 'Save locally or export data and results. Use the Excel template for structured bulk entry.')),
      e('div', { class: 'actions' }, docs.map(downloadLink), link('Excel template', './templates/RESCO_Excel_Input_Template.xlsx'))))),
  ];
}

const renderers = { overview, network: networkPage, data: dataPage, optimize: optimizePage, results: resultsPage,
  pareto: comparePage, economics: economicPage, docs: docsPage };
function renderMain() {
  const progress = state.job ? e('div', { class: 'solver-inline', attr: { role: 'status', 'aria-live': 'polite' } },
    e('progress', { attr: { 'aria-label': 'Worker in progress' } }), e('span', { id: 'progress-message' }, state.progress), button('Cancel', cancel, { kind: 'compact' })) : null;
  main.replaceChildren(...[progress, ...renderers[state.page]()].filter(Boolean));
}
function render() { renderTop(); renderMain(); }

window.addEventListener('beforeunload', (event) => {
  if (state.dirty) { event.preventDefault(); event.returnValue = ''; }
});
render();
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    state.localCache = true;
    renderTop();
  }).catch(() => {});
}
