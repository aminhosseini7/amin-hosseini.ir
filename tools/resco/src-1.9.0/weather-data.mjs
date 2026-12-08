// Fixed external endpoint; no project data, credentials or arbitrary URLs are sent.
export const WEATHER_ENDPOINT = 'https://archive-api.open-meteo.com/v1/archive';
export const WEATHER_MAX_BYTES = 2 * 1024 * 1024;
const DAY=86400000, HOUR=3600000;
const iso = ms => new Date(ms).toISOString().slice(0,16);
function day(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('Use dates YYYY-MM-DD.');
  const ms=Date.parse(value+'T00:00:00Z');
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10)!==value) throw Error('Invalid calendar date.');
  return ms;
}
const bounded=(v,min,max,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid '+label+'.');return v;};
export function weatherQuery({latitude,longitude,start,end}) {
  bounded(latitude,-90,90,'latitude');bounded(longitude,-180,180,'longitude');
  const from=day(start), to=day(end), count=(to-from)/HOUR+24;
  if(count<24||count>8784||from<Date.UTC(1940,0,1)||to+DAY>Date.now())throw Error('Choose a completed historical period of 1–366 days, from 1940 onward.');
  // Radiation is the preceding-hour mean, wind is instantaneous. Fetch one extra day to align hours.
  const url=new URL(WEATHER_ENDPOINT);url.search=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),start_date:start,end_date:new Date(to+DAY).toISOString().slice(0,10),hourly:'shortwave_radiation,wind_speed_100m',wind_speed_unit:'ms',timezone:'GMT',models:'era5'});
  return {url:url.href,from,count,start,end,latitude,longitude};
}
export function parseWeather(raw, query) {
  if(raw?.error||!raw||raw.utc_offset_seconds!==0||!raw.hourly||raw.hourly_units?.shortwave_radiation!=='W/m²'||raw.hourly_units?.wind_speed_100m!=='m/s')throw Error('Weather response is missing UTC data or expected units.');
  const h=raw.hourly, n=query.count+24;
  for(const k of ['time','shortwave_radiation','wind_speed_100m'])if(!Array.isArray(h[k])||h[k].length!==n)throw Error('Incomplete weather series: '+k);
  for(let i=0;i<n;i++)if(h.time[i]!==iso(query.from+i*HOUR))throw Error('Weather timestamps are missing, duplicated or out of order.');
  const ghi=[], wind=[], times=[];
  for(let i=0;i<query.count;i++){
    ghi.push(bounded(h.shortwave_radiation[i+1],0,1500,'hourly irradiance (missing or out of range)'));
    wind.push(bounded(h.wind_speed_100m[i],0,100,'hourly wind (missing or out of range)'));
    times.push(h.time[i]);
  }
  return {times,ghi,wind,gridLatitude:bounded(raw.latitude,-90,90,'response latitude'),gridLongitude:bounded(raw.longitude,-180,180,'response longitude')};
}
export async function fetchWeather(query, {fetcher=fetch, signal, stallMs=120000}={}) {
  const ctl=new AbortController();let timer,reader;const stop=()=>ctl.abort(signal?.reason);signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ctl.abort(Error('Weather download stalled.')),stallMs);};
  try{
    // Rebuild query so a caller cannot substitute a different origin.
    const checked=weatherQuery(query);arm();const res=await fetcher(checked.url,{signal:ctl.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('Weather service HTTP '+res.status+'.');
    if(!res.body)throw Error('Weather response is empty.');
    reader=res.body.getReader();const decoder=new TextDecoder();let text='',size=0;
    while(true){arm();const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>WEATHER_MAX_BYTES)throw Error('Weather response exceeds 2 MiB.');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();
    const raw=JSON.parse(text);const profile=parseWeather(raw,checked);
    return {query:checked,profile,raw,retrievedAt:new Date().toISOString()};
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);if(reader){void reader.cancel().catch(()=>{});reader.releaseLock();}}
}
export function weatherStudy(bundle,{demand,solarCost,windCost,batteryCost,currency='CU'}) {
  const q=weatherQuery(bundle.query), p=parseWeather(bundle.raw,q);
  for(const [v,label] of [[demand,'hourly demand MWh'],[solarCost,'PV cost'],[windCost,'wind cost'],[batteryCost,'battery cost']])bounded(v,0,1e9,label);
  if(demand<=0||demand>1000)throw Error('Hourly demand must be above zero and at most 1000 MWh.');
  const t=p.times.map(x=>({id:'T'+x.replace(/[-:T]/g,''),hours:1}));
  return {format:'resco-energy-1',name:'Historical weather screening '+q.start+' to '+q.end,currency,classification:'Public weather and illustrative system',source:`Open-Meteo ERA5 (CC BY 4.0); ${q.url}; UTC, GHI preceding-hour mean shifted to period start, wind at 100 m sampled at start. Grid ${p.gridLatitude},${p.gridLongitude}; retrieved ${bundle.retrievedAt}. Demand and costs are user assumptions; PV PR 0.8, wind curve 3/12/25 m/s, battery 94% each direction, 0.02% hourly loss, max capacities and rates illustrative. Not an industrial feasibility study.`,periods:t,buses:[{id:'Bus',electricity:t.map(()=>demand)}],generators:[{id:'PV',bus:'Bus',kind:'solar',irradiance:p.ghi,performanceRatio:.8,maxNew:Math.min(1e6,demand*30),capex:solarCost},{id:'Wind',bus:'Bus',kind:'wind',windSpeed:p.wind,cutIn:3,rated:12,cutOut:25,maxNew:Math.min(1e6,demand*30),capex:windCost}],stores:[{id:'Battery',bus:'Bus',carrier:'electricity',maxNew:Math.min(1e6,demand*72),chargeRate:demand*10,dischargeRate:demand*10,etaIn:.94,etaOut:.94,lossPerHour:.0002,initial:0,terminal:0,capex:batteryCost}]};
}
