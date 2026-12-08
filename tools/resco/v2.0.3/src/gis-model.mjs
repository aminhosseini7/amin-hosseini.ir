import { normalizeProject, routeDistance, indexed } from './project.mjs';
export const W=720,H=360;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const hasCoords=n=>Number.isFinite(n?.lat)&&Number.isFinite(n?.lon)&&Math.abs(n.lat)<=90&&Math.abs(n.lon)<=180;
export function coordinate(lat,lon){
 if(![lat,lon].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Latitude must be −90…90 and longitude −180…180.');
 return {lat:Math.round(lat*1e6)/1e6,lon:Math.round(lon*1e6)/1e6};
}
export function viewport(lon=0,lat=0,zoom=1){
 if(![lon,lat,zoom].every(Number.isFinite))throw Error('Invalid viewport.');
 const z=clamp(zoom,1,256);return {lon:clamp(lon,-180+180/z,180-180/z),lat:clamp(lat,-90+90/z,90-90/z),zoom:z};
}
export function fit(nodes){
 const ns=nodes.filter(hasCoords);if(!ns.length)return viewport();
 let x=ns.map(n=>n.lon),y=ns.map(n=>n.lat);const a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);
 if(b-a>180)return viewport(); // do not crop dateline-crossing networks
 return viewport((a+b)/2,(c+d)/2,Math.min(64,300/Math.max(2,b-a),150/Math.max(2,d-c)));
}
export const projectPoint=(p,v)=>({x:W/2+(p.lon-v.lon)*2*v.zoom,y:H/2-(p.lat-v.lat)*2*v.zoom});
export function inversePoint(x,y,v){if(![x,y].every(Number.isFinite))throw Error('Invalid map position.');return coordinate(clamp(v.lat-(y-H/2)/(2*v.zoom),-90,90),clamp(v.lon+(x-W/2)/(2*v.zoom),-180,180));}
// Display-only straight segments, split at antimeridian. Actual distances use project.routeDistance.
export function routeSegments(a,b){
 if(!hasCoords(a)||!hasCoords(b))return [];
 let delta=b.lon-a.lon;if(Math.abs(delta)<=180)return [[a,b]];
 const end=b.lon+(delta>0?-360:360),edge=delta>0?-180:180,den=end-a.lon;
 if(!den)return [[a,{lat:b.lat,lon:edge}],[{lat:a.lat,lon:-edge},b]];
 const y=a.lat+(b.lat-a.lat)*(edge-a.lon)/den;
 return [[a,{lat:y,lon:edge}],[{lat:y,lon:-edge},b]];
}
export function moveNode(p,id,lat,lon){
 const point=coordinate(lat,lon);if(p.nodes.filter(n=>n.id===id).length!==1)throw Error('Select a unique existing node.');
 return normalizeProject({...p,nodes:p.nodes.map(n=>n.id===id?{...n,...point}:n)});
}
export function distanceChanges(before,after,id){
 const a=indexed(before).nodes,b=indexed(after).nodes;
 return before.routes.filter(r=>r.from===id||r.to===id).map(r=>({id:r.id,product:r.product,old:routeDistance(r,a),next:routeDistance(r,b)}));
}
export function addMapRoute(p,{id,from,to,product,capacity,cost,costPerKm}){
 if(p.routes.some(r=>r.id===id))throw Error('Route ID already exists.');
 if(p.routes.some(r=>r.from===from&&r.to===to&&r.product===product&&r.mode.trim().toLowerCase()==='road'))throw Error('A road route for these endpoints and product already exists.');
 if(from===to||p.nodes.filter(n=>n.id===from).length!==1||p.nodes.filter(n=>n.id===to).length!==1||p.products.filter(n=>n.id===product).length!==1)throw Error('Select two distinct existing nodes and a product.');
 if(![capacity,cost,costPerKm].every(Number.isFinite)||capacity<=0||cost<0||costPerKm<0)throw Error('Enter positive capacity and nonnegative costs.');
 if(costPerKm>0&&![from,to].every(id=>hasCoords(p.nodes.find(n=>n.id===id))))throw Error('Distance-dependent costs need both geographic coordinates.');
 return normalizeProject({...p,routes:[...p.routes,{id,from,to,product,capacity,cost,costPerKm,distanceBasis:'Geographic',enabled:true,mode:'Road'}]});
}
export function flowRecords(solution,scenario,period,product,routes){
 const s=solution?.scenarios?.find(x=>(x.id??'')===scenario)??solution?.scenarios?.[0];
 const ids=new Set(routes.filter(r=>r.product===product).map(r=>r.id));
 return new Map((s?.operations??[]).filter(x=>x.kind==='flow'&&x.period===period&&ids.has(x.record)&&Number.isFinite(x.quantity)&&x.quantity>=0).map(x=>[x.record,x]));
}
