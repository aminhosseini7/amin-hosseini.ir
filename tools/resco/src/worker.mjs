import { analyze, exportModel, loadEngine, prepareInput } from './optimizer.mjs';

self.onmessage = async ({ data }) => {
  const postProgress = (event) => self.postMessage({ type: 'progress', ...event });
  try {
    if (data.type === 'energy' || data.type === 'energy-lp') {
      const { energyModelLP, normalizeEnergyCase, solveEnergy } = await import('./energy-model.mjs');
      const study = normalizeEnergyCase(data.study);
      if (data.type === 'energy-lp') {
        self.postMessage({ type: 'lp', content: energyModelLP(study) });
      } else {
        const engine = await loadEngine(postProgress);
        postProgress({ phase: 'solving', message: 'Solving chronological energy and material balances' });
        self.postMessage({ type: 'energy-result', result: solveEnergy(engine, study, data.settings) });
      }
      return;
    }
    if (data.type === 'lp') {
      self.postMessage({ type: 'lp', content: exportModel(data.project, data.settings) });
      return;
    }
    const ready = prepareInput(data.project, data.settings);
    if (ready.issues.length) {
      self.postMessage({ type: 'result', result: { status: 'invalid_input', issues: ready.issues, warnings: ready.warnings } });
      return;
    }
    let engine;
    try { engine = await loadEngine(postProgress); }
    catch (error) {
      throw new Error(`HiGHS failed to load. Check the connection or the extracted package, then retry. ${error.message}`);
    }
    const result = await analyze(engine, ready.p, ready.settings, postProgress);
    self.postMessage({ type: 'result', result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message ?? 'The optimization worker stopped unexpectedly.' });
  }
};
