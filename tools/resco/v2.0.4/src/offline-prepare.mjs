// Download orchestration belongs to the foreground page, not a long SW event.
export async function verified(response,info){
  if(!response?.ok||response.type!=='basic')return false;
  const bytes=await response.clone().arrayBuffer();
  const allowed=[info,...(info.alternates||[])].filter(x=>x.bytes===bytes.byteLength);
  if(!allowed.length)return false;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  return allowed.some(x=>x.sha256===digest);
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
export async function prepareFiles({scope,files,cache,notify=()=>{},fetcher=globalThis.fetch.bind(globalThis),attempts=4,timeout=60000,pause=delay,verify=verified}){
  const entries=Object.entries(files);let done=0,next=0;const failures=[];
  const pending=[];
  // Recheck the cache; never trust a persisted progress counter.
  for(const [path,info] of entries){const url=new URL(path,scope).href;if(await verify(await cache.match(url),info))done++;else pending.push([path,info,url]);}
  notify({done,total:entries.length,detail:'Verified existing cache'});
  async function lane(){while(next<pending.length){const [path,info,url]=pending[next++];let last;
    for(let n=1;n<=attempts;n++){
      notify({done,total:entries.length,detail:`${path} · attempt ${n}/${attempts}`});
      const ctl=new AbortController();let timer;
      try{
        // Bound both response headers and body. A late operation cannot write the cache.
        const task=(async()=>{const r=await fetcher(url,{cache:'reload',credentials:'same-origin',redirect:'error',headers:{'X-RESCO-Offline-Download':'1'},signal:ctl.signal});if(!r.ok)throw Error('HTTP '+r.status);if(!await verify(r,info))throw Error('SHA-256 / size mismatch');return r;})();
        const r=await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>{ctl.abort();reject(Error('download timed out'));},timeout);})]);
        await cache.put(url,r);if(!await verify(await cache.match(url),info))throw Error('Cache readback failed');
        done++;notify({done,total:entries.length,detail:path});last=null;break;
      }catch(e){last=e;notify({done,total:entries.length,detail:`${path}: ${e.message} (${n}/${attempts})`});if(n<attempts)await pause(1000*2**(n-1));}finally{clearTimeout(timer);}
    }
    if(last)failures.push({path,detail:String(last.message||last)});
  }}
  await Promise.all(Array.from({length:Math.min(3,pending.length)},()=>lane()));
  // Verify ALL files again, including ones cached before this run.
  let verifiedCount=0;for(const [path,info] of entries){if(await verify(await cache.match(new URL(path,scope).href),info))verifiedCount++;}
  return {done:verifiedCount,total:entries.length,ready:verifiedCount===entries.length,failures};
}
