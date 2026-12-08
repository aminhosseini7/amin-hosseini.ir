import { LAND } from './world-land.mjs';
import { W,H,hasCoords,viewport,fit,projectPoint,inversePoint,routeSegments,moveNode,distanceChanges,addMapRoute,flowRecords,coordinate } from './gis-model.mjs';
import { indexed,routeDistance } from './project.mjs';
import { element as e,svgEl,button,selectField,tableView,fmt } from './ui.mjs';
import { language } from './i18n.mjs';
const tr=(en,fa)=>language()==='fa'?fa:en;
const num=x=>{if(!String(x??'').trim())throw Error('Enter all required numeric fields.');const n=Number(x);if(!Number.isFinite(n))throw Error('Invalid number.');return n;};
export function gisView(p,solution,map,{busy,redraw,commit,inspect,sendLocation,notice}){
 const s=map.gis??=( {view:fit(p.nodes),node:'',product:'',period:'',scenario:'',draft:null,place:false,from:'',to:'',routeProduct:'',routeId:'',capacity:'',cost:'',costPerKm:'0',error:''} );
 const nodes=indexed(p).nodes,products=indexed(p).products;
 if(!nodes.has(s.node)){s.node=p.nodes[0]?.id??'';s.draft=null;s.manual=null;s.place=false;}
 if(!products.has(s.product))s.product=p.products[0]?.id??'';
 if(!p.periods.some(x=>x.id===s.period))s.period=p.periods[0]?.id??'';
 const cases=solution?.scenarios??[];if(!cases.some(x=>(x.id??'')===s.scenario))s.scenario=cases[0]?.id??'';
 const selected=nodes.get(s.node),v=s.view;
 const routeList=p.routes.filter(r=>r.product===s.product);
 const flows=flowRecords(solution,s.scenario,s.period,s.product,p.routes);
 const show=p.nodes.filter(hasCoords).filter(n=>{const {x,y}=projectPoint(n,v);return x>=0&&x<=W&&y>=0&&y<=H;});
 const shown=[...show.filter(n=>n.id===s.node),...show.filter(n=>n.id!==s.node)].slice(0,200);
 const shownIds=new Set(shown.map(n=>n.id));
 const visibleRoutes=routeList.filter(r=>hasCoords(nodes.get(r.from))&&hasCoords(nodes.get(r.to))&&(shownIds.has(r.from)||shownIds.has(r.to))).slice(0,350);
 const max=Math.max(1,...visibleRoutes.map(r=>flows.get(r.id)?.quantity??0));
 const change=(k,x)=>{s[k]=x;redraw();};
 const selectNode=id=>{s.node=id;s.draft=null;s.manual=null;s.place=false;s.error='';redraw();};
 const act=fn=>{try{fn();}catch(err){s.error=err.message;redraw();}};
 const svg=svgEl('svg',{id:'gis-map',viewBox:`0 0 ${W} ${H}`,class:'gis-map',role:'group','aria-label':tr('Geographic network map','نقشه جغرافیایی شبکه')});
 const clip=svgEl('clipPath',{id:'gis-clip'});clip.append(svgEl('rect',{width:W,height:H}));const defs=svgEl('defs');defs.append(clip);svg.append(defs);
 const layer=svgEl('g',{'clip-path':'url(#gis-clip)'});svg.append(layer);
 layer.append(svgEl('rect',{width:W,height:H,class:'gis-water'}));
 const base=svgEl('g',{transform:`translate(${W/2-v.lon*2*v.zoom} ${H/2+v.lat*2*v.zoom}) scale(${2*v.zoom})`});
 base.append(svgEl('path',{d:LAND,class:'gis-land','fill-rule':'evenodd'}));layer.append(base);
 const step=v.zoom<4?30:v.zoom<16?10:v.zoom<64?2:0.5;
 for(let lon=Math.ceil((v.lon-180/v.zoom)/step)*step;lon<=v.lon+180/v.zoom+1e-7;lon+=step){const x=projectPoint({lon,lat:0},v).x;layer.append(svgEl('line',{x1:x,y1:0,x2:x,y2:H,class:'gis-grid'}),svgEl('text',{x:x+3,y:12,class:'gis-label'},`${lon}°`));}
 for(let lat=Math.ceil((v.lat-90/v.zoom)/step)*step;lat<=v.lat+90/v.zoom+1e-7;lat+=step){const y=projectPoint({lat,lon:0},v).y;layer.append(svgEl('line',{x1:0,y1:y,x2:W,y2:y,class:'gis-grid'}),svgEl('text',{x:3,y:y-3,class:'gis-label'},`${lat}°`));}
 const attach=(g,label,fn)=>{g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',label);g.append(svgEl('title',{},label));g.addEventListener('click',ev=>{ev.stopPropagation?.();fn();});g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();fn();}});};
 for(const r of visibleRoutes){const q=flows.get(r.id),active=(q?.quantity??0)>1e-8;const g=svgEl('g',{class:'gis-link'});for(const [a,b] of routeSegments(nodes.get(r.from),nodes.get(r.to))){const u=projectPoint(a,v),w=projectPoint(b,v);const d=`M${u.x},${u.y}L${w.x},${w.y}`;g.append(svgEl('path',{d,class:`gis-route ${active?'gis-active':!r.enabled||solution?'gis-inactive':''}`,'stroke-width':active?2+5*q.quantity/max:1.5}),svgEl('path',{d,class:'gis-hit'}));if(Math.hypot(w.x-u.x,w.y-u.y)>22){const angle=Math.atan2(w.y-u.y,w.x-u.x)*180/Math.PI;g.append(svgEl('path',{d:'M-5,-3 L0,0 L-5,3',transform:`translate(${(u.x+w.x)/2} ${(u.y+w.y)/2}) rotate(${angle})`,class:'gis-arrow'}));}}
 const d=routeDistance(r,nodes);attach(g,`${r.id} · ${fmt(d.km)} km · ${d.basis}${q?` · ${fmt(q.quantity)} ${products.get(r.product)?.unit??''}`:''}`,()=>inspect('routes',r.id));layer.append(g);}
 let drag=null,ignoreClick=false;
 function point(ev){const matrix=svg.getScreenCTM?.();if(matrix&&svg.createSVGPoint){const pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;const q=pt.matrixTransform(matrix.inverse());return inversePoint(q.x,q.y,v);}const b=svg.getBoundingClientRect();if(!b.width||!b.height)throw Error('Map is not visible.');return inversePoint((ev.clientX-b.left)*W/b.width,(ev.clientY-b.top)*H/b.height,v);}
 function preview(pt){const q=projectPoint(pt,v);ghost.setAttribute('cx',q.x);ghost.setAttribute('cy',q.y);ghost.setAttribute('visibility','visible');}
 const ghost=svgEl('circle',{r:10,class:'gis-ghost',visibility:'hidden','pointer-events':'none'});
 for(const n of shown){const q=projectPoint(n,v);const g=svgEl('g',{class:`gis-node ${n.id===s.node?'gis-selected':''}`,transform:`translate(${q.x} ${q.y})`});g.append(svgEl('circle',{r:n.id===s.node?7:5,class:'gis-pin'}),svgEl('text',{x:9,y:-8,class:'gis-node-label'},n.name.slice(0,22)));attach(g,`${n.name} · ${n.kind} · ${n.lat}, ${n.lon}`,()=>{if(!ignoreClick)selectNode(n.id);});g.addEventListener('pointerdown',ev=>{if(busy||!s.place||n.id!==s.node||ev.button!==0)return;ev.preventDefault();ev.stopPropagation();drag={id:ev.pointerId};svg.setPointerCapture?.(ev.pointerId);preview(point(ev));});layer.append(g);}
 layer.append(ghost);if(s.draft)preview(s.draft);
 svg.addEventListener('pointermove',ev=>{if(drag?.id===ev.pointerId)preview(point(ev));});
 svg.addEventListener('pointerup',ev=>{if(drag?.id!==ev.pointerId)return;drag=null;ignoreClick=true;svg.releasePointerCapture?.(ev.pointerId);s.draft=point(ev);s.manual=null;s.place=false;redraw();});
 svg.addEventListener('pointercancel',()=>{drag=null;redraw();});
 svg.addEventListener('click',ev=>{if(busy||!s.place||!selected||ignoreClick)return;act(()=>{s.draft=point(ev);s.manual=null;s.place=false;redraw();});});
 const nodeOpts=[['',tr('Select node','انتخاب گره')],...p.nodes.map(n=>[n.id,`${n.name} (${n.id})`])];
 const field=(label,value,onInput,type='text',id)=>e('label',{class:'field'},e('span',{},label),e('input',{id,type,value:String(value??''),disabled:busy,onInput:ev=>onInput(ev.target.value)}));
 const draft=s.draft??(hasCoords(selected)?{lat:selected.lat,lon:selected.lon}:null);
 let lat=s.manual?.lat??draft?.lat??'',lon=s.manual?.lon??draft?.lon??'';
 const apply=()=>{if(busy||!selected)return;act(()=>{const next=moveNode(p,selected.id,num(lat),num(lon));const diffs=distanceChanges(p,next,selected.id);const changed=diffs.filter(d=>d.old.km!==d.next.km).length;if(!window.confirm(tr(`Apply coordinates? ${changed} modeled route distances change. Existing solution will be cleared.`,`مختصات اعمال شود؟ ${changed} فاصله مسیر تغییر می‌کند و جواب قبلی پاک می‌شود.`)))return;s.draft=null;s.manual=null;s.place=false;s.error='';commit(next);});};
 const relevant=selected?p.routes.filter(r=>r.from===selected.id||r.to===selected.id):[];
 const candidate=()=>{try{return selected&&s.draft?moveNode(p,selected.id,s.draft.lat,s.draft.lon):null;}catch{return null;}};const next=candidate();const changes=next?new Map(distanceChanges(p,next,selected.id).map(d=>[d.id,d.next.km])):null;
 const moveView=(dx,dy,z=v.zoom)=>change('view',viewport(v.lon+dx*90/v.zoom,v.lat+dy*45/v.zoom,z));
 const makeRoute=()=>{if(busy)return;act(()=>{const next=addMapRoute(p,{id:s.routeId,from:s.from,to:s.to,product:s.routeProduct,capacity:num(s.capacity),cost:num(s.cost),costPerKm:num(s.costPerKm)});if(!window.confirm(tr('Create this directed route? Other route factors default to zero; review in Data Manager.','مسیر جهت‌دار ساخته شود؟ سایر ضرایب صفر هستند؛ در مدیریت داده بررسی کنید.')))return;s.routeId='';s.error='';commit(next);});};
 return e('div',{class:'panel-body gis-body'},e('p',{class:'quiet'},tr('Offline low-resolution land map (Natural Earth). Plate carrée; not a road map or survey. Lines show network connections, not road paths. No map tiles or location requests.','نقشه آفلاین کم‌تفکیک خشکی‌ها (Natural Earth). خطوط مسیر واقعی جاده نیستند. بدون دریافت کاشی نقشه یا ارسال موقعیت.')),
 e('div',{class:'gis-toolbar'},button(tr('World','جهان'),()=>change('view',viewport())),button(tr('Fit nodes','نمایش همه گره‌ها'),()=>change('view',fit(p.nodes))),button('+',()=>moveView(0,0,v.zoom*2),{disabled:v.zoom>=256,title:'Zoom in'}),button('−',()=>moveView(0,0,v.zoom/2),{disabled:v.zoom<=1,title:'Zoom out'}),...[[0,1,'↑'],[-1,0,'←'],[1,0,'→'],[0,-1,'↓']].map(([x,y,l])=>button(l,()=>moveView(x,y),{title:tr('Pan map','جابجایی نقشه')})),button(tr('Center selected','تمرکز بر گره'),()=>hasCoords(selected)&&change('view',viewport(selected.lon,selected.lat,Math.max(v.zoom,16))),{disabled:!hasCoords(selected)})),
 e('div',{class:'network-filters'},selectField(tr('Node','گره'),nodeOpts,s.node,selectNode,'gis-node'),selectField(tr('Product','محصول'),p.products.map(x=>[x.id,x.name]),s.product,x=>change('product',x),'gis-product'),selectField(tr('Period','دوره'),p.periods.map(x=>[x.id,x.name]),s.period,x=>change('period',x),'gis-period'),cases.length>1&&selectField(tr('Scenario','سناریو'),cases.map(x=>[x.id??'',x.name]),s.scenario,x=>change('scenario',x),'gis-scenario')),
 svg,e('p',{class:'quiet',attr:{role:'status'}},`${shown.length}/${p.nodes.length} ${tr('nodes shown','گره نمایان')} · ${p.nodes.filter(n=>!hasCoords(n)).length} ${tr('without coordinates','بدون مختصات')} · ${visibleRoutes.length}/${routeList.length} ${tr('routes shown (limits: 200/350)','مسیر نمایان (سقف ۲۰۰/۳۵۰)')} · ${v.zoom}×`),
 e('p',{class:'quiet'},tr('Blue = enabled before solve; green width = dispatched quantity for selected product/period/scenario; grey = inactive or no positive flow. Hover or select route for details.','آبی = مسیر فعال پیش از حل؛ ضخامت سبز = مقدار ارسال محصول، دوره و سناریوی انتخابی؛ خاکستری = غیرفعال یا بدون جریان مثبت.')),
 selected&&e('div',{class:'gis-editor'},e('h3',{},tr('Edit selected location','ویرایش موقعیت انتخابی')+` · ${selected.id}`),e('p',{class:'quiet'},tr('Enable placement then click map or drag selected marker. Review coordinates and apply explicitly.','جای‌گذاری را فعال کنید؛ روی نقشه کلیک کنید یا نشانگر انتخابی را بکشید. سپس مختصات را تأیید کنید.')),
 e('div',{class:'actions'},button(s.place?tr('Cancel placement','لغو جای‌گذاری'):tr('Place / drag node','جای‌گذاری / کشیدن گره'),()=>change('place',!s.place),{disabled:busy}),button(tr('Discard draft','حذف پیش‌نویس'),()=>{s.draft=null;s.manual=null;s.place=false;redraw();},{disabled:busy||(!s.draft&&!s.manual)}),button(tr('Inspect node','جزئیات گره'),()=>inspect('nodes',selected.id))),
 e('div',{class:'actions'},field(tr('Latitude','عرض جغرافیایی'),lat,x=>{lat=x;s.manual={lat,lon};},'number','gis-lat'),field(tr('Longitude','طول جغرافیایی'),lon,x=>{lon=x;s.manual={lat,lon};},'number','gis-lon'),button(tr('Preview entered coordinates','پیش‌نمایش مختصات واردشده'),()=>act(()=>{s.draft=coordinate(num(lat),num(lon));s.manual=null;redraw();}),{disabled:busy}),button(tr('Apply coordinates','اعمال مختصات'),apply,{disabled:busy,kind:'primary'}),button(tr('Use saved location in Data Hub','استفاده از مختصات ثبت‌شده در مرکز داده'),()=>sendLocation(selected),{disabled:busy||!hasCoords(selected)})),
 e('p',{class:'quiet'},tr('Only geographic distances without overrides are recalculated. Imported road distances and planar coordinates remain unchanged.','فقط فاصله جغرافیایی بدون مقدار جایگزین بازحساب می‌شود. فاصله جاده‌ای واردشده و مختصات صفحه‌ای ثابت می‌مانند.')),
 tableView(['Route','Distance (km)','Basis',tr('Preview km','فاصله پیش‌نمایش')],relevant.slice(0,100).map(r=>{const d=routeDistance(r,nodes);return [r.id,fmt(d.km),d.basis,changes?fmt(changes.get(r.id)):'—'];})),relevant.length>100&&e('p',{},tr('First 100 incident routes shown.','۱۰۰ مسیر متصل اول نمایش داده شده‌اند.'))),
 e('section',{class:'gis-editor'},e('h3',{},tr('Create a directed route','ساخت مسیر جهت‌دار')),e('p',{class:'quiet'},tr('Choose endpoints, product, capacity and costs. Other factors default to zero; review before solving.','مبدأ، مقصد، محصول، ظرفیت و هزینه‌ها را تعیین کنید. سایر ضرایب صفر هستند؛ پیش از حل بررسی کنید.')),
 e('div',{class:'network-filters'},selectField('From',nodeOpts,s.from,x=>change('from',x),'gis-from'),selectField('To',nodeOpts,s.to,x=>change('to',x),'gis-to'),selectField('Product',[['','—'],...p.products.map(x=>[x.id,x.name])],s.routeProduct,x=>change('routeProduct',x),'gis-route-product')),
 e('div',{class:'actions'},button(tr('Selected as origin','گره انتخابی به‌عنوان مبدأ'),()=>change('from',s.node),{disabled:busy||!selected}),button(tr('Selected as destination','گره انتخابی به‌عنوان مقصد'),()=>change('to',s.node),{disabled:busy||!selected})),
 e('div',{class:'actions'},field('Route ID',s.routeId,x=>s.routeId=x,'text','gis-route-id'),field('Capacity',s.capacity,x=>s.capacity=x,'number','gis-capacity'),field('Cost per unit',s.cost,x=>s.cost=x,'number','gis-cost'),field('Cost per unit-km',s.costPerKm,x=>s.costPerKm=x,'number','gis-cost-km'),button(tr('Create route','ساخت مسیر'),makeRoute,{disabled:busy,kind:'primary'}))),
 s.error&&e('p',{class:'alert error',attr:{role:'alert'}},s.error));
}
