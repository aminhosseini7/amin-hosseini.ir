import { ENGINE } from './vendor/engine-manifest.mjs';
export { ENGINE };
export class EngineError extends Error {
  constructor(code, message) { super(message); this.name = 'EngineError'; this.code = code; }
}
export const digest = async (bytes) => {
  if (!globalThis.crypto?.subtle) throw new EngineError('CRYPTO_UNAVAILABLE', 'Use HTTPS or localhost to verify the engine.');
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2,'0')).join('');
};
const valid = async (bytes, size, hash) => bytes instanceof Uint8Array && bytes.length === size && await digest(bytes) === hash;
export async function verifyWasm(bytes) {
  if (!await valid(bytes, ENGINE.bytes, ENGINE.sha256)) throw new EngineError('INVALID_WASM_CHECKSUM', 'The engine file is not the approved HiGHS 1.16.0 WASM.');
  if (!WebAssembly.validate(bytes)) throw new EngineError('WASM_COMPILATION_FAILURE', 'The approved WASM cannot be validated by this browser.');
  return bytes;
}
// Bound storage and initialization promises independently of the UI watchdog.
export async function deadline(promise, ms, code, message) {
  let timer;
  try { return await Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new EngineError(code,message)),ms);})]); }
  finally {clearTimeout(timer);}
}
// Dedicated database: no writes to saved projects. Keyed by exact engine digest.
export function browserStore() {
  let db;
  const open = () => db ??= new Promise((resolve,reject) => {
    if (!globalThis.indexedDB) return reject(new EngineError('STORAGE_UNAVAILABLE','IndexedDB unavailable.'));
    const req = indexedDB.open('resco-engine-v1:' + new URL('../../',import.meta.url).pathname,1);
    req.onupgradeneeded = () => req.result.createObjectStore('parts');
    req.onsuccess = () => { req.result.onversionchange=()=>req.result.close(); resolve(req.result); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Engine storage blocked.'));
  });
  async function op(mode, action) {
    const d = await open(); return new Promise((resolve,reject) => {
      const tx = d.transaction('parts',mode); const req = action(tx.objectStore('parts'));
      tx.oncomplete = () => resolve(req.result); tx.onabort = () => reject(tx.error ?? req.error); tx.onerror = () => reject(tx.error ?? req.error);
    });
  }
  const prefix = ENGINE.compressedSha256 + ':';
  return { get: key => op('readonly',s=>s.get(prefix+key)), put: (key,value)=>op('readwrite',s=>s.put(value,prefix+key)) };
}
export async function importEngine(bytes, store=browserStore(), {storageMs=8000, allowVolatile=false, progress=()=>{}}={}) {
  progress({phase:'storage',message:'Verifying imported WASM'});
  await verifyWasm(bytes);
  try { progress({phase:'storage',message:'Saving verified engine locally'});
    await deadline(store.put('wasm',bytes),storageMs,'STORAGE_TIMEOUT','Engine storage write timed out.');
    const saved=await deadline(store.get('wasm'),storageMs,'STORAGE_TIMEOUT','Engine storage read timed out.');
    if (!await valid(saved,ENGINE.bytes,ENGINE.sha256)) throw new Error('Readback failed');
  } catch(e) { if(!allowVolatile)throw new EngineError('STORAGE_UNAVAILABLE','Verified file, but local storage failed. Enable storage or use the offline package.');
    progress({phase:'storage',message:'Verified engine will be kept in this tab only',storageWarning:e?.code??'STORAGE_UNAVAILABLE'}); }
  return bytes;
}
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
// Timeout applies to *inactivity*, not the whole transfer. Completed chunks are persisted before progress advances.
export async function fetchPart(url, part, { fetcher=fetch, stallMs=65000, onBytes=()=>{} }={}) {
  const ctl = new AbortController(); let timer; let reader; let stalled=false;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{stalled=true;ctl.abort();},stallMs);};
  try {
    arm(); const res=await fetcher(url,{signal:ctl.signal,cache:'no-store',credentials:'same-origin'});
    if(!res.ok) throw new EngineError(res.status===404?'MISSING_CHUNK':'HTTP_ERROR',`Engine chunk HTTP ${res.status}.`);
    if(!res.body) throw new EngineError('DOWNLOAD_INTERRUPTED','Empty engine response.');
    reader=res.body.getReader(); const bytes=new Uint8Array(part.bytes); let pos=0;
    while(true){arm();const {done,value}=await reader.read();if(done)break;if(pos+value.length>bytes.length)throw new EngineError('INVALID_CHUNK_CHECKSUM','Chunk larger than manifest.');bytes.set(value,pos);pos+=value.length;onBytes(pos);}
    if(pos!==part.bytes)throw new EngineError('DOWNLOAD_INTERRUPTED','Incomplete engine chunk.');
    if(!await valid(bytes,part.bytes,part.sha256))throw new EngineError('INVALID_CHUNK_CHECKSUM','Engine chunk SHA-256 mismatch.');
    return bytes;
  } catch(e){if(stalled)throw new EngineError('DOWNLOAD_STALLED',`No engine bytes received for ${stallMs/1000} seconds.`);if(e instanceof EngineError)throw e;throw new EngineError('NETWORK_ERROR','Engine connection interrupted.');}
  finally{clearTimeout(timer);if(reader){void reader.cancel().catch(()=>{});reader.releaseLock();}}
}
export async function acquireEngine(progress=()=>{}, {store=browserStore(), fetcher=fetch, stallMs=65000, retries=5, delay=sleep, storageMs=8000}={}) {
  let warning=null; let storageDisabled=false; let retryCount=0; let complete=0;let committed=0;const start=performance.now();let received=0;
  const emit=(message, extra={})=>progress({phase:'loading',message,bytes:committed,totalBytes:ENGINE.compressedBytes,completedChunks:complete,totalChunks:ENGINE.chunks.length,retryCount,storageWarning:warning,...extra});
  const storageFailed=e=>{storageDisabled=true;warning=e?.code==='STORAGE_TIMEOUT'?'STORAGE_TIMEOUT':e?.name==='QuotaExceededError'?'STORAGE_QUOTA_EXCEEDED':'STORAGE_UNAVAILABLE';emit('Local engine storage unavailable; continuing in memory');};
  const get=async key=>{if(storageDisabled)return null;try{return await deadline(store.get(key),storageMs,'STORAGE_TIMEOUT','Engine storage read timed out.');}catch(e){storageFailed(e);return null;}};
  const put=async(key,val)=>{if(storageDisabled)return;try{await deadline(store.put(key,val),storageMs,'STORAGE_TIMEOUT','Engine storage write timed out.');}catch(e){storageFailed(e);}};
  emit('Opening local engine storage',{phase:'storage'});
  const cached=await get('wasm');
  if(await valid(cached,ENGINE.bytes,ENGINE.sha256)){committed=ENGINE.compressedBytes;complete=ENGINE.chunks.length;emit('Verified local HiGHS engine',{cached:true});return verifyWasm(cached);}
  const parts=new Array(ENGINE.chunks.length);
  for(let i=0;i<parts.length;i++){const p=ENGINE.chunks[i];const b=await get(p.name);if(await valid(b,p.bytes,p.sha256)){parts[i]=b;complete++;committed+=b.length;} if(!storageDisabled)emit('Checking saved engine chunks',{phase:'storage'});}
  emit('Checking saved engine chunks',{phase:'storage'});
  for(let i=0;i<parts.length;i++){
    if(parts[i])continue;const p=ENGINE.chunks[i];
    for(let attempt=0;;attempt++){
      let last=0;
      try{
        emit(`Downloading engine chunk ${i+1}/${parts.length}`,{connection:'downloading'});
        const b=await fetchPart(new URL('./vendor/chunks/'+p.name,import.meta.url),p,{fetcher,stallMs,onBytes:pos=>{
          received+=pos-last;last=pos;const seconds=(performance.now()-start)/1000;const speed=seconds>1?received/seconds:null;
          emit('Downloading HiGHS engine',{bytes:committed+pos,speed,eta:speed>0?(ENGINE.compressedBytes-committed-pos)/speed:null,connection:'downloading'});
        }});
        await put(p.name,b);parts[i]=b;complete++;committed+=b.length;emit('Verified engine chunk');break;
      }catch(e){if(attempt>=retries)throw e;retryCount++;emit(`Retry ${retryCount}: ${e.code??'NETWORK_ERROR'}`,{connection:'retrying',errorCode:e.code});await delay(Math.min(30000,1000*2**attempt));}
    }
  }
  emit('Reassembling and validating HiGHS engine',{phase:'verification'});
  const gzip=new Uint8Array(ENGINE.compressedBytes);let offset=0;for(const p of parts){gzip.set(p,offset);offset+=p.length;}
  if(await digest(gzip)!==ENGINE.compressedSha256)throw new EngineError('INVALID_CHUNK_CHECKSUM','Combined compressed engine mismatch.');
  if(typeof DecompressionStream!=='function')throw new EngineError('DECOMPRESSION_UNAVAILABLE','Use a current browser or import the raw WASM file.');
  const reader=new Blob([gzip]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();const raw=new Uint8Array(ENGINE.bytes);let n=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>raw.length)throw new EngineError('INVALID_WASM_CHECKSUM','Decompressed engine exceeds expected size.');raw.set(value,n);n+=value.length;}}finally{void reader.cancel().catch(()=>{});reader.releaseLock();}
  if(n!==raw.length)throw new EngineError('INVALID_WASM_CHECKSUM','Decompressed engine size mismatch.');
  await verifyWasm(raw);await put('wasm',raw);emit('HiGHS engine verified',{cached:true});return raw;
}
