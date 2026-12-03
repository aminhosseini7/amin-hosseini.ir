(() => {
  'use strict';
  const q = s => document.querySelector(s), fa = document.documentElement.lang === 'fa';
  document.documentElement.classList.add('js');
  try { const t = localStorage.getItem('ah-theme'); if (['light','dark'].includes(t)) document.documentElement.dataset.theme = t; } catch (_) {}
  const theme = q('#theme');
  function updateTheme(){ if(!theme)return; const dark=document.documentElement.dataset.theme==='dark';theme.textContent=dark?'☀':'☾';theme.setAttribute('aria-pressed',String(dark)); }
  updateTheme();theme?.addEventListener('click',()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('ah-theme',t);}catch(_){}updateTheme();});
  const menu=q('#menu'),nav=q('#nav');
  function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false');}
  menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){closeMenu();menu.focus();}});
  document.addEventListener('click',e=>{if(nav?.classList.contains('open')&&!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});
  const search=q('#pub-search'),filter=q('#pub-filter'),filters=q('#filters');
  if(filters)filters.hidden=false;
  function apply(){const text=(search?.value||'').trim().toLowerCase(),type=filter?.value||'all';let n=0;document.querySelectorAll('[data-publication]').forEach(x=>{x.hidden=!(x.textContent.toLowerCase().includes(text)&&(type==='all'||x.dataset.publication===type));if(!x.hidden)n++;});if(q('#pub-count'))q('#pub-count').textContent=String(n);if(q('#empty'))q('#empty').hidden=n!==0;}
  search?.addEventListener('input',apply);filter?.addEventListener('change',apply);if(search)apply();
  document.querySelectorAll('[data-cite-copy]').forEach(button=>button.addEventListener('click',async()=>{const v=document.getElementById(button.dataset.citeCopy)?.textContent.trim(),status=q('#copy-status');if(!v)return;let ok=false;try{await navigator.clipboard.writeText(v);ok=true;}catch(_){const field=document.createElement('textarea');field.value=v;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();try{ok=document.execCommand('copy');}catch(_){}field.remove();button.focus();}if(status)status.textContent=ok?(fa?'کپی شد.':'Copied.'):(fa?'متن را به‌صورت دستی کپی کنید.':'Select and copy the citation manually.');}));
  const demo=q('#demo');if(demo){const sets={production:{values:[78,64,91,55],unit:'%',label:fa?'نرخ تحقق تولید':'Production attainment',max:100},waste:{values:[3.1,5.2,2.4,4.6],unit:'%',label:fa?'نرخ ضایعات':'Waste rate',max:100},downtime:{values:[18,11,24,15],unit:' h',label:fa?'ساعات توقف':'Downtime hours',max:24}};function render(mode){const s=sets[mode];demo.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));demo.querySelector('#demo-label').textContent=s.label;demo.querySelectorAll('.barline').forEach((row,i)=>{row.querySelector('i').style.width=(s.values[i]/s.max*100)+'%';row.querySelector('strong').textContent=s.values[i]+s.unit;});}demo.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>render(b.dataset.mode)));render('production');}
})();
