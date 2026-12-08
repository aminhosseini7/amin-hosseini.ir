import { RELEASE, SCHEMA } from './project.mjs';
import { ENGINE, importEngine } from './engine-download.mjs';
import { analyze, exportModel, loadEngine, prepareInput } from './optimizer.mjs';

let activeEngine=null;
let busy=false;
async function engineFor(progress, bytes, options) {
  if(activeEngine && !bytes){progress({phase:'initialize',message:'Reusing initialized HiGHS engine'});return activeEngine;}
  const next=await loadEngine(progress,bytes,options);activeEngine=next;return next;
}
self.postMessage({type:'ready',release:RELEASE,schema:SCHEMA,solver:ENGINE.solver});
self.onmessage = async ({ data }) => {
  const postProgress = (event) => self.postMessage({ type: 'progress', ...event });
  if(busy){self.postMessage({type:'error',code:'WORKER_BUSY',message:'Worker already has an active operation.'});return;}
  busy=true;
  try {
    if(data.release !== RELEASE || data.schema !== SCHEMA) throw Object.assign(new Error('UI and worker release/schema mismatch. Reload the current release.'),{code:'VERSION_MISMATCH'});
    postProgress({phase:'received',message:'Worker accepted the operation'});
    const downloadOptions = {stallMs: [65000,120000,180000].includes(data.stallMs) ? data.stallMs : 65000};
    if(data.type==='prepare' || data.type==='import-engine') {
      const bytes = data.type==='import-engine' ? await importEngine(new Uint8Array(data.bytes),undefined,{allowVolatile:true,progress:postProgress}) : null;
      await engineFor(postProgress,bytes,downloadOptions);
      self.postMessage({type:'engine-ready',solver:ENGINE.solver}); return;
    }
    if (data.type === 'risk') {
      const { networkRisk, networkSpec } = await import('./risk-lab.mjs');
      const spec=networkSpec(data.study);
      const engine=await engineFor(postProgress,null,downloadOptions);
      const result=await networkRisk(engine,data.project,spec,postProgress);
      self.postMessage({type:'risk-result',result}); return;
    }
    if (data.type === 'energy' || data.type === 'energy-lp') {
      const { energyModelLP, normalizeEnergyCase, solveEnergy } = await import('./energy-model.mjs');
      const study = normalizeEnergyCase(data.study);
      if (data.type === 'energy-lp') {
        self.postMessage({ type: 'lp', content: energyModelLP(study) });
      } else {
        const engine = await engineFor(postProgress,null,downloadOptions);
        postProgress({ phase: 'solving', message: 'Solving chronological energy and material balances' });
        self.postMessage({ type: 'energy-result', result: solveEnergy(engine, study, data.settings) });
      }
      return;
    }
    if (data.type === 'lp') {
      self.postMessage({ type: 'lp', content: exportModel(data.project, data.settings) });
      return;
    }
    postProgress({phase:'validation',message:'Validating project inputs'});
    const ready = prepareInput(data.project, data.settings);
    if (ready.issues.length) {
      self.postMessage({ type: 'result', result: { status: 'invalid_input', issues: ready.issues, warnings: ready.warnings } });
      return;
    }
    let engine;
    try { engine = await engineFor(postProgress,null,downloadOptions); }
    catch (error) {
      throw error;
    }
    postProgress({phase:'solving',message:'Solving validated network model'});
    const result = await analyze(engine, ready.p, ready.settings, postProgress);
    self.postMessage({ type: 'result', result });
  } catch (error) {
    self.postMessage({ type: 'error', code: error?.code ?? (/schemaVersion/.test(error?.message ?? '') ? 'SCHEMA_MISMATCH' : 'MODEL_OR_SOLVER_FAILURE'), message: error?.message ?? 'The optimization worker stopped unexpectedly.' });
  } finally {busy=false;}
};
