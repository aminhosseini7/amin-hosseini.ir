const SCOPE = self.registration.scope;
const CACHE = 'resco-studio-1.5.0:' + SCOPE;
const SHELL = [
  './', './index.html', './assets/mark.svg', './assets/studio.css', './src/app.mjs',
  './src/project.mjs', './src/examples.mjs', './src/advanced-examples.mjs', './src/configuration.mjs', './src/uncertainty.mjs',
  './src/network-model.mjs', './src/optimizer.mjs', './src/i18n.mjs',
  './src/storage.mjs', './src/ui.mjs', './src/network-view.mjs', './src/exchange.mjs', './src/economics.mjs',
  './src/worker.mjs',
];
const SOLVER = new Map([
  ['highs.mjs', { bytes: 168194, sha: '2ff9053ac85e9474a4ad9b373c5ed85b71e3c49c549b61d4551301debb6bbaf5' }],
  ['highs.wasm', { bytes: 3985864, sha: '69a85477acde13876c8fe83357959724e795abdfd144af0531f920d41b5f813e' }],
].map(([file, info]) => [new URL('./src/vendor/' + file, SCOPE).href, info]));
const FILES = new Set([...SHELL, './src/fa.mjs', './src/geography.mjs', './src/research-view.mjs', './src/energy-model.mjs',
  './src/energy-examples.mjs', './src/weather-canberra.mjs', './src/impact-screening.mjs', './templates/RESCO_Excel_Input_Template.xlsx',
  './about/', './about/index.html', './about/fa/', './about/fa/index.html', './about/site.css',
  './documentation/RESCO_User_Manual_FA.md',
  './documentation/RESCO_User_Manual.md', './documentation/RESCO_Mathematical_Model.md',
  './documentation/RESCO_Validation_Report.md', './documentation/LIMITATIONS.md'].map((name) => new URL(name, SCOPE).href));
for (const url of SOLVER.keys()) FILES.add(url);
const solverWrites = new Map();

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((file) => new Request(new URL(file, SCOPE), { cache: 'reload' })))));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) =>
    key !== CACHE && key.startsWith('resco-studio-') && key.endsWith(':' + SCOPE)).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

async function cacheResponse(cache, request, response) {
  if (response.status !== 200 || response.type !== 'basic') return;
  const expected = SOLVER.get(typeof request === 'string' ? request : request.url);
  if (expected) {
    const reader = response.clone().body.getReader();
    const bytes = new Uint8Array(expected.bytes);
    let offset = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (offset + value.length > bytes.length) return;
        bytes.set(value, offset);
        offset += value.length;
      }
    } finally { if (offset !== bytes.length) void reader.cancel().catch(() => {}); }
    if (offset !== bytes.length) return;
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((v) => v.toString(16).padStart(2, '0')).join('');
    if (hash !== expected.sha) return;
  }
  await cache.put(request, response);
}

function cacheSolver(url, save) {
  const pending = solverWrites.get(url);
  if (pending) return pending;
  const writing = save().catch(() => {}).finally(() => solverWrites.delete(url));
  solverWrites.set(url, writing);
  return writing;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !FILES.has(request.url) || request.headers.has('Range')) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const stored = await cache.match(request);
    if (stored) return stored;
    const response = await fetch(request);
    if (response.status === 200) {
      const save = () => cacheResponse(cache, request, response.clone());
      event.waitUntil(SOLVER.has(request.url) ? cacheSolver(request.url, save) : save().catch(() => {}));
    }
    return response;
  }));
});
self.addEventListener('message', (event) => {
  if (event.data !== 'cache-downloaded-engine') return;
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    for (const url of SOLVER.keys()) {
      if (!await cache.match(url)) await cacheSolver(url, async () => cacheResponse(cache, url, await fetch(url)));
    }
  }).catch(() => {}));
});
