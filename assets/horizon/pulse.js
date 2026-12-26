(() => {
  'use strict';
  const fa = document.documentElement.lang === 'fa';
  const t = (en, pe) => fa ? pe : en;
  const locale = fa ? 'fa-IR' : 'en-GB';
  const number = new Intl.NumberFormat(locale);
  const dates = new Intl.DateTimeFormat(locale,{dateStyle:'medium', timeZone:'UTC'});
  const times = new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'});
  const topic = {
    saf:t('Sustainable aviation fuel','سوخت پایدار هوانوردی'),
    efuels:t('Synthetic & e-fuels','سوخت‌های سنتزی و الکتریکی'),
    biogas:t('Biogas & biomethane','بیوگاز و بیومتان'),
    biofuels:t('Biomass & biofuels','زیست‌توده و زیست‌سوخت'),
    hydrogen:t('Hydrogen & ammonia','هیدروژن و آمونیاک')
  };
  const category = {
    industry:t('Industry & projects','صنعت و پروژه‌ها'),
    research:t('Research news','اخبار پژوهشی'),
    technology:t('Technology watch','پایش فناوری'),
    markets:t('Policy & markets','سیاست‌گذاری و بازار'),
    supply:t('Supply chain & logistics','زنجیره تأمین و لجستیک')
  };
  const stage = {
    feedstock:t('Feedstock & sourcing','خوراک و تأمین مواد اولیه'),
    production:t('Production & capacity','تولید و ظرفیت'),
    logistics:t('Logistics & infrastructure','لجستیک و زیرساخت'),
    markets:t('Markets & offtake','بازار و قراردادهای خرید'),
    sustainability:t('Sustainability context','زمینه پایداری')
  };
  const kinds={official:t('Official announcement','اطلاعیه رسمی'),association:t('Industry association','انجمن صنعتی'),trade:t('Trade media','رسانه تخصصی')};
  const scope={network:t('Supply-network relevance','مرتبط با شبکه تأمین'),related:t('Related development','تحول مرتبط')};
  const allowed={
    'eu-energy':['energy.ec.europa.eu','ec.europa.eu','climate.ec.europa.eu','cinea.ec.europa.eu','www.eib.org'],
    'eu-transport':['transport.ec.europa.eu','ec.europa.eu','cinea.ec.europa.eu'],
    'us-doe-bio':['www.energy.gov','energy.gov'],
    'us-doe-h2':['www.energy.gov','energy.gov'],
    'bioenergy-insight':['www.bioenergy-news.com','bioenergy-news.com'],
    'biofuels-intl':['biofuels-news.com','www.biofuels-news.com'],
    'hydrogen-europe':['hydrogeneurope.eu','www.hydrogeneurope.eu'],
    'fuelcellsworks':['fuelcellsworks.com','www.fuelcellsworks.com']
  };
  const page=document.querySelector('#pulse-main');
  const ticker=document.querySelector('#pulse-ticker');
  const clean=s=>String(s).normalize('NFKC').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ');
  const owns=(obj,key)=>Object.hasOwn(obj,key);
  function el(tag,text,css) {
    const n=document.createElement(tag);
    if (text!==undefined) n.textContent=text;
    if (css) n.className=css;
    return n;
  }
  function dateValid(v){return typeof v==='string' && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v));}
  function safeURL(value,key) {
    try {
      const u=new URL(value);
      return owns(allowed,key) && u.protocol==='https:' && !u.username && !u.password && !u.port && allowed[key].includes(u.hostname);
    } catch { return false; }
  }
  function validSource(source,key) {
    return source && typeof source.name==='string' && owns(kinds,source.kind) && safeURL(source.homepage,key)
      && ['ok','unavailable'].includes(source.status);
  }
  function validItem(item,feed) {
    return item && typeof item.id==='string' && typeof item.title==='string' && item.title.length>0 && item.title.length<=320
      && owns(feed.sources,item.source) && validSource(feed.sources[item.source],item.source) && safeURL(item.url,item.source)
      && dateValid(item.published) && Array.isArray(item.topics) && item.topics.length>0 && item.topics.every(x=>owns(topic,x))
      && Array.isArray(item.stages) && item.stages.every(x=>owns(stage,x)) && owns(category,item.category)
      && owns(scope,item.scope) && ['headline','unspecified'].includes(item.pathway);
  }
  function validFeed(feed) {
    return feed && feed.version===1 && dateValid(feed.checked_at) && typeof feed.partial==='boolean'
      && feed.sources && typeof feed.sources==='object' && Array.isArray(feed.items)
      && feed.items.length>0 && feed.items.length<=360 && Object.entries(feed.sources).every(([k,v])=>validSource(v,k))
      && feed.items.every(x=>validItem(x,feed)) && new Set(feed.items.map(x=>x.id)).size===feed.items.length;
  }
  async function load(path, cache='no-cache', timeout=12000) {
    const abort=new AbortController(), timer=setTimeout(()=>abort.abort(),timeout);
    try {
      const res=await fetch(path,{cache,credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal});
      if (!res.ok) throw new Error('Unavailable edition');
      const feed=await res.json();
      if (!validFeed(feed)) throw new Error('Invalid edition');
      return feed;
    } finally {clearTimeout(timer);}
  }
  function external(text,url,css) {
    const a=el('a',text,css);
    a.href=url;
    a.rel='noopener noreferrer';
    a.referrerPolicy='no-referrer';
    return a;
  }
  function updateLine(feed) {
    const parts=[t('Last feed check: ','آخرین بررسی خوراک‌ها: ')+times.format(new Date(feed.checked_at))+' UTC'];
    if (feed.partial) parts.push(t('Partial source availability','بخشی از منابع در دسترس نبودند'));
    if (Date.now()-Date.parse(feed.checked_at)>36*3600000) parts.push(t('Saved edition · refresh overdue','نسخه ذخیره‌شده · به‌روزرسانی با تأخیر'));
    return parts.join(' · ');
  }
  function note(item) {
    const lens={
      industry:t('Consider the reported development when assessing project scale or execution assumptions.','این تحول را هنگام بررسی مقیاس و اجرای پروژه در نظر بگیرید.'),
      research:t('Follow the original report and underlying study before using any claimed result in a model.','پیش از استفاده از نتایج گزارش‌شده در مدل، گزارش اصلی و مطالعه زیربنایی را بررسی کنید.'),
      technology:t('Check technology maturity, conversion performance and applicable capacity assumptions in the original source.','بلوغ فناوری، بازده تبدیل و مفروضات ظرفیت را در منبع اصلی بررسی کنید.'),
      markets:t('Check implications for policy constraints, demand and financial assumptions in the source.','پیامدهای احتمالی برای محدودیت‌های سیاستی، تقاضا و مفروضات مالی را در منبع بررسی کنید.'),
      supply:t('Check the relevance to sourcing, transport, infrastructure or offtake assumptions in the source.','ارتباط خبر با تأمین خوراک، حمل‌ونقل، زیرساخت یا قراردادهای خرید را در منبع بررسی کنید.')
    };
    return lens[item.category];
  }
  function card(item,feed) {
    const src=feed.sources[item.source];
    const article=el('article',undefined,'pulse-card');
    const top=el('div',undefined,'pulse-card-meta');
    top.append(el('span',category[item.category],'pulse-pill'),el('span',kinds[src.kind],'pulse-source-kind'));
    const h=el('h3'); h.lang='en';h.dir='ltr';
    h.append(external(item.title,item.url));
    const meta=el('p',undefined,'pulse-byline');
    const source=el('bdi',src.name), time=el('time',dates.format(new Date(item.published)));
    time.dateTime=item.published;meta.append(source,document.createTextNode(' · '),time);
    const chips=el('div',undefined,'pulse-tags');
    for (const k of item.topics) chips.append(el('span',topic[k]));
    const reading=el('p',undefined,'pulse-lens');
    reading.append(el('strong',t('Research lens: ','زاویه پژوهشی: ')),document.createTextNode(note(item)));
    if (item.stages.length) {
      const focus=el('p',item.stages.map(k=>stage[k]).join(' · '),'pulse-stages');
      article.append(top,h,meta,chips,focus,reading);
    } else article.append(top,h,meta,chips,reading);
    if (item.pathway==='unspecified') article.append(el('p',t('Hydrogen production pathway is not established by the headline.','نوع مسیر تولید هیدروژن از تیتر خبر مشخص نیست.'),'pulse-caveat'));
    const bottom=el('div',undefined,'pulse-card-bottom');
    bottom.append(el('span',scope[item.scope]),external(t('Read source ↗','مطالعه منبع ↗'),item.url));
    article.append(bottom);
    return article;
  }
  function addOptions(select,values) {
    for(const [key,label] of Object.entries(values)) select.add(new Option(label,key));
  }
  function initPage(feed, backup=false) {
    const form=document.querySelector('#pulse-filters'), status=document.querySelector('#pulse-status'),
      list=document.querySelector('#pulse-results'), more=document.querySelector('#pulse-more'),
      reset=document.querySelector('#pulse-reset'), details=document.querySelector('#pulse-source-list');
    const fields=form.elements;
    addOptions(fields.fuel,topic);addOptions(fields.category,category);addOptions(fields.source,kinds);
    document.querySelector('#pulse-checked').textContent=(backup?t('Backup headlines only — full archive unavailable. ','فقط خبرهای نسخه پشتیبان — آرشیو کامل در دسترس نیست. '):'')+updateLine(feed);
    document.querySelector('#pulse-total').textContent=number.format(feed.items.length);
    document.querySelector('#pulse-sources').textContent=backup?'—':number.format(Object.values(feed.sources).filter(s=>s.status==='ok').length)+' / '+number.format(Object.keys(feed.sources).length);
    document.querySelector('#pulse-newest').textContent=dates.format(new Date(Math.max(...feed.items.map(x=>Date.parse(x.published)))));
    for (const src of Object.values(feed.sources)) {
      const line=el('li'), name=external(src.name,src.homepage);name.dir='ltr';
      const availability=src.status==='ok'?t('Available','در دسترس'):t('Unavailable in latest check','در آخرین بررسی در دسترس نبود');
      const value=el('span',kinds[src.kind]+' · '+availability);
      line.append(name,value);
      if (dateValid(src.last_success)) line.append(el('small',t('Last success: ','آخرین دریافت موفق: ')+times.format(new Date(src.last_success))+' UTC'));
      details.append(line);
    }
    const q=new URLSearchParams(location.search).get('news-q');
    if(q) fields.q.value=q.slice(0,180);
    const batch=12;
    let matches=[],shown=0;
    function next(){
      const start=shown, rows=matches.slice(shown,shown+batch);
      list.append(...rows.map(x=>card(x,feed)));
      shown+=rows.length;
      more.hidden=shown>=matches.length;
      status.textContent=matches.length?t('Showing '+number.format(shown)+' of '+number.format(matches.length)+' matching headlines','نمایش '+number.format(shown)+' از '+number.format(matches.length)+' خبر منطبق'):t('No headlines match these filters.','خبری منطبق با این فیلترها پیدا نشد.');
      return start;
    }
    function filter(){
      const query=clean(fields.q.value.trim()).split(/\s+/).filter(Boolean);
      const period=Number(fields.period.value), cutoff=Date.now()-period*86400000;
      matches=feed.items.filter(item=>{
        const src=feed.sources[item.source];
        if(fields.fuel.value && !item.topics.includes(fields.fuel.value))return false;
        if(fields.category.value && fields.category.value!==item.category)return false;
        if(fields.source.value && fields.source.value!==src.kind)return false;
        if(fields.scope.value && fields.scope.value!==item.scope)return false;
        if(period && Date.parse(item.published)<cutoff)return false;
        const corpus=clean([item.title,src.name,category[item.category],scope[item.scope],...item.topics.map(k=>topic[k]),...item.stages.map(k=>stage[k])].join(' '));
        return query.every(word=>corpus.includes(word));
      }).sort((a,b)=>b.published.localeCompare(a.published)||a.id.localeCompare(b.id));
      list.replaceChildren();shown=0;next();
    }
    form.hidden=reset.hidden=false;
    form.addEventListener('submit',e=>e.preventDefault());
    form.addEventListener('input',filter);
    form.addEventListener('reset',()=>setTimeout(filter,0));
    more.addEventListener('click',()=>{const start=next();list.children[start]?.querySelector('h3 a')?.focus({preventScroll:true});});
    filter();
  }
  function initTicker(feed) {
    const link=ticker.querySelector('#pulse-headline'), meta=ticker.querySelector('#pulse-ticker-meta'),
      controls=ticker.querySelector('#pulse-controls'), prev=ticker.querySelector('#pulse-prev'), next=ticker.querySelector('#pulse-next'), toggle=ticker.querySelector('#pulse-play');
    let current=0, paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches, hovering=false, focusing=false;
    function show(){
      const item=feed.items[current],src=feed.sources[item.source];
      link.textContent=item.title;link.href=item.url;link.lang='en';link.dir='ltr';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
      const when=el('time',dates.format(new Date(item.published)));when.dateTime=item.published;
      meta.replaceChildren(el('bdi',src.name),document.createTextNode(' · '),when,document.createTextNode(' · '),el('bdi',number.format(current+1)+' / '+number.format(feed.items.length)));
      if(feed.partial || Date.now()-Date.parse(feed.checked_at)>36*3600000)meta.append(document.createTextNode(' · '+t('Saved / partial edition','نسخه ذخیره‌شده یا ناقص')));
      toggle.textContent=paused?t('Play','پخش'):t('Pause','توقف');toggle.setAttribute('aria-pressed',String(paused));
    }
    const move=delta=>{current=(current+delta+feed.items.length)%feed.items.length;show();};
    controls.hidden=feed.items.length<2;
    prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
    toggle.addEventListener('click',()=>{paused=!paused;show();});
    ticker.addEventListener('mouseenter',()=>hovering=true);ticker.addEventListener('mouseleave',()=>hovering=false);
    ticker.addEventListener('focusin',()=>focusing=true);ticker.addEventListener('focusout',e=>{if(!ticker.contains(e.relatedTarget))focusing=false;});
    let visible=true;
    if('IntersectionObserver' in window){
      new IntersectionObserver(entries=>{visible=entries.some(x=>x.isIntersecting);}).observe(ticker);
    }
    if(feed.items.length>1)setInterval(()=>{if(!paused&&!hovering&&!focusing&&visible&&!document.hidden)move(1);},9000);
    show();
  }
  if(page) {
    // All requests are same-origin. Keep a small, dated backup if deployment
    // or a transient connection prevents loading the complete archive.
    async function edition() {
      try { return {feed:await load('/assets/fuel-pulse.json')}; } catch {}
      try { return {feed:await load('/assets/fuel-pulse.json','default',14000)}; } catch {}
      try { return {feed:await load('/assets/fuel-pulse-preview.json','default',10000),backup:true}; } catch {}
      const embedded=document.querySelector('#pulse-backup');
      if(embedded) {
        const feed=JSON.parse(embedded.textContent);
        if(validFeed(feed)) return {feed,backup:true};
      }
      throw new Error('No valid edition');
    }
    edition().then(({feed,backup})=>initPage(feed,backup)).catch(()=>{
      const state=document.querySelector('#pulse-status');
      state.textContent=t('The news edition is temporarily unavailable. Please retry or open a source directly.','نسخه خبری موقتاً در دسترس نیست. دوباره تلاش کنید یا به منبع اصلی مراجعه کنید.');
      const retry=el('button',t('Retry','تلاش دوباره'),'btn');retry.type='button';retry.addEventListener('click',()=>location.reload());state.append(document.createTextNode(' '),retry);
    });
  }
  if(ticker){
    const run=()=>load('/assets/fuel-pulse-preview.json').then(initTicker).catch(()=>{}); // keep static link if unavailable
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(x=>x.isIntersecting)){observer.disconnect();run();}
      },{rootMargin:'240px 0px'});
      observer.observe(ticker);
    }else run();
  }
})();
