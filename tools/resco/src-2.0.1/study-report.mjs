// Cross-module research record. No computation or data transfer; all sections retain their own context.
import { RELEASE, SCHEMA } from './project.mjs';
const encoder=new TextEncoder();
const LIMIT=64*1024*1024;
const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))),n=>n.toString(16).padStart(2,'0')).join('');
const clone=value=>JSON.parse(JSON.stringify(value));
const finite=x=>Number.isFinite(x)?x:null;
export function reportSummary({project,network,finance,research,risk,registry}){
 const e=research?.energy?.result, i=research?.impact?.result, r=risk?.result;
 return [
  {id:'network',title:'Supply network',status:network?.status??'not_run',scope:'Current network project',metrics:{objective:finite(network?.objective),cost:finite(network?.metrics?.cost),gap:finite(network?.gap),currency:project?.settings?.currency??null}},
  {id:'finance',title:'Economic analysis',status:finance?.error?'error':finance?.value?'calculated':'not_run',scope:'Current network cash-flow inputs; not automatically derived from dispatch',metrics:{npv:finite(finance?.value?.npv),irr:finite(finance?.value?.irr),currency:project?.settings?.currency??null}},
  {id:'energy',title:'Energy study',status:e?.status??'not_run',scope:'Independent energy editor; not necessarily current network',metrics:{objective:finite(e?.objective),gap:finite(e?.gap),currency:e?.data?.currency??null,periods:e?.data?.periods?.length??null}},
  {id:'impact',title:'Environmental screening',status:i?'calculated':'not_run',scope:'Independent inventory; screening, not certified LCA',metrics:{kgCO2e:finite(i?.totals?.co2e)}},
  {id:'risk',title:'Risk study',status:r?(r.type==='network'?(r.complete?'analysis_complete':'analysis_partial'):'calculated'):'not_run',scope:r?.type==='finance'?'Independent financial assumptions': 'Network scenarios; conditional costs exclude nonoptimal outcomes',metrics:{type:r?.type??null,samples:r?.rows?.length??null}},
  {id:'registry',title:'Data register',status:registry?.length?'available':'empty',scope:'Available records, not proof of use in a model',metrics:{records:registry?.length??0}}
 ];
}
export async function buildReport(context,{includeInputs=false,includeRegistry=false,createdAt=new Date().toISOString()}={}){
 // Snapshot synchronously before the first await; no stale mixing while hashing.
 const sections=reportSummary(context);
 const raw=clone({format:'resco-research-record-v1',release:RELEASE,schema:SCHEMA,solver:'HiGHS 1.16.0',createdAt,sections,
  limitations:['Sections are separate studies unless the researcher establishes their linkage.','The existence of a source record does not establish its use in a model.','Nonoptimal or missing results are not zero.','No certification of industrial feasibility or life-cycle assessment.'],
  ...(includeInputs?{reproduction:{networkProject:context.project,networkAnalysis:context.network,finance:context.finance,research:context.research,risk:context.risk}}:{}),
  ...(includeRegistry?{dataRegister:context.registry??[]}:{} )});
 const encoded=JSON.stringify(raw);if(encoder.encode(encoded).byteLength>LIMIT)throw Error('Report exceeds 64 MiB; export individual studies instead.');
 return {...raw,sha256:await digest(encoded)};
}
export async function verifyReport(record){const {sha256,...body}=record??{};return body.format==='resco-research-record-v1'&&typeof sha256==='string'&&sha256===await digest(JSON.stringify(body));}
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function reportHtml(record){
 const sections=record.sections.map(s=>`<section><h2>${esc(s.title)}</h2><p>Status: <strong>${esc(s.status)}</strong></p><p>${esc(s.scope)}</p><table><tbody>${Object.entries(s.metrics).map(([k,v])=>`<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>`).join('');
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>RESCO research record</title><style>body{max-width:940px;margin:32px auto;padding:0 20px;font:15px/1.6 system-ui;color:#19332c}h1,h2{line-height:1.2}h2{font-size:19px}section{border-top:1px solid #b6cec4;padding:12px 0;break-inside:avoid}table{border-collapse:collapse;width:100%}th,td{text-align:left;border-bottom:1px solid #d3e1db;padding:6px;overflow-wrap:anywhere}th{width:45%}code{overflow-wrap:anywhere} @media print{body{margin:0;padding:0}}</style></head><body><h1>RESCO Studio ${esc(record.release)}</h1><p>Research record · ${esc(record.createdAt)}</p><p>Solver: ${esc(record.solver)}. Integrity hash of the accompanying JSON record: <code>${esc(record.sha256)}</code></p>${sections}<h2>Limitations</h2><ul>${record.limitations.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p>Raw inputs and complete results, if explicitly selected, are in the JSON export, not in this printable summary.</p></body></html>`;
}
