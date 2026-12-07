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

/* V4.3: first-paint previews, one visible image transfer at a time. */
(() => {
  'use strict';
  const images = Array.from(document.querySelectorAll('img[data-lite]'));
  if (!images.length) return;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const constrained = () => !!(connection && (connection.saveData || /^(slow-2g|2g)$/.test(connection.effectiveType || '')));
  const visible = new Set();
  let running = false, slow = false;
  function load(url, timeout) {
    return new Promise(resolve => {
      const image = new Image();
      let timer, settled = false;
      const finish = ok => {
        if (settled) return;
        settled = true; clearTimeout(timer); image.onload = image.onerror = null;
        if (!ok) image.removeAttribute('src');
        resolve(ok);
      };
      image.decoding = 'async'; image.fetchPriority = 'low';
      image.onload = () => finish(true); image.onerror = () => finish(false);
      timer = setTimeout(() => finish(false), timeout);
      image.src = url;
    });
  }
  async function pump() {
    if (running || constrained() || document.hidden) return;
    const target = images.find(i => visible.has(i) && i.dataset.imageState === 'preview');
    if (!target) return;
    running = true; target.dataset.imageState = 'loading';
    const start = performance.now();
    const ok = await load(target.dataset.lite, 25000);
    const elapsed = performance.now() - start;
    if (ok) { target.src = target.dataset.lite; target.dataset.imageState = 'light'; }
    else { target.dataset.imageState = 'unavailable'; }
    const rate = Number(target.dataset.liteBytes) / Math.max(elapsed, 1) * 1000;
    if (!ok || elapsed > 1800) slow = true;
    // A full-size image is automatic ONLY after a genuinely quick light transfer.
    // On weak connections the lightweight image remains; full-quality link is optional.
    if (ok && !slow && rate >= 55000 && elapsed < 1000 && !constrained() && !document.hidden && visible.has(target)
        && target.clientWidth * Math.min(devicePixelRatio || 1, 2) > (target.closest('.hero-portrait') ? 384 : 560)) {
      if (await load(target.dataset.full, 12000)) { target.src = target.dataset.full; target.dataset.imageState = 'full'; }
      else slow = true;
    }
    running = false; pump();
  }
  function begin() {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const e of entries) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); }
        pump();
      }, { rootMargin: '0px', threshold: 0.01 });
      images.forEach(i => observer.observe(i));
    } else {
      const check = () => { images.forEach(i => {const r=i.getBoundingClientRect(); if(r.bottom>0&&r.top<innerHeight)visible.add(i);else visible.delete(i);});pump(); };
      addEventListener('scroll', check, {passive:true}); addEventListener('resize',check); check();
    }
    document.addEventListener('visibilitychange',pump);
    connection?.addEventListener?.('change',pump);
  }
  // Two animation frames give text and embedded previews the first paint.
  requestAnimationFrame(() => requestAnimationFrame(begin));
})();
