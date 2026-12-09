import { prepareFiles } from './offline-prepare.mjs';
import { responseWindow } from './job-window.mjs';
import { reportSummary, buildReport, reportHtml } from './study-report.mjs';
import { blankProject, cleanRecord, MAX_FILE_BYTES, normalizeProject, RELEASE, SCHEMA, routeDistance, SETTINGS, TABLES, validateProject } from './project.mjs';
import { EXAMPLES } from './examples.mjs';
import { COST_MODES, COST_PARTS, MODES, OBJECTIVES, SENSITIVITY_FIELDS, STATUS_LABELS } from './configuration.mjs';
import { deleteProject, listProjects, saveProject } from './storage.mjs';
import { networkView } from './network-view.mjs';
import { bars, button, element as e, fmt, icon, panel, pct, scatter, selectField, svgEl, tableView } from './ui.mjs';
import { language, locale, message, preferredLanguage, setLanguage, t } from './i18n.mjs';

const PAGES = [
  ['overview', 'Overview', 'overview'], ['network', 'Network Designer', 'network'], ['data', 'Data Manager', 'database'],
  ['optimize', 'Optimization Studio', 'optimize'], ['results', 'Results', 'results'], ['pareto', 'Scenarios & Pareto', 'compare'],
  ['economics', 'Economic Analysis', 'finance'], ['risk','Risk Lab','results'], ['research', 'Research Workbench', 'layers'], ['report', 'Research Report', 'report'], ['docs', 'Documentation', 'book'],
];
const COST_LABELS = ['Construction', 'Technology installation', 'Capacity expansion', 'Fixed operation', 'Procurement', 'Processing', 'Transportation', 'Inventory', 'Disposal', 'Carbon charges', 'Shortfall penalty'];
const defaultSettings = () => ({ mode: 'deterministic', objective: 'cost', scenario: '', allowShortage: false,
  timeLimit: 20, gap: 0, costWeight: .5, points: 7, epsilonMin: null, epsilonMax: null, valueMetrics: false,
  gamma: 1, box: false, riskWeight: 0, confidence: .95, firstAxis: 'cost',
  sensitivityTable: 'demands', sensitivityRecord: '', sensitivityMin: .8, sensitivityMax: 1.2, includePrimal: false });
const defaultMap = () => ({ product: '', nodeKind: '', period: '', scenario: '' });
const state = { project: EXAMPLES[0].create(), page: 'overview', table: 'nodes', id: null, revision: null, dirty: false,
  result: null, finance: null, job: null, saving: false, progress: null, settings: defaultSettings(), map: defaultMap(),
  resultScenario: null, pageNum: 0, engineLoaded: false, localCache: false, downloadProgress: null,
  undo: [], redo: [], filter: '', sort: '', paretoPoint: 0 };
const main = document.getElementById('main');
const dialog = document.getElementById('dialog');
const fileInput = document.getElementById('file-input');
const notice = document.getElementById('notification');
let importTarget = null;
let noticeTimer;
let research, researchModule;
let pendingResearch;
let riskModule, pendingRisk;
const resetRisk=()=>riskModule?.resetRisk();
const engineDiag = { release: RELEASE, schema: SCHEMA, solver: '1.16.0', events: [] };
let stallMs=65000;
let idleWorker=null;
let offlineSetupStarted=false;
let offlineStatus={kind:'idle',done:0,total:0,detail:''};
let navOpen=false;
let guideOpen=true;
let toolsOpen=false;
let exampleQuery='';
const tr=(en,fa)=>language()==='fa'?fa:en;
const recordDiag=(code,extra={})=>{engineDiag.events.push({at:new Date().toISOString(),code,...extra});if(engineDiag.events.length>100)engineDiag.events.shift();};
function downloadDiagnostic(){saveExport('resco-diagnostics.json',()=>JSON.stringify({...engineDiag,online:navigator.onLine,secureContext:window.isSecureContext,serviceWorkerControlled:!!navigator.serviceWorker?.controller,offlineStatus},null,2),'application/json');}
function engineImport(){const input=document.createElement('input');input.type='file';input.accept='.wasm';input.onchange=async()=>{const file=input.files?.[0];if(!file)return;if(!file.name.toLowerCase().endsWith('.wasm')||file.size!==3985864){recordDiag('INVALID_WASM_SIZE');showNotice(tr('Select the approved 3,985,864-byte .wasm file.','فایل WASM تأییدشده با حجم ۳٬۹۸۵٬۸۶۴ بایت را انتخاب کنید.'));return;}try{launch('import-engine',await file.arrayBuffer());}catch{showNotice('Unable to read engine file.');}};input.click();}
function engineTools(){return e('div',{class:'engine-tools'},e('strong',{},tr('Solver engine / diagnostics','موتور حل / عیب‌یابی')),
 e('p',{class:'quiet'},tr('Prepare or resume the verified engine. Cancel pauses the download; completed saved chunks are reused.','موتور را آماده یا دانلود را ادامه دهید. توقف، قطعات ذخیره‌شده را حفظ می‌کند.')),
 e('div',{class:'actions'},button(tr('Prepare / resume engine','آماده‌سازی / ادامه دانلود'),()=>launch('prepare'),{disabled:!!state.job})),e('details',{class:'engine-advanced',open:toolsOpen,onToggle:event=>{toolsOpen=event.target.open;}},e('summary',{},tr('Import, storage & diagnostics','ورود دستی، ذخیره‌سازی و عیب‌یابی')),e('div',{class:'actions'},button(tr('Import Solver Engine (.wasm)','ورود دستی موتور حل (.wasm)'),engineImport,{disabled:!!state.job}),button(tr('Diagnostics JSON','گزارش عیب‌یابی JSON'),downloadDiagnostic),button(tr('Save app for offline use','ذخیره برنامه برای استفاده آفلاین'),()=>setupOffline(),{disabled:!!state.job||offlineSetupStarted}),button(tr('Request persistent storage','درخواست ذخیره‌سازی پایدار'),async()=>{try{const ok=await navigator.storage?.persist?.();showNotice(ok?tr('Persistent storage granted by browser','ذخیره پایدار توسط مرورگر پذیرفته شد'):tr('Persistence not granted; keep backups','ذخیره پایدار تأیید نشد؛ نسخه پشتیبان نگه دارید'));}catch{showNotice('Persistent storage unavailable.');}})),
 e('div',{id:'offline-status',attr:{role:'status','aria-live':'polite'}},offlineStatusText()),e('progress',{id:'offline-progress',max:offlineStatus.total||1,value:offlineStatus.done,hidden:!offlineStatus.total}),
 e('label',{},tr('Stall timeout per chunk: ','حد توقف هر قطعه: '),e('select',{disabled:!!state.job,onChange:event=>{stallMs=Number(event.target.value);}},...[65,120,180].map(n=>e('option',{value:n*1000,selected:stallMs===n*1000},n+' s')))),
 e('p',{class:'quiet'},tr('Manual import is local only. Extract highs.wasm from the approved solver ZIP. Browser storage may be cleared.','ورود فایل کاملاً محلی است. highs.wasm را از ZIP موتور حل استخراج کنید. مرورگر ممکن است داده‌ها را پاک کند.'))));}

const pageKey = () => PAGES.some(([p]) => p === location.hash.slice(1)) ? location.hash.slice(1) : 'overview';

function showNotice(text) {
  notice.textContent = message(text);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 6500);
}
function pageHead(title, description, tools) {
  return e('header', { class: 'page-head' }, e('div', {}, e('h1', {}, t(title)), description && e('p', {}, t(description))),
    tools && e('div', { class: 'actions' }, tools));
}
function body(...children) { return e('div', { class: 'panel-body' }, ...children); }
function badge(text, kind) { return e('span', { class: `badge ${kind ?? ''}` }, t(text)); }
function stat(name, value, glyph, caption) {
  return e('div', { class: 'stat' }, e('div', {}, e('p', { class: 'stat-label' }, t(name)),
    e('strong', {}, t(value)), caption && e('small', {}, t(caption))), e('span', { class: 'stat-icon' }, icon(glyph)));
}
function alertBlock(messages, kind = '') {
  if (!messages?.length) return null;
  return e('div', { class: `alert ${kind}` }, messages.length === 1 ? message(messages[0])
    : e('ul', {}, messages.slice(0, 20).map((m) => e('li', {}, message(m))), messages.length > 20 ? e('li', {}, `+${fmt(messages.length - 20)}`) : null));
}
function readStatus(data) {
  if (data?.status === 'feasible' && data.termination === 'time_limit') return t('Time limit with incumbent');
  return t(STATUS_LABELS[data?.status] ?? 'No run yet');
}
function link(label, href, kind = 'secondary') { return e('a', { class: `button ${kind}`, href }, t(label)); }
function listPairs(items) { return e('dl', { class: 'summary-list' }, items.map(([label, value]) => [e('dt', {}, t(label)), e('dd', {}, t(value) ?? '—')])); }
const currency = (value) => Number.isFinite(value) ? `${state.project.settings.currency} ${fmt(value)}` : '—';
const caseId = (r) => r.id ?? '';
const projectName = () => state.project.settings.name;
const fileName = () => projectName().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'resco-project';

function go(page, focus = true) {
  state.page = page;
  navOpen=false;
  if (location.hash !== '#' + page) history.replaceState(history.state, '', '#' + page);
  render();
  if (focus) main.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function setTable(table) {
  state.table = table;
  state.pageNum = 0;
  state.filter = '';
  state.sort = '';
  go('data');
}
function allowReplace() {
  if (state.job || state.saving) { showNotice('Wait for the current operation to finish.'); return false; }
  return !state.dirty || window.confirm(t('Discard unsaved changes to this project?'));
}
function switchProject(project, record = null, target = 'overview') {
  resetRisk();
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
  state.undo = [];
  state.redo = [];
  dialog.close();
  go(target);
}
function dirtyProject(next, record = true) {
  if (record) {
    state.undo = [...state.undo.slice(-7), state.project];
    state.redo = [];
  }
  resetRisk();
  state.project = next;
  if(state.map.gis){state.map.gis.draft=null;state.map.gis.manual=null;state.map.gis.place=false;}
  state.dirty = true;
  state.result = null;
  state.finance = null;
  if (!next.scenarios.some((s) => s.id === state.settings.scenario)) state.settings.scenario = '';
  if (!next.periods.some((t) => t.id === state.map.period)) state.map.period = '';
  if (!next.products.some((p) => p.id === state.map.product)) state.map.product = '';
  render();
}
function stepEdit(backward) {
  if (state.job || state.saving) return;
  const from = backward ? state.undo : state.redo;
  const to = backward ? state.redo : state.undo;
  if (!from.length) return;
  to.push(state.project);
  dirtyProject(from.pop(), false);
}
function loadExample(ex) {
  if (allowReplace()) switchProject(ex.create());
}
async function loadAdvancedExample(id, mode) {
  try {
    const { ADVANCED_EXAMPLES } = await import('./advanced-examples.mjs');
    if (!allowReplace()) return;
    switchProject(ADVANCED_EXAMPLES.find((example) => example.id === id).create(), null, 'optimize');
    modeSetting(mode);
  } catch (error) { showNotice(error.message); }
}
function showDialog(title, content, actions = null) {
  dialog.replaceChildren(e('header', { class: 'dialog-head' }, e('h2', { id: 'dialog-title' }, t(title)),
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
    if (copy) { state.result = null; state.finance = null; resetRisk(); }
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
    if (!dialog.open || dialog.querySelector('h2')?.textContent !== t('Projects on this device')) return;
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
      return e('label', { class: 'check-field' }, control, t(f.label));
    }
    if (f.choices || f.table) {
      const candidates = f.choices?.map((key) => [key, key]) ?? state.project[f.table].map((row) => [row.id, row.name ? `${row.name} (${row.id})` : row.id]);
      control = e('select', { id, name: f.key, disabled: frozen, required: f.default === undefined },
        e('option', { value: '' }, t(f.default === null ? 'None' : 'Choose a value')),
        candidates.map(([key, caption]) => e('option', { value: key }, t(caption))));
      control.value = value;
    } else if (f.maxLength > 120) {
      control = e('textarea', { id, name: f.key, value, maxLength: f.maxLength });
    } else {
      control = e('input', { id, name: f.key, value, type: f.type === 'number' ? 'number' : 'text', readOnly: frozen,
        required: f.default === undefined, ...f.type === 'number' ? { min: f.min, max: f.max, step: f.integer ? 1 : 'any' } : { maxLength: f.maxLength ?? 100 } });
    }
    return e('label', { class: `field${f.maxLength > 120 ? ' wide' : ''}`, htmlFor: id },
      e('span', {}, t(f.label) + (f.default === undefined ? ' *' : '')), control, f.unit && e('small', {}, t(f.unit)));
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
  showDialog(row ? `${t('Edit')} ${t(tab.label)} · ${id}` : `${t('Add record')} · ${t(tab.label)}`, [desc, form],
    row && [key === 'scenarios' && button('Duplicate scenario', () => duplicateScenario(row.id), { glyph: 'plus' }), button('Delete record', () => {
      if (!window.confirm(`Delete record “${id}”? Connected records may need updating.`)) return;
      dialog.close();
      const next = { ...state.project, [key]: rows.filter((r) => r !== row) };
      if (key === 'scenarios') {
        next.overrides = next.overrides.filter((r) => r.scenario !== id);
        next.histories = next.histories.filter((r) => r.scenario !== id);
      }
      dirtyProject(next);
    }, { kind: 'danger' })]);
}

function duplicateScenario(id) {
  const p = state.project;
  const original = p.scenarios.find((r) => r.id === id);
  const nextId = (rows, prefix) => {
    const ids = new Set(rows.map((r) => r.id));
    let i = 1;
    while (ids.has(prefix + i)) i += 1;
    return prefix + i;
  };
  const scenario = nextId(p.scenarios, id.slice(0, 22) + '_copy');
  const next = { ...p, scenarios: [...p.scenarios, { ...original, id: scenario, name: original.name.slice(0, 80) + ' (copy)', probability: null }] };
  for (const key of ['overrides', 'histories']) {
    next[key] = [...p[key]];
    for (const row of p[key].filter((r) => r.scenario === id)) next[key].push({ ...row, scenario, id: nextId(next[key], 'Copy') });
  }
  try { dirtyProject(normalizeProject(next)); dialog.close(); showNotice('Scenario duplicated. Set the new probability before a stochastic run.'); }
  catch (error) { showNotice(error.message); }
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
  fileInput.accept = key === 'geo' ? '.geojson,.json' : key ? '.csv' : '.json,.xlsx';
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
    if (target === 'geo' || target === 'distance') {
      const gis = await import('./geography.mjs');
      const content = await file.text();
      checkDestination();
      const project = target === 'geo' ? gis.applyGeoJSON(initialProject, JSON.parse(content))
        : gis.applyMeasuredDistances(initialProject, io.parseCsv(content));
      dirtyProject(project);
      showNotice('Geographic inputs updated.');
      return;
    }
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
  if (COST_MODES.includes(value) || (value !== 'deterministic' && state.settings.objective === 'weighted')) state.settings.objective = 'cost';
  renderMain();
}
function objectiveSetting(value) {
  state.settings.objective = value;
  if (value === 'service') state.settings.allowShortage = true;
  if (value !== 'cost') state.settings.riskWeight = 0;
  renderMain();
}
function setProgress(text, bytes, total) {
  state.progress = t(text);
  state.downloadProgress = Number.isFinite(bytes) && Number.isFinite(total) ? bytes / total : null;
  const inline = document.getElementById('progress-message');
  if (inline) inline.textContent = state.progress ?? '';
  const meter = document.getElementById('work-progress');
  if (meter && state.downloadProgress === null) meter.removeAttribute('value');
  else if (meter) meter.value = state.downloadProgress;
  const percent=document.getElementById('progress-percent');
  if(percent)percent.textContent=state.downloadProgress===null?tr('Working…','در حال پردازش…'):pct(state.downloadProgress);
  const short = document.getElementById('engine-now');
  if (short) short.textContent = state.progress ?? '';
}
function endJob(job,keep=false) {
  if (state.job !== job) return false;
  clearTimeout(job.guard);
  if(keep && job.workerReady){idleWorker=job.worker;}else{job.worker.terminate();state.engineLoaded=false;}
  state.job = null;
  state.progress = null;
  state.downloadProgress = null;
  return true;
}
function cancel() {
  const job = state.job;
  if (!job || !endJob(job)) return;
  if (job.type === 'solve') state.result = { status: 'cancelled', requested: { ...state.settings } };
  if (job.type === 'energy' || job.type === 'risk') job.receive?.({ status: 'cancelled' });
  render();
  recordDiag('USER_CANCELLED');
  showNotice(tr('Stopped. Saved verified chunks can be resumed.','متوقف شد. دانلود قطعات ذخیره‌شده قابل ادامه است.'));
}
function launch(type = 'solve', study = null, receive = null) {
  if (state.job || state.saving) return;
  let worker=idleWorker;const reused=!!worker;idleWorker=null;
  try { if(!worker)worker = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }); }
  catch (error) { recordDiag('WORKER_CONSTRUCTOR_FAILURE'); showNotice(`Worker could not start. ${error.message}`); return; }
  delete engineDiag.storageWarning;
  const energy = type.startsWith('energy');
  const options = type === 'solve' || energy ? { ...state.settings } : state.result?.modelOptions;
  const job = { worker, type, receive, workerReady:reused, phase:'startup' };
  recordDiag('JOB_STARTED',{operation:type,reused});
  state.job = job;
  if (type === 'solve') state.result = null;
  setProgress(type.endsWith('lp') ? 'Building LP export' : 'Validating project data');
  const errorDone = (message,code='WORKER_FAILURE') => {
    if(state.job!==job)return;
    recordDiag(code,{operation:type,phase:job.phase});
    if (!endJob(job)) return;
    if (type === 'solve') {
      state.result = { status: 'solver_failure', issues: [message], requested: options };
      go('results');
    } else {
      if (type === 'energy' || type === 'risk') receive?.({ status: 'solver_failure', issues: [message] });
      render();
      showNotice(message);
    }
  };
  const keepOpen = () => {
    clearTimeout(job.guard);
    const ms=job.phase==='wrapper'?930000:['compile','initialize'].includes(job.phase)?210000:job.phase==='startup'?Math.max(180000,stallMs+45000):responseWindow(stallMs,type,options,study);
    job.guard=setTimeout(()=>errorDone(`Worker did not respond during ${job.phase}. Export Diagnostics JSON and retry or use the local package.`,'WORKER_RESPONSE_TIMEOUT'),ms);
  };
  const send=()=>{
    const payload={type,release:RELEASE,schema:SCHEMA,stallMs,settings:options,...(type==='import-engine'?{bytes:study}:energy?{study}:type==='risk'?{study,project:state.project}:{project:state.project})};
    try{worker.postMessage(payload,type==='import-engine'?[study]:[]);recordDiag('JOB_SENT',{operation:type});}catch(e){errorDone('Worker request could not be sent.','WORKER_SEND_FAILURE');}
  };
  keepOpen();
  job.onError=()=>errorDone('Worker or its module imports failed to load. Check release files, MIME types and connection.','WORKER_OR_IMPORT_FAILURE');
  job.onMessageError=()=>errorDone('The worker response could not be read.','WORKER_MESSAGE_FAILURE');
  job.onMessage=({data})=>{
    if (state.job !== job) return;
    if (data.type === 'ready') {
      if(data.release!==RELEASE||data.schema!==SCHEMA||data.solver!=='1.16.0')return errorDone('UI / Worker version mismatch. Reload release 2.0.4.','VERSION_MISMATCH');
      job.workerReady=true;job.phase='received';recordDiag('WORKER_READY');keepOpen();send();return;
    }
    if (data.type === 'progress') {
      if(data.phase && data.phase!==job.phase){job.phase=data.phase;recordDiag('JOB_PHASE',{operation:type,phase:job.phase});}
      if(data.storageWarning&&engineDiag.storageWarning!==data.storageWarning){recordDiag(data.storageWarning,{phase:job.phase});engineDiag.storageWarning=data.storageWarning;}
      if(Number.isFinite(data.completedChunks)&&data.completedChunks!==job.lastChunks){job.lastChunks=data.completedChunks;recordDiag('ENGINE_CHUNKS',{completed:data.completedChunks,total:data.totalChunks,retries:data.retryCount});}
      keepOpen();let text=data.message;
      if(Number.isFinite(data.totalBytes)){
        const kb=n=>(n/1024).toFixed(1)+' KiB';
        text+=` · ${kb(data.bytes)} / ${kb(data.totalBytes)} · remaining ${kb(data.totalBytes-data.bytes)} · ${data.completedChunks}/${data.totalChunks} chunks · retries ${data.retryCount}`;
        text+=` · ${data.speed>0?'avg '+kb(data.speed)+'/s':'speed —'} · ETA ${data.eta>=0&&data.speed>0?Math.ceil(data.eta)+' s':'—'}`;
        if(data.connection)text+=' · '+data.connection; if(!navigator.onLine)text+=' · offline';
        if(data.storageWarning){text+=' · '+data.storageWarning; if(engineDiag.storageWarning!==data.storageWarning)recordDiag(data.storageWarning);engineDiag.storageWarning=data.storageWarning;}
        if(data.errorCode)recordDiag(data.errorCode,{retryCount:data.retryCount,completedChunks:data.completedChunks});
      }
      setProgress(text,data.bytes,data.totalBytes);return;
    }
    if (data.type === 'error') { errorDone(data.message,data.code); return; }
    if (!endJob(job,true)) return;
    recordDiag('JOB_COMPLETED',{operation:type,response:data.type});
    if (data.type === 'engine-ready') { state.engineLoaded=true;recordDiag('ENGINE_READY');render();showNotice(engineDiag.storageWarning?tr('Engine ready, but storage may be unavailable.','موتور آماده است اما ذخیره‌سازی ممکن است در دسترس نباشد.'):tr('HiGHS engine initialized','موتور HiGHS آماده است')); } else if (data.type === 'lp') {
      saveExport(energy ? 'resco-energy.lp' : fileName() + '.lp', () => data.content);
      render();
    } else if (data.type === 'risk-result') {
      state.engineLoaded=true; receive?.(data.result); render();
    } else if (data.type === 'energy-result') {
      state.engineLoaded ||= Boolean(data.result.solverVersion);
      receive?.(data.result);
      render();
    } else if (data.type === 'result') {
      state.result = data.result;
      state.engineLoaded ||= Boolean(data.result.solverVersion);
      state.resultScenario = null;
      state.map.scenario = '';
      state.paretoPoint = 0;
      go(['scenarios', 'pareto', 'sensitivity'].includes(options.mode) ? 'pareto' : 'results');
    }
  };
  if(!reused){
    const current=()=>state.job?.worker===worker?state.job:null;
    worker.addEventListener('error',()=>{const j=current();if(j)j.onError();else if(idleWorker===worker){idleWorker=null;worker.terminate();state.engineLoaded=false;recordDiag('IDLE_WORKER_FAILURE');}});
    worker.addEventListener('messageerror',()=>current()?.onMessageError());
    worker.addEventListener('message',event=>current()?.onMessage(event));
  }else{job.phase='received';keepOpen();send();}
  render();
}

async function setUiLanguage(next) {
  try {
    await setLanguage(next);
    document.querySelector('.skip-link').textContent = t('Skip to workspace');
    document.querySelector('.brand small').textContent = t('Renewable supply chains');
    document.querySelector('.nav-label').textContent = t('Workspace');
    document.getElementById('nav').setAttribute('aria-label', t('Workspace'));
    main.setAttribute('aria-label', t('Project workspace'));
    render();
  } catch (error) { showNotice('Language resources could not be loaded. ' + error.message); }
}

function renderStatus() {
  const status=document.getElementById('workspace-status');
  status.replaceChildren(
    e('span',{class:'status-project'},e('strong',{},projectName()),e('span',{class:state.dirty?'status-dirty':'quiet'},state.dirty?tr('Unsaved changes','تغییرات ذخیره‌نشده'):state.id?tr('Saved locally','ذخیره‌شده روی دستگاه'):tr('Not saved yet','هنوز ذخیره نشده'))),
    e('span',{class:'status-meta'},e('span',{class:'status-connection'},navigator.onLine?tr('Network available','اتصال شبکه برقرار'):tr('Offline','آفلاین')),e('span',{},`v${RELEASE}`),e('span',{},'HiGHS 1.16.0')));
}
function renderTop() {
  const nav=document.getElementById('nav');
  nav.replaceChildren(...PAGES.map(([key, label, glyph],i) => [
    [0,3,6].includes(i)?e('p',{class:'nav-group'},i===0?tr('Build','ساخت مدل'):i===3?tr('Solve & compare','حل و مقایسه'):tr('Research & help','پژوهش و راهنما')):null,
    e('button', { class: 'nav-button', type: 'button', attr: { 'aria-current': state.page === key ? 'page' : 'false' },
      onClick: () => go(key) }, icon(glyph, 17), t(label))]).flat().filter(Boolean));
  const toggle=document.getElementById('nav-toggle');
  toggle.textContent=(navOpen?tr('Close menu','بستن منو'):tr('Workspace menu','منوی فضای کار'))+' · '+t(PAGES.find(([x])=>x===state.page)[1]);
  toggle.setAttribute('aria-expanded',String(navOpen));
  nav.classList.toggle('nav-open',navOpen);
  renderStatus();
  document.getElementById('crumb').replaceChildren(t('Workspace'), icon('chevron', 13),
    e('strong', {}, t(PAGES.find(([x]) => x === state.page)[1])));
  const disabled = Boolean(state.job || state.saving);
  document.getElementById('top-actions').replaceChildren(
    button(language() === 'fa' ? 'English' : 'فارسی', () => setUiLanguage(language() === 'fa' ? 'en' : 'fa'), { title: 'English / فارسی' }),
    ...(['research','risk'].includes(state.page) ? [] : [
      button('Projects', browseProjects, { glyph: 'folder', disabled }),
      button(state.saving ? 'Saving…' : state.dirty ? 'Save changes' : 'Save project', () => saveCurrent(), { glyph: 'save', disabled }),
    ]),
    ...(state.job ? [button('Cancel', cancel, { glyph: 'stop' })] : ['research','risk'].includes(state.page) ? [] : [
      button('Run optimization', () => launch(), { glyph: 'play', kind: 'primary' }),
    ]));
  document.getElementById('sidebar-foot').replaceChildren(e('div', { class: 'local-note' }, icon('shield', 19),
    e('div', {}, t('On-device workspace'), e('small', {}, t(state.localCache ? 'App shell saved for offline use' : 'Project data stays in this browser')), e('small',{},tr('Offline preparation includes verified engine chunks; live data services need internet.','آماده‌سازی آفلاین شامل قطعات تأییدشده موتور است؛ خدمات داده زنده به اینترنت نیاز دارند.')))));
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
    (!COST_MODES.includes(state.settings.mode) || key === 'cost') && (state.settings.mode === 'deterministic' || key !== 'weighted')),
  state.settings.objective, objectiveSetting);
  const card = panel('Optimization', MODES[state.settings.mode], null, body(controls,
    e('div', { class: 'engine-ready' }, e('i'), e('span', { id: 'engine-now' }, state.progress ?? (state.engineLoaded ? 'HiGHS engine available' : 'HiGHS · loads on first solve'))),
    e('div', { class: 'engine-actions' }, state.job ? button('Cancel run', cancel, { glyph: 'stop' }) : button('Solve network', () => launch(), { glyph: 'play', kind: 'light' }),
      button('Solver settings', () => go('optimize'), { glyph: 'optimize' })),engineTools()));
  card.classList.add('engine-card');
  return card;
}

function validateCurrent() {
  try {
    const report=validateProject(normalizeProject(state.project));
    showDialog(tr('Input validation','اعتبارسنجی ورودی'),[
      e('p',{class:'validation-summary'},tr('Errors','خطاها')+': '+fmt(report.issues.length,0)+' · '+tr('Warnings','هشدارها')+': '+fmt(report.warnings.length,0)),
      report.issues.length?alertBlock(report.issues,'error'):e('p',{},tr('Input structure and cross-references passed. This does not guarantee a feasible solution.','ساختار و ارجاعات ورودی معتبرند؛ این نتیجه امکان‌پذیری مدل را تضمین نمی‌کند.')),
      alertBlock(report.warnings)]);
  } catch(error){showDialog(tr('Input validation','اعتبارسنجی ورودی'),alertBlock([error.message],'error'));}
}
function quickStart(){
  const busy=Boolean(state.job||state.saving);
  const steps=[
    [tr('Choose a project','انتخاب پروژه'),tr('Open a sample or import your own data.','نمونه را باز کنید یا داده‌های خود را وارد کنید.'),tr('Projects','پروژه‌ها'),browseProjects],
    [tr('Check the inputs','کنترل ورودی‌ها'),tr('Review structure and cross-references before solving.','ساختار و ارجاعات را پیش از حل بررسی کنید.'),tr('Validate inputs','اعتبارسنجی'),validateCurrent],
    [tr('Configure & solve','تنظیم و حل'),tr('Select an objective, mode and solver settings.','هدف، روش و تنظیمات حل را انتخاب کنید.'),tr('Open optimizer','تنظیمات حل'),()=>go('optimize')],
    [tr('Review & export','بررسی و خروجی'),tr('Inspect solver status and the audit; export a backup.','وضعیت حل و کنترل جواب را ببینید و پشتیبان بگیرید.'),tr('View results','مشاهده نتایج'),()=>go('results')],
  ];
  return e('details',{class:'quick-start panel',open:guideOpen,onToggle:event=>{guideOpen=event.target.open;}},
    e('summary',{},tr('Quick start · four steps','شروع سریع · چهار مرحله')),
    e('div',{class:'quick-grid'},steps.map(([title,desc,label,action],i)=>e('div',{class:'quick-step'},e('span',{class:'step-number'},fmt(i+1,0)),e('h3',{},title),e('p',{},desc),button(label,action,{disabled:busy&&i===0||i===3&&!state.result})))),
    e('div',{class:'quick-benchmark'},e('div',{},e('strong',{},tr('First run: facility location benchmark','اولین آزمایش: نمونه مکان‌یابی')),e('p',{},tr('Expected objective 260 CU, optimal status and zero MIP gap. Loading a sample replaces the current workspace after confirmation if edited.','تابع هدف مورد انتظار ۲۶۰، وضعیت بهینه و شکاف صفر است. در صورت وجود تغییرات ذخیره‌نشده برای جایگزینی پروژه تأیید گرفته می‌شود.'))),button(tr('Load benchmark','باز کردن نمونه مکان‌یابی'),()=>loadExample(EXAMPLES.find(x=>x.id==='benchmark')),{disabled:busy})));
}
function exampleLibrary(examples){
  const list=e('div',{class:'examples-list'});
  const count=e('p',{class:'quiet',attr:{role:'status'}});
  const update=()=>{const q=exampleQuery.trim().toLocaleLowerCase(locale());const filtered=examples.filter(([name,description])=>[name,description,t(name),t(description)].join(' ').toLocaleLowerCase(locale()).includes(q));
    list.replaceChildren(...filtered.map(([name,description,onClick])=>e('button',{type:'button',class:'example-card',disabled:Boolean(state.job||state.saving),onClick},e('strong',{},t(name)),e('small',{},t(description)))));
    count.textContent=filtered.length?fmt(filtered.length,0)+' / '+fmt(examples.length,0):tr('No matching examples','نمونه‌ای مطابق جست‌وجو نیست');};
  const input=e('input',{id:'example-search',type:'search',value:exampleQuery,onInput:event=>{exampleQuery=event.target.value;update();}});
  update();return panel('Example projects','Illustrative data for reproducing model behavior.',null,body(e('label',{class:'field'},e('span',{},tr('Search examples','جست‌وجوی نمونه‌ها')),input),count,list));
}
function overview() {
  const { project: p, result } = state;
  const examples = [
    ...EXAMPLES.map((example) => [example.name, example.type, () => loadExample(example)]),
    ['Multistage facility policy', 'Three periods · four leaves', () => loadAdvancedExample('multistage', 'multistage')],
    ['Budgeted transport cost', 'Nominal and worst-case comparison', () => loadAdvancedExample('budgeted', 'budgeted')],
  ];
  return [
    e('header', { class: 'hero' }, e('div', {}, badge(p.settings.datasetKind === 'Synthetic' ? 'Synthetic dataset' : 'User dataset', p.settings.datasetKind === 'Synthetic' ? 'synthetic' : ''),
      e('h1', {}, p.settings.name), p.settings.description && e('p', {}, p.settings.description)),
    e('div', { class: 'actions' }, button('Project settings', editSettings, { glyph: 'edit', disabled: Boolean(state.job) }))),
    quickStart(),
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
    exampleLibrary(examples),
  ];
}

let gisModule=null,gisPending=null,gisError=null;
function openGIS(p){
 if(gisModule)return gisModule.gisView(p,state.result?.solution,state.map,{
        busy:Boolean(state.job||state.saving),redraw:renderMain,inspect:inspectNetwork,notice:showNotice,
        commit:next=>{if(!state.job&&!state.saving&&state.project===p)dirtyProject(next);},
        sendLocation:async node=>{try{if(!window.confirm(tr('Copy saved coordinates into the Data Hub elevation and weather forms? The old weather response is cleared. No request is sent.','مختصات به فرم ارتفاع و هواشناسی منتقل شود؟ پاسخ هواشناسی قبلی پاک می‌شود. درخواستی ارسال نمی‌شود.')))return;const mod=await import('./research-view.mjs');if(state.project!==p||state.job||state.saving)throw Error('Workspace changed; retry.');mod.selectResearchLocation(node);go('research');showNotice(tr('Coordinates copied; fetch explicitly when ready.','مختصات منتقل شد؛ دریافت داده را جداگانه آغاز کنید.'));}catch(err){showNotice(err.message);}}
      });
 if(gisError)return body(alertBlock([gisError],'error'),button('Retry',()=>{gisError=null;renderMain();}));
 if(!gisPending)gisPending=import('./gis-view.mjs').then(mod=>{gisModule=mod;}).catch(err=>{gisError=err.message;}).finally(()=>{gisPending=null;if(state.page==='network'&&state.map.display==='gis')renderMain();});
 return body(e('p',{class:'quiet'},tr('Loading geographic editor…','در حال بارگیری ویرایشگر جغرافیایی…')));
}
function networkPage() {
  const { project: p } = state;
  return [
    pageHead('Network Designer', 'Inspect links and facilities. Define transport distance directly or use the great-circle distance.', [
      button('Add node', () => editRow('nodes'), { glyph: 'plus', disabled: Boolean(state.job) }),
      button('Add route', () => editRow('routes'), { glyph: 'plus', disabled: Boolean(state.job) }),
      button('Import GeoJSON', () => chooseFile('geo'), { glyph: 'upload', disabled: Boolean(state.job) }),
      button('Import road matrix', () => chooseFile('distance'), { glyph: 'upload', disabled: Boolean(state.job) }),
      button('GeoJSON', () => saveExport(fileName() + '.geojson', async () => JSON.stringify((await import('./geography.mjs')).exportGeoJSON(p), null, 2), 'application/geo+json'), { glyph: 'download' }),
    ]),
    e('div', { class: 'stack' },
      panel('Network and flows', null, [button(tr('Schematic','نمای شماتیک'),()=>{state.map.display='schematic';renderMain();}),button(tr('Geographic map','نقشه جغرافیایی'),()=>{state.map.display='gis';renderMain();})], state.map.display==='gis'?openGIS(p):smallNetwork()),
      e('div',{class:'actions'},button('Undo',()=>stepEdit(true),{disabled:Boolean(state.job||state.saving)||!state.undo.length}),button('Redo',()=>stepEdit(false),{disabled:Boolean(state.job||state.saving)||!state.redo.length})),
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
  const query = state.filter.trim().toLocaleLowerCase(locale());
  const filtered = state.project[key].filter((r) => !query || Object.values(r).some((v) => String(v ?? '').toLocaleLowerCase(locale()).includes(query)));
  const field = state.sort || null;
  const records = field ? filtered.sort((a, b) => typeof a[field] === 'number' && typeof b[field] === 'number'
    ? a[field] - b[field] : String(a[field] ?? '').localeCompare(String(b[field] ?? ''), locale(), { numeric: true })) : filtered;
  const selected = tab.fields.slice(0, 7);
  const pageCount = Math.max(1, Math.ceil(records.length / 25));
  state.pageNum = Math.min(state.pageNum, pageCount - 1);
  const start = state.pageNum * 25;
  const menu = e('div', { class: 'panel data-menu', attr: { 'aria-label': 'Input tables' } },
    Object.entries(TABLES).map(([k, table]) => e('button', { type: 'button', attr: { 'aria-current': String(k === key) },
      onClick: () => { state.table = k; state.pageNum = 0; state.filter = ''; state.sort = ''; renderMain(); } }, t(table.label), e('small', {}, fmt(state.project[k].length, 0)))));
  return [
    pageHead('Data Manager', 'Edit the input tables or import values from a RESCO workbook.', [
      button('Project settings', editSettings, { glyph: 'edit', disabled: Boolean(state.job) }),
      button('Undo', () => stepEdit(true), { disabled: Boolean(state.job) || !state.undo.length }),
      button('Redo', () => stepEdit(false), { disabled: Boolean(state.job) || !state.redo.length }),
      button('Validate', validateCurrent, { glyph: 'check' }), button('Export', checkoutExports, { glyph: 'download' }),
    ]),
    e('div', { class: 'record-grid' }, menu,
      panel(tab.label, `${fmt(records.length)} / ${fmt(state.project[key].length)}`, [
        button('Import CSV', () => chooseFile(key), { glyph: 'upload', disabled: Boolean(state.job) }),
        button('Export CSV', () => saveExport(key + '.csv', (io) => io.toCsv(io.tableRows(records, tab.fields))), { glyph: 'download' }),
        button('Add record', () => editRow(key), { glyph: 'plus', kind: 'primary', disabled: Boolean(state.job) }),
      ], body(e('div', { class: 'fields' },
        e('label', { class: 'field' }, e('span', {}, t('Filter records')), e('input', { type: 'search', id: 'record-filter', value: state.filter, onInput: (event) => {
          const index = event.target.selectionStart;
          state.filter = event.target.value; state.pageNum = 0; renderMain();
          const active = document.getElementById('record-filter');
          active.focus(); active.setSelectionRange(index, index);
        } })),
        selectField('Sort by', [['', 'Input order'], ...tab.fields.map((f) => [f.key, f.label])],
          state.sort, (sort) => { state.sort = sort; state.pageNum = 0; renderMain(); }, 'record-sort'))),
      tableView([...selected.map((f) => f.label), 'Record'],
      records.slice(start, start + 25).map((r) => [...selected.map((f) => f.type === 'boolean' ? t(r[f.key] ? 'Yes' : 'No') : r[f.key]),
        button('Edit', () => editRow(key, r.id ?? r.year), { kind: 'compact', title: 'Edit ' + (r.id ?? r.year), disabled: Boolean(state.job) })])),
      pageCount > 1 && body(e('div', { class: 'actions' },
        button('Previous', () => { state.pageNum--; renderMain(); }, { disabled: state.pageNum === 0 }),
        e('span', { class: 'quiet' }, `Page ${state.pageNum + 1} of ${pageCount}`),
        button('Next', () => { state.pageNum++; renderMain(); }, { disabled: state.pageNum === pageCount - 1 }))))),
  ];
}

function numericSetting(key, label, min, max, step = 'any') {
  return e('label', { class: 'field' }, e('span', {}, t(label)), e('input', { type: 'number', min, max, step,
    value: state.settings[key] ?? '', onInput: (event) => {
      state.settings[key] = event.target.validity.badInput ? NaN : event.target.value === '' ? null : event.target.valueAsNumber;
    } }));
}
function checkbox(key, label) {
  return e('label', { class: 'check-field' }, e('input', { type: 'checkbox', checked: state.settings[key],
    onChange: (event) => { state.settings[key] = event.target.checked; } }), t(label));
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
          (!COST_MODES.includes(s.mode) || key === 'cost') && (s.mode === 'deterministic' || key !== 'weighted')),
        s.objective, objectiveSetting, 'objective'),
        ['deterministic', 'pareto', 'budgeted', 'lexicographic'].includes(s.mode) ? selectField('Input scenario', [['', 'Base inputs'], ...state.project.scenarios.map((r) => [r.id, r.name])],
          s.scenario, (v) => { s.scenario = v; }, 'input-scenario') : null,
        checkbox('allowShortage', 'Allow demand shortfall'),
        s.mode === 'stochastic' && s.objective === 'cost' ? checkbox('valueMetrics', 'Calculate EVPI and VSS') : null,
        ['stochastic', 'multistage'].includes(s.mode) && s.objective === 'cost' ? e('div', { class: 'fields' },
          numericSetting('riskWeight', 'CVaR weight', 0, 1, .01), numericSetting('confidence', 'CVaR confidence', .5, .999, .001)) : null,
        s.mode === 'multistage' ? button('Edit information history', () => setTable('histories')) : null,
        s.mode === 'budgeted' ? e('div', { class: 'fields' },
          numericSetting('gamma', 'Uncertainty budget Γ', 0, 100000, .25),
          checkbox('box', 'Box uncertainty'), e('p', { class: 'quiet wide' }, t('Edit maximum upward cost deviations on Routes and Supply.'))) : null,
        s.mode === 'lexicographic' ? selectField('Primary objective', [['cost', 'Total modeled cost'], ['emissions', 'Modeled GHG']],
          s.firstAxis, (v) => { s.firstAxis = v; }) : null,
        s.mode === 'sensitivity' ? [
          selectField('Vary input', [['demands', 'Demand'], ['supplies', 'Supply'], ['routes', 'Dispatch cost'], ['settings', 'Carbon price']],
            s.sensitivityTable, (v) => { s.sensitivityTable = v; s.sensitivityRecord = ''; renderMain(); }),
          s.sensitivityTable !== 'settings' && selectField('Input record', [['', 'Choose a value'],
            ...state.project[s.sensitivityTable].map((a) => [a.id, a.id])], s.sensitivityRecord, (v) => { s.sensitivityRecord = v; }),
          e('div', { class: 'fields' }, numericSetting('sensitivityMin', 'Low multiplier', 0, 1, .01),
            numericSetting('sensitivityMax', 'High multiplier', 1, 3, .01)),
        ] : null,
        s.objective === 'weighted' ? numericSetting('costWeight', 'Normalized cost weight', 0, 1, .01) : null,
        s.mode === 'pareto' ? e('div', { class: 'fields' }, numericSetting('points', 'Sample points', 2, 21, 1),
          numericSetting('epsilonMin', 'Minimum ε (kg CO₂e, optional)', 0, 1e20),
          numericSetting('epsilonMax', 'Maximum ε (kg CO₂e, optional)', 0, 1e20)) : null)),
      panel('Solver settings', 'HiGHS 1.16.0 · WebAssembly', null, body(
        numericSetting('timeLimit', 'Analysis time limit (seconds)', 0, 600, 1),
        numericSetting('gap', 'Relative MIP gap (fraction)', 0, .2, .0001),
        checkbox('includePrimal', 'Include raw solution in JSON'),
        e('p', { class: 'quiet' }, 'The time budget is shared across analysis passes. A separate worker keeps the project editable after cancellation.'),
        button('Manage scenario data', () => setTable('scenarios'))))),
  ];
}

function selectedScenario(result = state.result) {
  const scenarios = result?.solution?.scenarios;
  return scenarios?.find((r) => caseId(r) === state.resultScenario) ?? scenarios?.[0];
}
function outcomeMeta(r) {
  return listPairs([['Run status', readStatus(r)], ['Termination', r.termination], ['Native solver code', r.code ?? null],
    ['Solver', r.solverVersion && `HiGHS ${r.solverVersion} · ${r.solverRevision}`],
    ['Incumbent objective', fmt(r.objective, 6)], ['Relative MIP gap', pct(r.gap)], ['Best bound', fmt(r.bound, 5)],
    ['Absolute gap', Number.isFinite(r.absoluteGap) ? r.absoluteGap.toExponential(3) : null],
    ['Requested MIP gap', pct(r.requestedGap)],
    ['Solve time', Number.isFinite(r.solverMs) ? `${fmt(r.solverMs, 1)} ms` : null],
    ['Simplex iterations', fmt(r.simplexIterations, 0)], ['IPM iterations', fmt(r.ipmIterations, 0)], ['MIP nodes', fmt(r.mipNodes, 0)],
    ['Feasibility tolerance', r.feasibilityTolerance?.toExponential()], ['Integrality tolerance', r.integralityTolerance?.toExponential()],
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
        stat(['robust', 'budgeted'].includes(r.requested.mode) ? 'Worst-case modeled cost' : ['stochastic', 'multistage'].includes(r.requested.mode) ? 'Expected modeled cost' : 'Total modeled cost',
          currency(r.metrics.cost), 'finance', r.requested?.mode === 'stochastic' || r.requested?.mode === 'robust' ? 'Across modeled scenarios' : sc.name),
        stat('Capital spending', currency(sc.capex), 'network', 'Across planning periods'),
        stat('Modeled GHG', `${fmt(sc.emissions)} kg`, 'layers', `${sc.name} · CO₂e`),
        stat('Weighted service', pct(sc.service), 'check', sc.name)),
      sc && e('div', { class: 'pair' },
        panel('Cost breakdown', `${sc.name} · ${p.settings.currency}`, caseSelector, body(bars(COST_PARTS.map((k, i) => [COST_LABELS[i], sc.costs[k]]).filter(([, v]) => v > 0), 'Modeled cost by component'),
          listPairs([['Operating cost', currency(sc.opex)], ['Revenue', currency(sc.revenue)], ['Profit before shortfall penalty', currency(sc.profit)]]))),
        panel('Run outcome', null, null, body(outcomeMeta(r)))),
      r?.solution?.risk && panel('Cost risk', null, null, body(listPairs([
        ['Confidence level', pct(r.requested.confidence)], ['CVaR weight', pct(r.requested.riskWeight)], ['Value at risk', currency(r.solution.risk.var)],
        ['Conditional value at risk', currency(r.solution.risk.cvar)],
      ]))),
      r?.solution?.uncertainty && panel('Budgeted cost uncertainty', null, null, body(listPairs([
        ['Applicable Γ', fmt(r.solution.uncertainty.gamma)], ['Cost exposures', fmt(r.solution.uncertainty.exposures, 0)],
        ['Nominal cost of robust plan', currency(r.solution.expected)], ['Protection premium', currency(r.solution.uncertainty.premium)],
        ['Nominal optimum', currency(r.nominalComparison?.cost)], ['Worst-cost increase over nominal optimum', currency(r.robustCostIncrease)],
      ]))),
      sc && panel('Environmental inventory', p.settings.impactBoundary || 'Add an accounting boundary to document coverage.', null,
        body(listPairs([['Energy use', `${fmt(sc.energy)} kWh`], ['Renewable share', pct(sc.renewableShare)], ['Water', `${fmt(sc.water)} m³`],
          ['GHG intensity', sc.emissionIntensity == null ? '—' : `${fmt(sc.emissionIntensity, 5)} kg CO₂e per ${p.products.find((x) => x.id === p.settings.functionalProduct)?.unit} served`]]))),
      sc && panel('Material by product', `${sc.name} · quantities retain their own product units`, null,
        tableView(['Product', 'Unit', 'Supplied', 'Produced', 'Demand', 'Served', 'Disposed', 'Final stock', 'Transit loss'],
          sc.products.map((row) => [p.products.find((m) => m.id === row.product)?.name ?? row.product,
            p.products.find((m) => m.id === row.product)?.unit, ...['supplied', 'produced', 'requested', 'served', 'disposed', 'closingStock', 'routeLoss'].map((k) => fmt(row[k]))]))),
      sc && panel('Facilities and capacity', sc.name, null,
        tableView(['Facility', 'Period', 'Open', 'Commissioned'], sc.facilities.slice(0, 120).map((f) => [f.node, f.period, t(f.open ? 'Yes' : 'No'), t(f.commissioned ? 'Yes' : 'No')])),
        tableView(['Technology', 'Period', 'Activity', 'Capacity', 'Activity unit', 'Utilization', 'Added units'],
          sc.technologies.slice(0, 120).map((k, i) => [k.id, k.period, fmt(k.activity), fmt(k.capacity), k.activityUnit, pct(k.utilization), sc.installations[i]?.expansionAdded]))),
      r?.solution?.tree && informationPanel(r.solution.tree),
      sc && panel('Network and optimized flows', 'Select route details or download all operation records.', button('Open designer', () => go('network')),
        smallNetwork(true),
        tableView(['Route', 'Period', 'Product', 'Dispatched', 'Arrived', 'GHG kg CO₂e', 'Energy kWh'],
          sc.operations.filter((op) => op.kind === 'flow' && op.quantity > 1e-8).slice(0, 120).map((op) =>
            [op.record, op.period, op.product, fmt(op.quantity), fmt(op.arrived), fmt(op.emissions), fmt(op.energy)]))),
    ),
  ];
}

function informationPanel(tree) {
  const stages = [...new Set(tree.map((n) => n.period))];
  const levels = stages.map((s) => tree.filter((n) => n.period === s));
  const width = Math.max(620, stages.length * 140);
  const height = Math.max(190, Math.max(...levels.map((a) => a.length)) * 55 + 50);
  const points = new Map(levels.flatMap((rows, column) => rows.map((n, i) =>
    [n.key, [65 + column * ((width - 130) / Math.max(1, stages.length - 1)), 40 + (height - 72) * (i + .5) / rows.length]])));
  const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'information-tree', role: 'img', 'aria-label': t('Scenario tree') });
  for (const n of tree) {
    const [x, y] = points.get(n.key);
    if (n.parent) {
      const [px, py] = points.get(n.parent);
      svg.append(svgEl('path', { d: `M${px} ${py} L${x} ${y}`, class: 'chart-grid' }));
    }
  }
  for (const n of tree) {
    const [x, y] = points.get(n.key);
    const dot = svgEl('circle', { cx: x, cy: y, r: 5, class: 'scatter-point' });
    dot.append(svgEl('title', {}, `${n.history} · ${pct(n.conditional)}`));
    svg.append(dot, svgEl('text', { x, y: y - 10, 'text-anchor': 'middle' }, n.history));
  }
  return panel('Scenario tree', 'Conditional probabilities are computed from the leaves assigned to each information node.', null, body(e('div', { class: 'tree-scroll' }, svg)),
    tableView(['Period', 'Information node', 'Parent', 'Probability', 'Conditional probability', 'Leaves'],
      tree.map((n) => [n.period, n.history, n.parent?.split('|').at(-1), pct(n.mass), pct(n.conditional), n.leaves.join(', ')])));
}

async function saveParetoImage(format) {
  const chart = document.querySelector('.scatter');
  if (!chart) return;
  const copy = chart.cloneNode(true);
  const nodes = [chart, ...chart.querySelectorAll('*')];
  [copy, ...copy.querySelectorAll('*')].forEach((el, i) => {
    const style = getComputedStyle(nodes[i]);
    for (const key of ['fill', 'stroke', 'stroke-width', 'font-size', 'font-family']) el.setAttribute(key, style.getPropertyValue(key));
  });
  copy.setAttribute('width', '620');
  copy.setAttribute('height', '270');
  const svg = new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' });
  if (format === 'svg') { await saveExport(fileName() + '-pareto.svg', () => svg); return; }
  await saveExport(fileName() + '-pareto.png', async () => {
    const url = URL.createObjectURL(svg);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = e('canvas', { width: 1240, height: 540 });
      canvas.getContext('2d').fillStyle = '#ffffff';
      canvas.getContext('2d').fillRect(0, 0, canvas.width, canvas.height);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG rendering failed.')), 'image/png'));
    } finally { URL.revokeObjectURL(url); }
  });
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
        body(scatter(r.points, p.settings.currency),
          r.points.length && selectField('Selected trade-off', r.points.map((a, i) => [String(i), `${currency(a.cost)} · ${fmt(a.emissions)} kg CO₂e`]),
            String(state.paretoPoint), (v) => { state.paretoPoint = Number(v); renderMain(); document.getElementById('tradeoff-point')?.focus(); }, 'tradeoff-point'),
          r.points[state.paretoPoint] && listPairs([['Cost', currency(r.points[state.paretoPoint].cost)], ['GHG', fmt(r.points[state.paretoPoint].emissions)]]),
          r.points.length && e('div', { class: 'actions' }, button('Export SVG', () => saveParetoImage('svg')), button('Export PNG', () => saveParetoImage('png')))),
        tableView(['ε (kg CO₂e)', 'Cost', 'GHG'], r.points.map((a) => [fmt(a.epsilon), currency(a.cost), fmt(a.emissions)]))),
      r?.sensitivity && panel('One-at-a-time sensitivity', `${r.sensitivity.table}/${r.sensitivity.record}/${r.sensitivity.field}`, null,
        tableView(['Case', 'Multiplier', 'Input value', 'Status', 'Cost'], r.runs.map((a) => [t(a.name), fmt(a.multiplier), fmt(a.input), readStatus(a), currency(a.cost)])),
        body(bars(r.runs.filter((a) => Number.isFinite(a.cost)).map((a) => [t(a.name), a.cost]), t('Sensitivity costs')))),
      r?.runs && panel('Analysis attempts', null, exportButtons(r), tableView(['Case / ε', 'Status', 'Cost', 'GHG (kg CO₂e)'],
        r.runs.map((a, i) => [a.name ?? (a.epsilon != null ? fmt(a.epsilon) : `Payoff pass ${i + 1}`), readStatus(a), currency(a.cost), fmt(a.emissions)]))),
      indexes?.tree && informationPanel(indexes.tree),
      indexes?.scenarios.length > 1 && panel(indexes.tree ? 'Stage-dependent investment outcomes' : 'Shared investment outcomes', `Worst case ${currency(indexes.worstCase)}`, null,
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
  const project=state.project;
  try {
    const { evaluateEconomics } = await import('./economics.mjs');
    const value=evaluateEconomics(project); if(state.project!==project)return; state.finance = { value }; 
  } catch (error) { if(state.project!==project)return; state.finance = { error: error.message }; }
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
        body(listPairs([['Total CAPEX', currency(r.capex)], ['Total OPEX', currency(r.opex)], ['Fixed OPEX', currency(r.fixedOpex)],
          ['Variable OPEX', currency(r.variableOpex)], ['Net working capital', currency(r.workingCapitalNet)],
          ['Total revenue', currency(r.revenue)], ['MIRR', pct(r.mirr)], ['Profitability index', fmt(r.profitabilityIndex, 4)],
          ['Unit production cost', currency(r.unitCost)], ['IRR interpretation', t(r.irrStatus)]])),
        tableView(['Year', 'Output', 'Revenue', 'CAPEX', 'OPEX', 'Tax', 'Credits', 'Net flow', 'Discounted flow', 'Cumulative discounted'],
          r.rows.map((row) => [row.year, ...['output', 'revenue', 'capex', 'opex', 'tax', 'salvage', 'net', 'discounted', 'cumulative'].map((k) => fmt(row[k]))])),
        tableView(['Discount rate', 'Net present value'], r.sensitivity.map((a) => [pct(a.rate), currency(a.npv)])))),
  ];
}

function docsPage() {
  const docs = [
    ['User manual', 'RESCO_User_Manual.md'], ['Mathematical model', 'RESCO_Mathematical_Model.md'],
    [tr('Research record 2.0 guide','راهنمای گزارش پژوهشی ۲٫۰'),'RESEARCH-2.0.0.md'], ['Persian user manual', 'RESCO_User_Manual_FA.md'], ['Risk Lab 1.9 guide','RISK-LAB-1.9.0.md'], ['GIS 1.8 guide','GIS-1.8.0.md'], ['Data Hub 1.7 guide','DATA-HUB-1.7.0.md'], ['1.6 research and annual energy guide','RESEARCH-1.6.0.md'], [tr('Canberra reproducible case study','مطالعه موردی بازتولیدپذیر کانبرا'), 'CASE-STUDY-CANBERRA-1.5.3.md'], [tr('Quick start in Persian','راهنمای شروع سریع فارسی'), 'QUICK-START-1.5.3-FA.md'], ['Scientific validation', 'RESCO_Validation_Report.md'], ['Release limitations', 'LIMITATIONS.md'],
  ];
  const downloadLink = ([label, file]) => e('a', { class: 'button secondary', href: './documentation/' + file, download: file }, icon('download'), t(label));
  return [pageHead('Documentation', `RESCO Studio ${RELEASE} · Network model, data and reproducibility.`),
    panel('Solver engine',null,null,body(engineTools())),
    panel('Workflow', null, null, body(e('div', { class: 'docs' },
      e('ol', {}, e('li', {}, 'Open an example or create a new project from Projects.'),
        e('li', {}, 'Define products, periods, facilities, routes, conversion recipes and demand. Validate the inputs.'),
        e('li', {}, 'Select a mode and run. Check the solution status and the audit before using results.'),
        e('li', {}, 'Save locally or export data and results. Use the Excel template for structured bulk entry.')),
      e('div', { class: 'actions' }, docs.map(downloadLink), link('Excel template', './templates/RESCO_Excel_Input_Template.xlsx'),
        link(tr('About published RESCO (online)','معرفی نسخه منتشرشده (آنلاین)'), '../about/'))))),
  ];
}

function researchPage() {
  if (research) return research({ busy: Boolean(state.job), redraw: renderMain, launch, saveExport, notice: showNotice });
  if (!pendingResearch) pendingResearch = import('./research-view.mjs').then((mod) => {
    researchModule=mod; research = mod.researchView;
    if (state.page === 'research') renderMain();
  }).catch((error) => {
    pendingResearch = null;
    if (state.page === 'research') main.replaceChildren(
      pageHead('Research Workbench', null), alertBlock([error.message], 'error'), button('Retry', renderMain));
  });
  return [pageHead('Research Workbench', 'Loading research tools…')];
}

function riskPage(){
  if(riskModule)return riskModule.riskView({project:state.project,busy:!!state.job||state.saving,launch:(spec,receive)=>launch('risk',spec,receive),refresh:renderMain,save:saveExport,pareto:state.result?.points});
  if(!pendingRisk)pendingRisk=import('./risk-view.mjs').then(mod=>{riskModule=mod;if(state.page==='risk')renderMain();}).catch(error=>{pendingRisk=null;if(state.page==='risk')main.replaceChildren(pageHead('Risk Lab',null),alertBlock([error.message],'error'),button('Retry',renderMain));});
  return [pageHead('Risk Lab','Loading analysis tools…')];
}

let reportInputs=false,reportRegistry=false;
function reportPage(){
 const context=()=>({project:state.project,network:state.result,finance:state.finance,research:researchModule?.researchRecord?.(),risk:riskModule?.riskRecord?.(),registry:researchModule?.registryRecord?.()??[]});
 const rows=reportSummary(context());
 const exportRecord=async type=>{try{const name=fileName();const r=await buildReport(context(),{includeInputs:type==='json'&&reportInputs,includeRegistry:type==='json'&&reportRegistry});await saveExport(name+(type==='json'?'-research-record.json':'-research-record.html'),()=>type==='json'?JSON.stringify(r,null,2):reportHtml(r),type==='json'?'application/json':'text/html;charset=utf-8');}catch(err){showNotice(err.message);}};
 const cards=rows.map(r=>e('section',{class:'report-tile'},e('h3',{},t(r.title)),badge(r.status,r.status==='optimal'?'success':''),e('p',{class:'quiet'},t(r.scope)),listPairs(Object.entries(r.metrics).map(([k,v])=>[k,v??'—']))));
 const readiness=panel(tr('Study readiness','وضعیت مطالعات'),null,null,body(e('p',{class:'quiet'},tr('Sections may describe separate studies. Available registry records do not prove use. Missing results are not zero.','بخش‌ها ممکن است مطالعات جداگانه باشند. وجود رکورد داده به معنی استفاده از آن نیست. نتیجه ناموجود صفر نیست.')),e('div',{class:'report-grid'},cards)));
 const exports=panel(tr('Export research record','خروجی پرونده پژوهش'),null,null,body(
 e('p',{},tr('HTML is a summary. JSON can optionally contain confidential inputs and full results; review before sharing.','HTML خلاصه است. JSON می‌تواند با انتخاب شما شامل داده محرمانه و تمام نتایج باشد؛ قبل از اشتراک بررسی کنید.')),
 e('label',{class:'check-field'},e('input',{type:'checkbox',checked:reportInputs,onChange:ev=>{reportInputs=ev.target.checked;}}),tr('Include full model inputs and results in JSON','درج تمام داده‌ها و نتایج در JSON')),
 e('label',{class:'check-field'},e('input',{type:'checkbox',checked:reportRegistry,onChange:ev=>{reportRegistry=ev.target.checked;}}),tr('Include data registry in JSON','درج دفتر داده در JSON')),
 e('div',{class:'actions'},button(tr('Export research JSON','خروجی JSON پژوهش'),()=>exportRecord('json'),{disabled:!!state.job||state.saving,kind:'primary'}),button(tr('Printable research summary','خلاصه پژوهش قابل چاپ'),()=>exportRecord('html'),{disabled:!!state.job||state.saving}))));
 return [pageHead(tr('Research Report','گزارش پژوهشی'),tr('Collect results with explicit study boundaries. All exports are local.','نتایج را با مرز مشخص هر مطالعه گردآوری کنید. خروجی‌ها محلی هستند.')),e('div',{class:'stack'},readiness,exports)];
}
const renderers = { overview, network: networkPage, data: dataPage, optimize: optimizePage, results: resultsPage,
  pareto: comparePage, economics: economicPage, risk: riskPage, research: researchPage, report: reportPage, docs: docsPage };
function renderMain() {
  const progress = state.job ? e('div', { class: 'solver-inline' },
    e('div',{class:'progress-heading'},e('strong',{},tr('Solver operation','عملیات حل')),e('span',{id:'progress-percent'},state.downloadProgress===null?tr('Working…','در حال پردازش…'):pct(state.downloadProgress)),button(tr('Pause / cancel','توقف / لغو'), cancel, { kind: 'compact' })),
    e('progress', { id: 'work-progress', max: 1, value: state.downloadProgress, attr: { 'aria-label': t('Worker in progress') } }),
    e('span', { id: 'progress-message' }, state.progress)) : null;
  main.replaceChildren(...[progress, ...renderers[state.page]()].filter(Boolean));
}
function render() { renderTop(); renderMain(); }

window.addEventListener('beforeunload', (event) => {
  if (state.dirty) { event.preventDefault(); event.returnValue = ''; }
});
window.addEventListener('hashchange', () => {
  const page = location.hash.slice(1);
  if (PAGES.some(([key]) => key === page)) go(page, false);
});
document.getElementById('nav-toggle').addEventListener('click',()=>{navOpen=!navOpen;renderTop();});
window.addEventListener('online',renderStatus);
window.addEventListener('offline',renderStatus);
state.page = pageKey();
render();
if (preferredLanguage() === 'fa') setUiLanguage('fa');
function offlineStatusText(){
  const {kind,done,total,detail}=offlineStatus;
  if(kind==='ready')return tr('Offline ready: all required files and engine chunks verified.','آفلاین آماده است: تمام فایل‌های لازم و قطعات موتور تأیید شدند.')+` (${done}/${total})`;
  if(kind==='busy')return tr('Preparing offline files…','در حال آماده‌سازی فایل‌های آفلاین…')+` ${done}/${total||'?'}`+(detail?' · '+detail:'');
  if(kind==='error')return tr('Offline not ready: ','آفلاین آماده نیست: ')+detail;
  return tr('Offline files not yet verified. Use Save app for offline use.','فایل‌های آفلاین هنوز تأیید نشده‌اند. دکمه ذخیره آفلاین را بزنید.');
}
function setOfflineStatus(next){
  offlineStatus=next;state.localCache=next.kind==='ready';
  const label=document.getElementById('offline-status'),bar=document.getElementById('offline-progress');
  if(label)label.textContent=offlineStatusText();
  if(bar){bar.max=next.total||1;bar.value=next.done||0;bar.hidden=!next.total;}
}
const workerUrl=new URL('../sw.js',import.meta.url).href;
const expectedScope=new URL('../',import.meta.url).href;
function ownController(){const c=navigator.serviceWorker?.controller;return c?.scriptURL===workerUrl?c:null;}
function bounded(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]).finally(()=>clearTimeout(timer));}
function requestOffline(controller,action){
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();let settled=false;
    const finish=(err,value)=>{if(settled)return;settled=true;clearTimeout(timer);channel.port1.close();err?reject(err):resolve(value);};
    const timer=setTimeout(()=>finish(Error('Offline worker did not answer '+action)),60000);
    channel.port1.onmessage=({data})=>{if(data?.release!==RELEASE)return finish(Error('Offline worker version mismatch.'));if(data.kind==='error')finish(Error(data.detail));else if(data.kind==='result')finish(null,data);};
    try{controller.postMessage({action,release:RELEASE},[channel.port2]);}catch(err){finish(err);}
  });
}
async function waitController(){
  for(let i=0;i<300;i++){const c=ownController();if(c)return c;await new Promise(resolve=>setTimeout(resolve,200));}
  throw Error('The current release worker did not take control. Close RESCO tabs and reopen this version.');
}
async function checkController(){
  if(offlineSetupStarted)return;
  const c=ownController();if(!c){setOfflineStatus({kind:'idle',done:0,total:0,detail:''});return;}
  try{const result=await requestOffline(c,'status');if(offlineSetupStarted||ownController()!==c)return;setOfflineStatus({kind:result.ready?'ready':'idle',done:result.done,total:result.total,detail:''});renderTop();}
  catch(err){if(!offlineSetupStarted)setOfflineStatus({kind:'error',done:0,total:0,detail:err.message});}
}
async function setupOffline(){
  if(state.job||offlineSetupStarted)return;
  if(!navigator.serviceWorker||!window.isSecureContext){setOfflineStatus({kind:'error',done:0,total:0,detail:'HTTPS / Service Worker unavailable'});return;}
  offlineSetupStarted=true;recordDiag('OFFLINE_SETUP_STARTED');
  setOfflineStatus({kind:'busy',done:0,total:0,detail:''});renderMain();
  try{
    const registration=await bounded(navigator.serviceWorker.register(workerUrl,{scope:expectedScope,updateViaCache:'none'}),60000,'Worker registration timed out. Retry online.');
    if(registration.scope!==expectedScope)throw Error('Unexpected offline worker scope.');
    const c=await waitController();
    const plan=await requestOffline(c,'plan');
    const cache=await caches.open('resco-offline-'+RELEASE+':'+expectedScope);
    const prepared=await prepareFiles({scope:expectedScope,files:plan.files,cache,notify:data=>setOfflineStatus({kind:'busy',...data})});
    recordDiag('OFFLINE_FILES_VERIFIED',{verified:prepared.done,total:prepared.total,failures:prepared.failures});
    setOfflineStatus({kind:'busy',done:prepared.done,total:prepared.total,detail:'Final verification'});
    if(!prepared.ready)throw Error(prepared.failures.map(x=>x.path+': '+x.detail).join('; ')||'Required offline files are incomplete.');
    const result=await requestOffline(await waitController(),'status');
    if(!result.ready||result.done!==result.total)throw Error('Required offline files are incomplete.');
    setOfflineStatus({kind:'ready',done:result.done,total:result.total,detail:''});recordDiag('OFFLINE_SETUP_READY',{verified:result.done,total:result.total});showNotice(offlineStatusText());
  }catch(err){setOfflineStatus({...offlineStatus,kind:'error',detail:String(err.message||err)});recordDiag('OFFLINE_SETUP_FAILURE',{detail:offlineStatus.detail});showNotice(offlineStatusText());}
  finally{offlineSetupStarted=false;render();}
}
if(navigator.serviceWorker&&window.isSecureContext){navigator.serviceWorker.addEventListener('controllerchange',checkController);checkController();}
