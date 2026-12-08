// Physical/financial summaries use only audited results. Never combine MWh and kg.
const sum=(values)=>values.reduce((a,b)=>a+b,0);
export function summarizeEnergy(result) {
  if(!result?.audit?.valid || !Array.isArray(result.rows) || !result.data) return null;
  const p=result.data;
  const demand=Object.fromEntries(['electricity','hydrogen','ammonia'].map(c=>[c,sum(p.buses.flatMap(b=>b[c]))]));
  const generation=result.rows.filter(r=>r.kind==='solar'||r.kind==='wind');
  const generatedMWh=sum(generation.map(r=>r.quantity));const curtailedMWh=sum(generation.map(r=>r.curtailed??0));
  const electricityOnly=p.electrolyzers.length===0&&p.synthesis.length===0&&p.links.every(x=>x.carrier==='electricity')&&p.stores.every(x=>x.carrier==='electricity')&&demand.hydrogen===0&&demand.ammonia===0;
  const hours=sum(p.periods.map(x=>x.hours));
  const annual=p.periods.every(x=>x.hours===1)&&[8760,8784].includes(hours);
  return {hours,demand,generatedMWh,curtailedMWh,curtailmentFraction:generatedMWh+curtailedMWh>0?curtailedMWh/(generatedMWh+curtailedMWh):null,electrolysisWaterKg:sum(result.rows.map(r=>r.waterKg??0)),ammoniaNitrogenKg:sum(result.rows.map(r=>r.nitrogenKg??0)),transferLoss:Object.fromEntries(['electricity','hydrogen','ammonia'].map(c=>[c,sum(result.rows.filter(r=>r.kind==='transfer'&&r.carrier===c).map(r=>r.lost??0))])),electricityOnly,annual,modeledCostPerMWh:electricityOnly&&demand.electricity>0?result.objective/demand.electricity:null};
}
export function annualizedCost(result,{years,discountRate,fixedAnnualOpex}) {
  const s=summarizeEnergy(result);if(!s?.annual||!s.electricityOnly||s.demand.electricity<=0)throw Error('Annualized screening requires an audited full-year electricity-only case.');
  if(!Number.isInteger(years)||years<1||years>100||!Number.isFinite(discountRate)||discountRate<0||discountRate>1||!Number.isFinite(fixedAnnualOpex)||fixedAnnualOpex<0||fixedAnnualOpex>1e12)throw Error('Enter lifetime (1–100 years), discount rate (0–100%) and annual fixed OPEX.');
  if([...result.data.generators,...result.data.stores].some(x=>x.existing>0))throw Error('Annualized screening excludes cases with existing assets: their capital basis is not modeled.');
  const factor=discountRate===0?1/years:discountRate/(-Math.expm1(-years*Math.log1p(discountRate)));
  const annualCapital=result.capital*factor, annualCost=annualCapital+result.operating+fixedAnnualOpex;
  return {years,discountRate,fixedAnnualOpex,annualCapital,annualCost,costPerMWh:annualCost/s.demand.electricity,assumption:'Identical annual dispatch and OPEX, one investment, no replacements, degradation, taxes, salvage, financing schedule or escalation; screening only, not a certified LCOE.'};
}
