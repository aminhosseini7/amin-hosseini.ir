const SCOPE = self.registration.scope;
const CACHE = 'resco-studio-1.0.0:' + SCOPE;
const SHELL = [
  './', './index.html', './assets/mark.svg', './assets/studio.css', './src/app.mjs',
  './src/project.mjs', './src/examples.mjs', './src/network-model.mjs', './src/optimizer.mjs',
  './src/storage.mjs', './src/ui.mjs', './src/network-view.mjs', './src/exchange.mjs', './src/economics.mjs',
  './src/worker.mjs',
];
const SOLVER = ['./src/vendor/highs.mjs', './src/vendor/highs.wasm'];
const FILES = new Set([...SHELL, ...SOLVER, './templates/RESCO_Excel_Input_Template.xlsx',
  './documentation/RESCO_User_Manual.md', './documentation/RESCO_Mathematical_Model.md',
  './documentation/RESCO_Validation_Report.md', './documentation/LIMITATIONS.md'].map((name) => new URL(name, SCOPE).href));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) =>
    key !== CACHE && key.startsWith('resco-studio-') && key.endsWith(':' + SCOPE)).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !FILES.has(request.url) || request.headers.has('Range')) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const stored = await cache.match(request);
    if (stored) return stored;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') await cache.put(request, response.clone()).catch(() => {});
    return response;
  }));
});
self.addEventListener('message', (event) => {
  if (event.data !== 'cache-downloaded-engine') return;
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    for (const asset of SOLVER) {
      const url = new URL(asset, SCOPE).href;
      if (!await cache.match(url)) await cache.add(url);
    }
  }).catch(() => {}));
});
