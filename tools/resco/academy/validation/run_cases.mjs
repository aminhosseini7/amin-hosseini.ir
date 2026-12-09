// Run with Node 22: node validation/run_cases.mjs /absolute/path/to/resco-studio/tools/resco/v2.0.4/src
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const base=pathToFileURL(resolve(process.argv[2])+'/').href;
const {loadEngine,analyze}=await import(base+'optimizer.mjs');
const {solveEnergy}=await import(base+'energy-model.mjs');
const h=await loadEngine(()=>{},new Uint8Array(await readFile(new URL('vendor/highs.wasm',base))));
const cases=[['benchmark',{},260],['biomass',{},36771.30066146419],['ethanol',{},45027.045293149364],['saf',{},515469.3871872135],['investment',{},205],['uncertainty',{mode:'stochastic'},200],['uncertainty',{mode:'robust'},260],['multistage',{mode:'multistage'},262.5],['budgeted',{mode:'budgeted'},300],['energy/solar-battery',{},223.45679012345676],['energy/wind-line',{},100],['energy/hydrogen',{},144],['energy/ammonia',{},361.97062802545076],['energy/canberra',{},1391378.1470847272]];
const results=[];
for(const [id,settings,expected] of cases){const p=JSON.parse(await readFile(new URL('../cases/'+id+'.json',import.meta.url)));const r=id.startsWith('energy/')?solveEnergy(h,p):await analyze(h,p,settings);assert.equal(r.status,'optimal',id);assert.ok(Math.abs(r.objective-expected)<=0.001,id);results.push({id,settings,status:r.status,objective:r.objective,expected,gap:r.gap??null,currency:p.currency??p.settings.currency});}
const p=JSON.parse(await readFile(new URL('../cases/pareto.json',import.meta.url)));const r=await analyze(h,p,{mode:'pareto'});assert.equal(r.status,'analysis_complete');const points=r.points.map(x=>[x.cost,x.emissions]);assert.deepEqual(points,[[300,80],[260,480]]);results.push({id:'pareto',settings:{mode:'pareto'},status:r.status,points});console.log(JSON.stringify(results,null,2));
