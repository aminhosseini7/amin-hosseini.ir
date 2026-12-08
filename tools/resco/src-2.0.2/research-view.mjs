import { dataHubView,setElevationLocation,registryRecord } from './data-hub-view.mjs';
import { annualizedCost } from './energy-summary.mjs';
import { weatherQuery, fetchWeather, weatherStudy, parseWeather, WEATHER_MAX_BYTES } from './weather-data.mjs';
import { ENERGY_CASES } from './energy-examples.mjs';
import { IMPACT_SAMPLE, screenInventory } from './impact-screening.mjs';
import { STATUS_LABELS } from './configuration.mjs';
import { button, element as e, fmt, panel, pct, selectField, tableView } from './ui.mjs';
import { message, t } from './i18n.mjs';

const STUDY_MAX = 4 * 1024 * 1024;
const format = (value) => JSON.stringify(value, null, 2);
const memory = {
  tab: 'energy', selected: ENERGY_CASES[0].id, energy: format(ENERGY_CASES[0].create()), impact: format(IMPACT_SAMPLE),
  results: { energy: null, impact: null }, errors: { energy: null, impact: null },
};
export {registryRecord};
export function researchRecord(){return Object.fromEntries(['energy','impact'].map(k=>[k,{editor:memory[k],result:memory.results[k]}]));}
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
      ['Chronological periods', r.data?.periods?.length], ['Optimality certificate', r.certificate], ['Model rows / columns', r.size ? `${r.size.rows} / ${r.size.columns}` : '—'],
    ]), r.audit?.failures.length && e('p', { class: 'alert error' }, r.audit.failures.map(message).join(' · '))),
    r.summary && body(dl([['Total modeled hours',fmt(r.summary.hours)],['Delivered electricity (MWh)',fmt(r.summary.demand.electricity)],['Delivered hydrogen (kg)',fmt(r.summary.demand.hydrogen)],['Delivered ammonia (kg)',fmt(r.summary.demand.ammonia)],['Renewable generation (MWh)',fmt(r.summary.generatedMWh)],['Curtailment (MWh)',fmt(r.summary.curtailedMWh)],['Curtailment fraction',pct(r.summary.curtailmentFraction)],['Electrolysis water (kg)',fmt(r.summary.electrolysisWaterKg)],['Nitrogen for ammonia (kg)',fmt(r.summary.ammoniaNitrogenKg)],['Modeled cost per delivered MWh (not LCOE)',metric(r.data.currency,r.summary.modeledCostPerMWh)]]),e('p',{class:'quiet'},t('Physical totals are not a life-cycle assessment; no emission factors are invented.'))),
    r.summary?.annual && r.summary.electricityOnly ? costScreenPanel(r) : null,
    quantities.length > 120 ? body(e('p',{class:'quiet'},'Showing first 120 of '+quantities.length+' activity rows. Export Results JSON for all rows.')) : null,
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
    maxLength: STUDY_MAX, disabled: busy, onInput: (event) => { memory[tab] = event.target.value; memory.results[tab]=null; memory.errors[tab]=null; const old=document.getElementById('study-output'); if(old)old.replaceChildren(e('p',{class:'quiet'},t('Inputs changed. Run again to update results.'))); } });
  const load = e('input', { type: 'file', accept: '.json', hidden: true, onChange: async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;
      if (file.size > STUDY_MAX) throw new Error('Study JSON exceeds 4 MiB.');
      const before=memory[tab];
      const contents = await file.text();
      if(memory[tab]!==before)throw Error('Study changed while reading the file. Import again.');
      JSON.parse(contents);
      memory[tab] = contents;
      memory.results[tab] = null;
      memory.errors[tab] = null;
      redraw();
    } catch (error) { notice(error.message); }
  } });
  const run = () => {
    try {
      const inputAtRun=memory[tab];
      const raw = JSON.parse(inputAtRun);
      memory.errors[tab] = null;
      memory.results[tab] = null;
      if (tab === 'energy') launch('energy', raw, (result) => {
        if(memory[tab]!==inputAtRun)return;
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
      dataHubView({busy,redraw,saveExport,notice,applyCosts: v=>{for(const k of ['solarCost','windCost','batteryCost','currency'])weatherMemory[k]=String(v[k]);weatherMemory.costReference=v.reference;}}),
      panel(tab === 'energy' ? 'Energy capacity planning' : 'Environmental screening',
        tab === 'energy' ? 'Electricity in MWh. Hydrogen and ammonia in kg. Chronological periods in hours.' : 'Record activity levels, source factors and a functional unit. Outputs are screening estimates.', null,
        body(
          tab === 'energy' && selectField('Energy case', ENERGY_CASES.map((r) => [r.id, r.label]), memory.selected, (v) => {
            if (busy) return;
            memory.selected = v;
            reset();
          }, 'energy-case'),
          tab === 'energy' && weatherPanel({busy,redraw,saveExport,notice}),
          textField('Editable study JSON', input),
          load,
          e('div', { class: 'actions' },
            button('Import study JSON', () => load.click(), { disabled: busy, glyph: 'upload' }),
            button('Restore example', reset, { disabled: busy }),
            button('Download study JSON', () => saveExport(`resco-${tab}-input.json`, () => memory[tab], 'application/json'), { glyph: 'download' }),
            button(tab === 'energy' ? 'Solve energy case' : 'Calculate inventory', run, { disabled: busy, glyph: 'play', kind: 'primary' }))),
        memory.errors[tab] && body(e('p', { class: 'alert error', attr: { role: 'alert' } }, message(memory.errors[tab])))),
      e('div',{id:'study-output'},tab === 'energy' ? energyResults(result, [exportResult, lp]) : screeningResults(result, exportResult))),
  ];
}

// Data download is opt-in; only coordinates and dates are disclosed to Open-Meteo.
const weatherMemory={latitude:'-35.28',longitude:'149.13',start:'2023-01-01',end:'2023-12-31',demand:'0.15',solarCost:'650000',windCost:'1200000',batteryCost:'240000',currency:'AUD',bundle:null,controller:null,error:null};
export function selectResearchLocation(node){if(!Number.isFinite(node?.lat)||!Number.isFinite(node?.lon)||Math.abs(node.lat)>90||Math.abs(node.lon)>180)throw Error('Invalid location.');if(weatherMemory.controller)throw Error('Cancel or finish the active weather request first.');setElevationLocation(node.lat,node.lon);weatherMemory.latitude=String(node.lat);weatherMemory.longitude=String(node.lon);weatherMemory.bundle=null;weatherMemory.error=null;weatherMemory.showLocation=true;memory.tab='energy';}
function weatherPanel({busy,redraw,saveExport,notice}) {
  const w=weatherMemory, pending=!!w.controller;
  const field=(k,label,type='number')=>textField(label,e('input',{id:'weather-'+k,type,value:w[k],disabled:busy||pending,onInput:ev=>{w[k]=ev.target.value;if(['solarCost','windCost','batteryCost','currency'].includes(k))w.costReference=null;}}));
  const numeric=k=>{if(!String(w[k]).trim())throw Error('Fill '+k);return Number(w[k]);};
  const query=()=>weatherQuery({latitude:numeric('latitude'),longitude:numeric('longitude'),start:w.start,end:w.end});
  const retrieve=async()=>{try{const q=query();w.error=null;w.bundle=null;w.controller=new AbortController();const ctl=w.controller;redraw();w.bundle=await fetchWeather(q,{signal:ctl.signal});}catch(err){w.error=err.message||'Weather request failed or was cancelled.';}finally{w.controller=null;redraw();}};
  const importFile=e('input',{type:'file',accept:'.json',hidden:true,disabled:busy||pending,onChange:async ev=>{try{const f=ev.target.files[0];if(!f)return;if(f.size>WEATHER_MAX_BYTES+65536)throw Error('Weather file too large.');const v=JSON.parse(await f.text());const q=weatherQuery(v.query);if(typeof v.retrievedAt!=='string'||!Number.isFinite(Date.parse(v.retrievedAt)))throw Error('Invalid retrieval date.');w.bundle={query:q,raw:v.raw,profile:parseWeather(v.raw,q),retrievedAt:v.retrievedAt};for(const k of ['latitude','longitude','start','end'])w[k]=String(q[k]);w.error=null;redraw();}catch(err){notice(err.message);}}});
  const apply=()=>{if(!window.confirm('Replace the energy study editor? Export your current study first.'))return;try{const q=query();if(!w.bundle||['latitude','longitude','start','end'].some(k=>q[k]!==w.bundle.query[k]))throw Error('Coordinates or dates changed; retrieve matching weather data again.');const result=weatherStudy(w.bundle,{demand:numeric('demand'),solarCost:numeric('solarCost'),windCost:numeric('windCost'),batteryCost:numeric('batteryCost'),currency:w.currency});if(w.costReference)result.source+=' ' + w.costReference;memory.energy=JSON.stringify(result);memory.results.energy=null;memory.errors.energy=null;redraw();}catch(err){notice(err.message);}};
  return e('details',{class:'panel',open:pending||!!w.bundle||!!w.error||!!w.showLocation},e('summary',{},'Historical weather / داده هواشناسی تاریخی'),body(
    e('p',{class:'quiet'},t('Open-Meteo ERA5 · non-commercial access. Only requested coordinates and dates are sent. Weather is reanalysis, not plant measurements. Costs, load, technology and limits below are illustrative until replaced. Defaults are not market prices.')),
    e('div',{class:'actions'},field('latitude','Latitude'),field('longitude','Longitude'),field('start','Start date (UTC)','date'),field('end','End date (UTC)','date')),
    e('div',{class:'actions'},button(pending?'Retrieving weather…':'Fetch historical weather',retrieve,{disabled:busy||pending}),pending&&button('Cancel weather request',()=>w.controller?.abort()),button('Import weather JSON',()=>importFile.click(),{disabled:busy||pending}),importFile,w.bundle&&button('Export raw weather JSON',()=>saveExport('resco-weather.json',()=>JSON.stringify({query:w.bundle.query,raw:w.bundle.raw,retrievedAt:w.bundle.retrievedAt}),'application/json'))),
    w.error&&e('p',{class:'alert error',attr:{role:'alert'}},w.error),w.bundle&&e('p',{attr:{role:'status'}},`${w.bundle.profile.times.length} validated hours · ${w.bundle.query.start} – ${w.bundle.query.end} UTC · requested ${w.bundle.query.latitude}, ${w.bundle.query.longitude} · grid ${w.bundle.profile.gridLatitude}, ${w.bundle.profile.gridLongitude}`),
    e('div',{class:'actions'},field('demand','Assumed demand MWh/hour'),field('solarCost','Assumed PV CAPEX/MW'),field('windCost','Assumed wind CAPEX/MW'),field('batteryCost','Assumed battery CAPEX/MWh'),field('currency','Currency','text')),
    button('Create weather-based study (replaces editor)',apply,{disabled:busy||pending||!w.bundle}),e('p',{class:'quiet'},t('For full-year models, save the study JSON before solving. No automatic extrapolation, missing-value filling or financial claim. The existing exact storage MILP can be slow for a full year.'))));
}

function costScreenPanel(result){
  const lifetime=e('input',{type:'number',min:1,max:100,step:1,placeholder:'25'}),discount=e('input',{type:'number',min:0,max:100,step:'any',placeholder:'8'}),fixed=e('input',{type:'number',min:0,step:'any',placeholder:'0'}),out=e('p',{attr:{role:'status','aria-live':'polite'}});
  const val=input=>{if(!String(input.value??'').trim())throw Error('Enter all economic assumptions explicitly.');return Number(input.value);};
  return body(e('h3',{},t('Annualized cost screening')),e('p',{class:'quiet'},t('Optional: identical annual dispatch, no replacement, salvage, tax or degradation. Not certified LCOE.')),e('div',{class:'actions'},textField('Lifetime (years)',lifetime),textField('Discount rate (%)',discount),textField('Annual fixed OPEX',fixed),button('Calculate annualized screening',()=>{try{const v=annualizedCost(result,{years:val(lifetime),discountRate:val(discount)/100,fixedAnnualOpex:val(fixed)});out.textContent=`${t('Screening annual cost')}: ${metric(result.data.currency,v.annualCost)} · ${t('Cost per delivered MWh')}: ${metric(result.data.currency,v.costPerMWh)}`;}catch(error){out.textContent=message(error.message);}})),out);
}
