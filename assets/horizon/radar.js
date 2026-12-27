(() => {
  'use strict';
  const fa = document.documentElement.lang === 'fa';
  const local = fa ? 'fa-IR' : 'en-GB';
  const t = (en, persian) => fa ? persian : en;
  const topics = {
    hydrogen:[t('Hydrogen & ammonia','هیدروژن و آمونیاک'),'H₂'],
    aviation:[t('Sustainable aviation fuel','سوخت پایدار هوانوردی'),'SAF'],
    bioenergy:[t('Biomass & biofuels','زیست‌توده و زیست‌سوخت'),t('Bio','زیستی')],
    efuels:[t('Synthetic fuels','سوخت‌های سنتزی'),'E-fuel'],
    renewables:[t('Renewable energy systems','سامانه‌های انرژی تجدیدپذیر'),t('Energy','انرژی')]
  };
  const stages = {
    feedstock:t('Feedstock & sourcing','خوراک و تأمین'),
    production:t('Production & capacity','تولید و ظرفیت'),
    logistics:t('Logistics & distribution','لجستیک و توزیع'),
    network:t('Network & facility design','طراحی شبکه و مکان‌یابی'),
    market:t('Markets & economics','بازار و اقتصاد')
  };
  const methods = {
    optimization:t('Optimization','بهینه‌سازی'), uncertainty:t('Uncertainty','عدم قطعیت'),
    assessment:t('Assessment & economics','ارزیابی و اقتصاد'), resilience:t('Risk & resilience','ریسک و تاب‌آوری'),
    simulation:t('Simulation','شبیه‌سازی')
  };
  const sources = ['Crossref','OpenAlex','Europe PMC'];
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const network = /supply[ -]?(?:chain|network)|logistic|facility (?:location|siting)|network design|feedstock (?:sourcing|supply)|distribution network|transport(ation)? network|capacity expansion|production planning|infrastructure planning/i;
  const renewable = /renewable|green hydrogen|green ammonia|green methanol|biomass|biofuel|biogas|biomethane|bioethanol|biodiesel|biojet|sustainable aviation fuel|solar|wind|photovoltaic/i;
  const pathway = p => p.pathway || (renewable.test(p.title.replace(/non[ -]renewable/gi,'')) ? 'explicit' : 'unspecified');
  const relevance = p => p.pathway ? p.relevance : p.topic !== 'renewables' && pathway(p) === 'explicit' && network.test(p.title) ? 'core' : 'related';
  const metadataSources = p => Array.isArray(p.metadata_sources) ? p.metadata_sources : [p.source, ...(p.doi_status==='registered-crossref'?['Crossref']:[])].filter((x,i,a)=>a.indexOf(x)===i);
  const verified = p => p.doi_status === 'registered-crossref' || p.source === 'Crossref';
  const facets = (p,kind) => p[kind] || Object.keys(kind==='stages'?stages:methods).filter(key => ({
    feedstock:/feedstock|biomass sourcing|collection|harvest/i, production:/production|conversion|biorefin|electroly[sz]|capacity expansion/i,
    logistics:/logistic|transport|distribution|routing|storage|infrastructure/i, network:/network design|supply network|facility (?:location|siting)|site selection/i,
    market:/market|demand|offtake|economi|cost|policy/i, optimization:/optimi[sz]|linear programming|mixed[ -]integer|mathematical programming/i,
    uncertainty:/uncertain|stochastic|robust|fuzzy|scenario/i, assessment:/life[ -]cycle|techno[ -]?economic|environmental assessment|cost analysis/i,
    resilience:/risk|resilien|disruption|reliability/i, simulation:/simulation|system dynamics|agent[ -]based/i
  })[key].test(p.title));
  const topicList = p => p.topics || [p.topic];
  const calendar = new Intl.DateTimeFormat(local, {dateStyle:'medium', timeZone:'UTC'});
  const count = new Intl.NumberFormat(local);
  const preview = document.querySelector('#radar-preview');
  const form = document.querySelector('#radar-tools');
  const results = document.querySelector('#papers');
  const status = document.querySelector('#radar-state');
  const more = document.querySelector('#more-papers');
  const licenses = new Map([
    ['https://creativecommons.org/licenses/by/4.0/','CC BY 4.0'],
    ['https://creativecommons.org/publicdomain/zero/1.0/','CC0 1.0']
  ]);
  const clean = value => value.toLowerCase().normalize('NFKC').replace(/‌/g,' ').replace(/ي/g,'ی').replace(/ك/g,'ک');
  const sourceLink = paper => 'https://doi.org/' + paper.doi.split('/').map(encodeURIComponent).join('/');
  const batch = 10;
  let active, matching = [], shown = 0;

  function element(tag, text, css) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.className = css;
    return node;
  }
  function thumb(paper) {
    const image = element('img');
    image.alt = '';
    image.width = 350;
    image.height = 196;
    image.loading = 'lazy';
    const asset = paper.topic === 'efuels' ? 'valley-mobile' : paper.topic;
    image.src = '/assets/horizon/' + asset + '.webp';
    return image;
  }
  function previewEntry(paper) {
    const link = element('a', '', 'mini-item');
    link.href = sourceLink(paper);
    const text = element('span');
    text.dir = 'ltr';
    const title = element('strong',paper.title);
    title.lang = 'en';
    const venue = paper.journal + ', ' + paper.date.slice(0,4);
    text.append(title, element('small', venue));
    link.title = paper.title + ' · ' + venue;
    link.append(thumb(paper), text, element('span', topics[paper.topic][1], 'topic'));
    return link;
  }
  function result(paper) {
    const article = element('article', '', 'radar-item');
    const body = element('div');
    const heading = element('h3');
    heading.dir = 'ltr';
    heading.lang = 'en';
    const title = element('a',paper.title);
    title.href = sourceLink(paper);
    heading.append(title);
    const meta = [topics[paper.topic][0], calendar.format(new Date(paper.date))];
    meta.push(relevance(paper) === "core" ? t("Fuel supply networks","شبکه تأمین سوخت") : t("Related research","پژوهش مرتبط"));
    if (paper.date_basis === 'published-online') meta.push(t('Online publication','انتشار آنلاین'));
    if (paper.date_basis === 'published-print') meta.push(t('Print publication','انتشار چاپی'));
    meta.push(verified(paper) ? t('Crossref DOI registration','ثبت DOI در Crossref') : t('DOI registration not confirmed in Crossref','ثبت DOI در Crossref تأیید نشده'));
    if (paper.oa === true) meta.push(t('Open access','دسترسی آزاد'));
    if (paper.oa === false) meta.push(t('Restricted access','دسترسی محدود'));
    body.append(element('p',meta.join(' · '),'radar-meta'),heading);
    const authors = element('p',paper.authors.join(', '));
    const venue = element('p',paper.journal + ' · ' + metadataSources(paper).join(' / '));
    authors.dir = venue.dir = 'ltr';
    body.append(authors,venue);
    const evidence = element('p',pathway(paper)==='explicit' ? t('Renewable pathway indicated by the title; not independently verified.','نشانه مسیر تجدیدپذیر در عنوان؛ بدون تأیید مستقل.') : t('Renewable production pathway not specified in the title.','مسیر تولید تجدیدپذیر در عنوان مشخص نیست.'),'radar-evidence');
    body.append(evidence);
    const chips = element('div','','radar-facets');
    for (const key of facets(paper,'stages')) if (own(stages,key)) chips.append(element('span',stages[key]));
    for (const key of facets(paper,'methods')) if (own(methods,key)) chips.append(element('span',methods[key]));
    if (chips.children.length) body.append(chips);
    if (paper.keywords.length) {
      const tags = element('p',paper.keywords.join(' · '),'keywords');
      tags.dir = 'ltr';
      body.append(tags);
    }
    if (paper.abstract && licenses.has(paper.license)) {
      const panel = element('details');
      const summary = element('summary',t('Original abstract','چکیده اصلی مقاله'));
      const text = element('p',paper.abstract);
      text.dir = 'auto';
      const attribution = element('a','Crossref · ' + licenses.get(paper.license));
      attribution.dir = 'ltr';
      attribution.href = paper.license;
      panel.append(summary,text,attribution);
      body.append(panel);
    }
    const doi = element('a','DOI · ' + paper.doi,'doi');
    doi.dir = 'ltr';
    doi.href = sourceLink(paper);
    body.append(doi);
    article.append(thumb(paper),body);
    return article;
  }

  function nextPage() {
    const chunk = matching.slice(shown, shown + batch);
    results.append(...chunk.map(result));
    shown += chunk.length;
    more.hidden = shown >= matching.length;
    status.textContent = matching.length
      ? t('Showing ' + shown + ' of ' + matching.length + ' papers',
        'نمایش ' + count.format(shown) + ' از ' + count.format(matching.length) + ' مقاله')
      : t('No matching papers.','مقاله‌ای با این مشخصات پیدا نشد.');
  }
  function filter() {
    if (!active) return;
    const fields = form.elements;
    const query = clean(fields.q.value.trim()).split(/\s+/);
    const topic = fields.topic.value;
    matching = active.papers.filter(paper => {
      if (topic && !topicList(paper).includes(topic)) return false;
      if (fields.scope?.value && fields.scope.value !== relevance(paper)) return false;
      if (fields.stage?.value && !facets(paper,'stages').includes(fields.stage.value)) return false;
      if (fields.method?.value && !facets(paper,'methods').includes(fields.method.value)) return false;
      if (fields.source?.value && !metadataSources(paper).includes(fields.source.value)) return false;
      if (fields.verified?.checked && !verified(paper)) return false;
      if (Number(fields.period?.value) && Date.parse(paper.date) < Date.now() - Number(fields.period.value)*86400000) return false;
      if (fields.open.checked && paper.oa !== true) return false;
      const corpus = clean([paper.title,paper.journal,paper.doi,...paper.authors,...paper.keywords,...topicList(paper).flatMap(key=>topics[key]),...facets(paper,'stages').map(key=>stages[key]),...facets(paper,'methods').map(key=>methods[key]),...metadataSources(paper)].join(' '));
      return query.every(word => corpus.includes(word));
    });
    if (fields.sort.value === 'date') matching.sort((a,b) => b.date.localeCompare(a.date));
    results.replaceChildren();
    shown = 0;
    nextPage();
  }
  function archiveSummary(feed) {
    const summary = document.querySelector('#radar-summary');
    if (!summary) return;
    summary.hidden = false;
    document.querySelector('#radar-stat-total').textContent=count.format(feed.papers.length);
    document.querySelector('#radar-stat-core').textContent=count.format(feed.papers.filter(p=>relevance(p)==='core').length);
    document.querySelector('#radar-stat-verified').textContent=count.format(feed.papers.filter(verified).length);
    const months = document.querySelector('#radar-months'), report=document.querySelector('#radar-source-status');
    const end = new Date(feed.updated), labels = new Intl.DateTimeFormat(local,{month:'short',year:'numeric',timeZone:'UTC',calendar:'gregory'});
    const values = Array.from({length:6},(_,i)=>{
      const date=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-5+i,1));
      const key=date.toISOString().slice(0,7);
      return [labels.format(date),feed.papers.filter(p=>p.date.startsWith(key)).length];
    });
    const max=Math.max(1,...values.map(v=>v[1]));
    months.replaceChildren();
    for(const [label,value] of values) {
      const row=element('div','','radar-month'), bar=element('span','','radar-month-bar'), fill=element('span','','radar-month-fill');
      bar.setAttribute('aria-hidden','true');fill.style.width=(value/max*100)+'%';bar.append(fill);
      row.append(element('span',label),bar,element('span',count.format(value)));months.append(row);
    }
    report.replaceChildren();
    for(const source of sources) {
      const info=feed.source_status?.[source];
      const label=info ? t(count.format(info.queries_ok)+' / '+count.format(info.queries_total)+' queries succeeded','موفقیت '+count.format(info.queries_ok)+' از '+count.format(info.queries_total)+' جست‌وجو') : t('Coverage metrics unavailable in this edition','آمار پوشش در این نسخه موجود نیست');
      report.append(element('li',source+' · '+label));
    }
    document.querySelector('#radar-composition').hidden=false;
  }
  function display(feed) {
    if (active && active.updated >= feed.updated) return;
    active = feed;
    if (preview) {
      const latest = [...feed.papers].sort((a,b) => b.date.localeCompare(a.date));
      const [first, second] = latest;
      const different = latest.find(paper => paper.topic !== first.topic);
      preview.replaceChildren(...[first, different || second].filter(Boolean).map(previewEntry));
      return;
    }
    form.hidden = document.querySelector('#reset-radar').hidden = false;
    const time = new Date(feed.updated);
    const stamp = new Intl.DateTimeFormat(local,{dateStyle:'medium',timeStyle:'short'}).format(time);
    const line = [t('Updated ','آخرین به‌روزرسانی ') + stamp, feed.sources.join(' + ')];
    if (feed.partial) line.push(t('Partial refresh','به‌روزرسانی بخشی از منابع'));
    if (Date.now() - time > 3 * 86400000) line.push(t('Saved edition','نسخه ذخیره‌شده'));
    document.querySelector('#last-update').textContent = line.join(' · ');
    archiveSummary(feed);
    filter();
  }
  function valid(paper) {
    if (!paper || !Object.hasOwn(topics,paper.topic)) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paper.date) || !Number.isFinite(Date.parse(paper.date))) return false;
    if (!/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i.test(paper.doi) || paper.doi.split('/').includes('..')) return false;
    return typeof paper.title === 'string' && typeof paper.journal === 'string'
      && sources.includes(paper.source) && Array.isArray(paper.authors) && paper.authors.every(x=>typeof x==='string')
      && Array.isArray(paper.keywords) && paper.keywords.every(x=>typeof x==='string')
      && (!paper.topics || Array.isArray(paper.topics) && paper.topics.length && paper.topics.every(k=>own(topics,k)))
      && (!paper.stages || Array.isArray(paper.stages) && paper.stages.every(k=>own(stages,k)))
      && (!paper.methods || Array.isArray(paper.methods) && paper.methods.every(k=>own(methods,k)))
      && (!paper.metadata_sources || Array.isArray(paper.metadata_sources) && paper.metadata_sources.every(k=>sources.includes(k)));
  }
  async function read(url,cache='no-cache') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(url,{signal:controller.signal, referrerPolicy:'no-referrer', credentials:'omit', cache});
      if (!response.ok) throw new Error('Missing edition');
      const feed = await response.json();
      if (!feed.papers?.length || !Array.isArray(feed.sources) || !feed.papers.every(valid) || feed.papers.length>360
        || !Number.isFinite(Date.parse(feed.updated))) throw new Error('Invalid edition');
      display(feed);
    } finally { clearTimeout(timeout); }
  }
  if (form) {
    status.textContent = t('Loading research…','در حال دریافت مقاله‌ها…');
    for (const [value,[label]] of Object.entries(topics)) form.elements.topic.add(new Option(label,value));
    for(const [name,values] of [['stage',stages],['method',methods],['source',Object.fromEntries(sources.map(x=>[x,x]))]]) {
      if(form.elements[name]) for(const [v,label] of Object.entries(values)) form.elements[name].add(new Option(label,v));
    }
    const params = new URLSearchParams(location.search);
    form.elements.q.value = params.get('q') || '';
    form.addEventListener('submit',event => event.preventDefault());
    form.addEventListener('input',filter);
    form.addEventListener('reset',() => setTimeout(filter,0));
    more.addEventListener('click',() => {
      const index = shown;
      nextPage();
      results.children[index]?.querySelector('a')?.focus({preventScroll:true});
    });
  }
  async function loadRadar() {
    // The hosting cron already synchronizes this edition. Never require GitHub
    // access from a visitor's browser.
    try { await read('/assets/radar.json'); } catch { try { await read('/assets/radar.json','default'); } catch {} }
    if (active || preview) return;
    status.textContent = t('The research feed is temporarily unavailable. ','فهرست مقاله‌ها موقتاً در دسترس نیست. ');
    const retry = element('button',t('Retry','تلاش دوباره'),'btn');
    retry.addEventListener('click',() => location.reload());
    status.append(retry);
  }

  function watchPreview() {
    if (!('IntersectionObserver' in window)) return loadRadar();
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadRadar();
    }, {rootMargin:'400px 0px'});
    observer.observe(preview);
  }

  if (!preview) loadRadar();
  else if (document.readyState === 'complete') watchPreview();
  else window.addEventListener('load',watchPreview,{once:true});
})();
