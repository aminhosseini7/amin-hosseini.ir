// Data Hub: fixed public APIs, explicit assumptions, reproducible snapshots.
export const MAX_BYTES=1024*1024;
export const FORMAT='resco-data-hub-1';
export const INDICATORS=Object.freeze({
 'FP.CPI.TOTL.ZG':{label:'Consumer price inflation',unit:'%/year'},
 'NY.GDP.DEFL.KD.ZG':{label:'GDP deflator inflation',unit:'%/year'},
 'EG.ELC.RNEW.ZS':{label:'Renewable electricity output share',unit:'%'},
 'EG.USE.ELEC.KH.PC':{label:'Electric power consumption per capita',unit:'kWh/person/year'},
 'PA.NUS.FCRF':{label:'Official exchange rate (period average)',unit:'LCU/USD'},
});
export const PARAMETERS=Object.freeze({pv:{label:'PV capital cost',units:['currency/MW','currency/kW']},wind:{label:'Wind capital cost',units:['currency/MW','currency/kW']},battery:{label:'Battery capital cost',units:['currency/MWh','currency/kWh']},co2:{label:'CO2 emission factor',units:['kg CO2/MWh','kg CO2/kWh','kg CO2/kg','kg CO2/tonne']}});
const own=(o,k)=>Object.hasOwn(o,k);
function str(v,label,max=200){if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid '+label+'.');return v.trim();}
function num(v,min,max,label){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid '+label+'.');return v;}
function year(v){if(!Number.isInteger(v)||v<1960||v>2100)throw Error('Invalid reference year.');return v;}
function url(v){const u=new URL(str(v,'source URL',500));if(u.protocol!=='https:'||u.username||u.password)throw Error('Use an HTTPS source URL without credentials.');return u.href;}
function timestamp(v){if(typeof v!=='string'||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw Error('Invalid snapshot timestamp.');return v;}
export function query(kind,p){
 if(kind==='worldbank'){
  const country=str(p.country,'country code',3).toUpperCase();if(!/^[A-Z]{3}$/.test(country))throw Error('Use a three-letter World Bank economy code.');
  const indicator=p.indicator;if(!own(INDICATORS,indicator))throw Error('Unsupported indicator.');const start=year(p.start),end=year(p.end);if(end<start||end-start>40||end>new Date().getUTCFullYear())throw Error('Choose up to 41 historical years.');
  const u=new URL(`https://api.worldbank.org/v2/country/${country}/indicator/${indicator}`);u.search=new URLSearchParams({format:'json',source:'2',date:`${start}:${end}`,per_page:'100'});return {kind,country,indicator,start,end,url:u.href};
 }
 if(kind==='elevation'){
  const latitude=num(p.latitude,-90,90,'latitude'),longitude=num(p.longitude,-180,180,'longitude');const u=new URL('https://api.open-meteo.com/v1/elevation');u.search=new URLSearchParams({latitude:String(latitude),longitude:String(longitude)});return {kind,latitude,longitude,url:u.href};
 }
 throw Error('Unknown data provider.');
}
export function parse(q,raw){
 if(q.kind==='worldbank'){
  if(!Array.isArray(raw)||raw.length!==2||!raw[0]||!Array.isArray(raw[1])||Number(raw[0].pages)!==1)throw Error('Invalid or incomplete World Bank response.');
  const seen=new Map();let name='';for(const r of raw[1]){if(!r||r.countryiso3code!==q.country||r.indicator?.id!==q.indicator||typeof r.date!=='string'||!/^\d{4}$/.test(r.date))throw Error('Unexpected country, indicator or year.');const y=Number(r.date);if(y<q.start||y>q.end||seen.has(y))throw Error('Unexpected or duplicate year.');name=str(r.country?.value,'economy name');let value=r.value;if(value!==null){num(value,-1e12,1e12,'indicator value');if(q.indicator==='EG.ELC.RNEW.ZS')num(value,0,100,'renewable share');if(['EG.USE.ELEC.KH.PC','PA.NUS.FCRF'].includes(q.indicator))num(value,0,1e12,'nonnegative indicator');}seen.set(y,value);}
  const rows=Array.from({length:q.end-q.start+1},(_,i)=>{const y=q.start+i;return {year:y,value:seen.get(y)??null};});return {name:name||q.country,unit:INDICATORS[q.indicator].unit,rows,missing:rows.filter(x=>x.value===null).length};
 }
 if(q.kind==='elevation'){if(!raw||!Array.isArray(raw.elevation)||raw.elevation.length!==1)throw Error('Invalid elevation response.');return {value:num(raw.elevation[0],-500,9000,'elevation'),unit:'m',latitude:q.latitude,longitude:q.longitude};}
 throw Error('Unknown data provider.');
}
export function manual(p){
 if(!own(PARAMETERS,p.parameter))throw Error('Unknown parameter.');const parameter=p.parameter;const unit=p.unit;if(!PARAMETERS[parameter].units.includes(unit))throw Error('Incompatible parameter unit.');
 const currency=parameter==='co2'?null:str(p.currency,'currency',3).toUpperCase();if(currency!==null&&!/^[A-Z]{3}$/.test(currency))throw Error('Use a three-letter currency code.');
 return {parameter,unit,currency,value:num(p.value,0,1e9,'parameter value'),year:year(p.year),region:str(p.region,'geographic scope'),basis:str(p.basis,'technology/scenario or emissions boundary',250),sourceTitle:str(p.sourceTitle,'source title'),sourceUrl:url(p.sourceUrl),locator:str(p.locator,'table/row/page or record ID',200)};
}
const encode=x=>new TextEncoder().encode(JSON.stringify(x));
async function hash(payload){const bytes=encode(payload);if(bytes.length>MAX_BYTES)throw Error('Snapshot exceeds 1 MiB.');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function makeSnapshot(kind,p,raw,at=new Date().toISOString(),acquisition=kind==='manual'?'user-transcribed':'api-response'){
 timestamp(at);if(!(kind==='manual'?acquisition==='user-transcribed':['api-response','local-file'].includes(acquisition)))throw Error('Invalid acquisition method.');let payload;if(kind==='manual')payload={format:FORMAT,kind,acquisition,retrievedAt:at,record:manual(p)};else{const q=query(kind,p);parse(q,raw);payload={format:FORMAT,kind,acquisition,retrievedAt:at,query:q,raw};}return {payload,sha256:await hash(payload)};
}
export async function validateSnapshot(s){if(!s||!s.payload||s.payload.format!==FORMAT||typeof s.sha256!=='string'||await hash(s.payload)!==s.sha256)throw Error('Snapshot checksum mismatch or unsupported format.');const p=s.payload;timestamp(p.retrievedAt);const rebuilt=await makeSnapshot(p.kind,p.kind==='manual'?p.record:p.query,p.raw,p.retrievedAt,p.acquisition);if(rebuilt.sha256!==s.sha256)throw Error('Unexpected or noncanonical snapshot fields.');return rebuilt;}
export function summary(s){const p=s.payload;return p.kind==='manual'?p.record:parse(query(p.kind,p.query),p.raw);}
export async function retrieve(kind,p,{fetcher=fetch,signal,stallMs=65000}={}){
 const q=query(kind,p),ctl=new AbortController();let timer,reader;const cancel=()=>ctl.abort(signal?.reason);signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ctl.abort(Error('Data request stalled.')),stallMs);};
 try{arm();const response=await fetcher(q.url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});if(!response.ok)throw Error('Data provider HTTP '+response.status+'.');if(!response.body)throw Error('Empty data response.');reader=response.body.getReader();let total=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});while(true){arm();const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BYTES)throw Error('Data response exceeds 1 MiB.');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return await makeSnapshot(kind,q,JSON.parse(text));}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);if(reader){void reader.cancel().catch(()=>{});reader.releaseLock();}}
}
// Apply three explicitly selected assumptions only, in a common currency, base year and geographic scope.
export function costSet(snapshots){const m={};for(const s of snapshots){if(!s||s.payload.kind!=='manual')throw Error('Only referenced cost assumptions can be applied.');const r=manual(s.payload.record);if(r.parameter==='co2'||own(m,r.parameter))throw Error('Select one PV, one wind and one battery record.');m[r.parameter]={r,sha:s.sha256};}if(!m.pv||!m.wind||!m.battery)throw Error('Select one PV, one wind and one battery record.');const a=m.pv.r;for(const {r} of Object.values(m))if(r.currency!==a.currency||r.year!==a.year||r.region!==a.region)throw Error('Cost records must share currency, reference year and geographic scope.');const converted=k=>{const {r}=m[k];return num(r.value*(r.unit.endsWith('/kW')||r.unit.endsWith('/kWh')?1000:1),0,1e9,'converted cost');};return {solarCost:converted('pv'),windCost:converted('wind'),batteryCost:converted('battery'),currency:a.currency,reference:`User-confirmed source assumptions (${a.currency}, ${a.year}, ${a.region}); snapshot SHA-256: PV ${m.pv.sha}; wind ${m.wind.sha}; battery ${m.battery.sha}. Export Data Hub snapshots for full citations. No currency or inflation conversion.`};}
