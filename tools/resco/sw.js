const RELEASE = "1.5.1";
const SCOPE = self.registration.scope;
const CACHE = "resco-release-" + RELEASE + ":" + SCOPE;
const SHELL = {
  "index.html": {
    "bytes": 2068,
    "sha256": "676c8d8e4fd7492f587c2e6a6cee73443d5f42aec455103161726176935def4f"
  },
  "assets/mark.svg": {
    "bytes": 416,
    "sha256": "80b4b8b1407f7565282f00b35ff5fb92de07c25b6c89db9b2e7ec5e9a4e3c560"
  },
  "assets/studio-1.5.1.css": {
    "bytes": 16403,
    "sha256": "ee681f76ff6df38d2c5680961286a89fbce55e3fad5b3ae3b0f125af3f5be6e0"
  },
  "src-1.5.1/advanced-examples.mjs": {
    "bytes": 2044,
    "sha256": "5d81bbbb40f1a595c5d6962b476ae8818008a25965c31a4ec5a7804264b3cf8e"
  },
  "src-1.5.1/app.mjs": {
    "bytes": 68297,
    "sha256": "0d6db6db73ee6465ee9e71c344d8b6d130b3ba4ff94bc48fe34d58eacd69effb"
  },
  "src-1.5.1/configuration.mjs": {
    "bytes": 1787,
    "sha256": "ffac4ea5ab0e33ef885724f951363ed50280670e846e14f65625f33f94d870e1"
  },
  "src-1.5.1/economics.mjs": {
    "bytes": 5185,
    "sha256": "b29008d558a97cc5604fce6ac7566299bb9c59053d969ab2066c36e01ca897bc"
  },
  "src-1.5.1/energy-examples.mjs": {
    "bytes": 4412,
    "sha256": "3de4493d61f8e525151b93b50af3e31442c0e40abe20d6222cf79c5962f34965"
  },
  "src-1.5.1/energy-model.mjs": {
    "bytes": 16719,
    "sha256": "5551516a6d3aa0df805ef1d374bdd81de28645158e23dd26fa685d6733458822"
  },
  "src-1.5.1/engine-download.mjs": {
    "bytes": 7591,
    "sha256": "e2ab8642a8d86884fa6965d5fd07c598f79145b06c3c11cae3d3b5b612368831"
  },
  "src-1.5.1/examples.mjs": {
    "bytes": 11703,
    "sha256": "944614930c128a5f72c52620a6b1b9408285a4f66b316862d528d939c9d6da24"
  },
  "src-1.5.1/exchange.mjs": {
    "bytes": 16431,
    "sha256": "02f52ba4847b3cad643875c1b594afba648246ef053a1161f723aeede039035f"
  },
  "src-1.5.1/fa.mjs": {
    "bytes": 22094,
    "sha256": "4feee35e272d69fbeaae3aaab1276c9c153f8b1ebb6ebace453463464b88d2cd"
  },
  "src-1.5.1/geography.mjs": {
    "bytes": 4352,
    "sha256": "e4715f856248c6ff705a8a4f9d1854c5f947e4e10c9ff28ca90d18f862ddf917"
  },
  "src-1.5.1/i18n.mjs": {
    "bytes": 1736,
    "sha256": "29bead8df55ff59056185cc58a7561ac5ab659846b0bb42e1f7e71280358e662"
  },
  "src-1.5.1/impact-screening.mjs": {
    "bytes": 3613,
    "sha256": "9ca2fb27a632fa3c3a9bcc4659ec00777c40c9f10ade4e02746cf1cf5501aa88"
  },
  "src-1.5.1/network-model.mjs": {
    "bytes": 30053,
    "sha256": "49a2a5d97e07eac944a8efd2f9d2d537ae9513c1c823f142d80e995a4662ae98"
  },
  "src-1.5.1/network-view.mjs": {
    "bytes": 8164,
    "sha256": "31982843fd34186f827b5fff3d21c14c5403ea9e7e52b115094b138e88690c1a"
  },
  "src-1.5.1/optimizer.mjs": {
    "bytes": 22838,
    "sha256": "78e6aa0bb7284dc063b2bcfdec2d31d70cbf38cac244ee3a09fbf9558f8394a3"
  },
  "src-1.5.1/project.mjs": {
    "bytes": 25093,
    "sha256": "b80a69665b48ff1f2ada749bc926ca9711f1cdd7bc92ab38c7bffb39d1c0c8a9"
  },
  "src-1.5.1/research-view.mjs": {
    "bytes": 7140,
    "sha256": "d901fa55a35619110dae2827f91a181deb9ab5cea169bf0848583ff10f6a3692"
  },
  "src-1.5.1/storage.mjs": {
    "bytes": 2570,
    "sha256": "0276913d2df702b9182de48fa228b6218c793b8bf40abd22874b63ed28b37c42"
  },
  "src-1.5.1/ui.mjs": {
    "bytes": 7238,
    "sha256": "21930210667c0640e1aef7c49992af3acbb330bd9164d2b900e445fb9c158b6e"
  },
  "src-1.5.1/uncertainty.mjs": {
    "bytes": 3368,
    "sha256": "7a6d5342207fb769b83baaec1550ca5e877e1dbb12086af61523f8166c290624"
  },
  "src-1.5.1/vendor/engine-manifest.mjs": {
    "bytes": 6420,
    "sha256": "829ed7f50d64e4af34911e5dc90a2821c3fc88f411ca8b9b29b1692a34818859"
  },
  "src-1.5.1/vendor/highs.mjs": {
    "bytes": 168194,
    "sha256": "2ff9053ac85e9474a4ad9b373c5ed85b71e3c49c549b61d4551301debb6bbaf5"
  },
  "src-1.5.1/weather-canberra.mjs": {
    "bytes": 1334,
    "sha256": "2a1d53492cb80ba9a83def5020624b6156064293bb7ca38365f19f54efb9b155"
  },
  "src-1.5.1/worker.mjs": {
    "bytes": 2582,
    "sha256": "7319e97ef5f8724b598012bb98a05bf5c86aee31d77c8ea18abe15b9bc3326ec"
  }
};
const urls = new Map(Object.entries(SHELL).map(([p,info])=>[new URL(p,SCOPE).href,info]));
const entry = new URL('index.html',SCOPE).href;
const sha = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function verified(url, info) {
  const target = new URL(url); if(url===entry)target.searchParams.set('release',RELEASE);
  const response = await fetch(new Request(target,{cache:'reload',credentials:'same-origin'}));
  if(!response.ok || response.type!=='basic')throw Error('Shell HTTP '+response.status);
  const data = await response.clone().arrayBuffer();
  if(data.byteLength!==info.bytes || await sha(data)!==info.sha256)throw Error('Release asset checksum mismatch: '+url);
  return response;
}
// Install the complete verified shell atomically. Do not auto-skip waiting: an old tab may be editing data.
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{for(const [url,info] of urls){await cache.put(url,await verified(url,info));}}
  catch(e){await caches.delete(CACHE);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Only caches explicitly belonging to RESCO at this exact scope. Keep previous 1.5.0 cache for rollback.
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith('resco-release-')&&k.endsWith(':'+SCOPE)).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET'||req.headers.has('Range'))return;
  const u=new URL(req.url),base=new URL(SCOPE);
  if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
  let key=req.url;
  if(req.mode==='navigate'&&(u.pathname===base.pathname||u.pathname===base.pathname+'index.html'))key=entry;
  const info=urls.get(key);if(!info)return; // engine chunks and unrelated site pages never intercepted
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const old=await cache.match(key);if(old)return old;const response=await verified(key,info);await cache.put(key,response.clone());return response;})());
});

self.addEventListener('message',event=>{if(event.data==='resco-release?')event.ports[0]?.postMessage({release:RELEASE});});
