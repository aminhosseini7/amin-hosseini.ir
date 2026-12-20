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
    const heading = element('h2');
    heading.dir = 'ltr';
    heading.lang = 'en';
    const title = element('a',paper.title);
    title.href = sourceLink(paper);
    heading.append(title);
    const meta = [topics[paper.topic][0], calendar.format(new Date(paper.date))];
    const relevance = paper.relevance || (paper.topic !== "renewables" && /supply[ -]?(?:chain|network)|logistic|facility (?:location|siting)|network design|feedstock (?:sourcing|supply)/i.test(paper.title) ? "core" : "related");
    if (relevance) meta.push(relevance === "core" ? t("Fuel supply networks","شبکه تأمین سوخت") : t("Related research","پژوهش مرتبط"));
    if (paper.date_basis === 'published-online') meta.push(t('Online publication','انتشار آنلاین'));
    if (paper.date_basis === 'published-print') meta.push(t('Print publication','انتشار چاپی'));
    if (paper.doi_status === 'unverified') meta.push(t('DOI not verified','DOI تأییدنشده'));
    if (paper.oa === true) meta.push(t('Open access','دسترسی آزاد'));
    if (paper.oa === false) meta.push(t('Restricted access','دسترسی محدود'));
    body.append(element('p',meta.join(' · '),'radar-meta'),heading);
    const authors = element('p',paper.authors.join(', '));
    const venue = element('p',paper.journal + ' · ' + paper.source);
    authors.dir = venue.dir = 'ltr';
    body.append(authors,venue);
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
      if (topic && topic !== paper.topic) return false;
      if (fields.scope?.value === "core" && (paper.relevance || (paper.topic !== "renewables" && /supply[ -]?(?:chain|network)|logistic|facility (?:location|siting)|network design|feedstock (?:sourcing|supply)/i.test(paper.title) ? "core" : "related")) !== "core") return false;
      if (fields.open.checked && paper.oa !== true) return false;
      const corpus = clean([paper.title,paper.journal,paper.doi,...paper.authors,...paper.keywords,...topics[paper.topic]].join(' '));
      return query.every(word => corpus.includes(word));
    });
    if (fields.sort.value === 'date') matching.sort((a,b) => b.date.localeCompare(a.date));
    results.replaceChildren();
    shown = 0;
    nextPage();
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
    filter();
  }
  function valid(paper) {
    if (!paper || !Object.hasOwn(topics,paper.topic)) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paper.date) || !Number.isFinite(Date.parse(paper.date))) return false;
    if (!/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i.test(paper.doi) || paper.doi.split('/').includes('..')) return false;
    return typeof paper.title === 'string' && typeof paper.journal === 'string'
      && Array.isArray(paper.authors) && Array.isArray(paper.keywords);
  }
  async function read(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(url,{signal:controller.signal, referrerPolicy:'no-referrer', credentials:'omit', cache:'no-cache'});
      if (!response.ok) throw new Error('Missing edition');
      const feed = await response.json();
      if (!feed.papers?.length || !Array.isArray(feed.sources) || !feed.papers.every(valid)
        || !Number.isFinite(Date.parse(feed.updated))) throw new Error('Invalid edition');
      display(feed);
    } finally { clearTimeout(timeout); }
  }
  if (form) {
    status.textContent = t('Loading research…','در حال دریافت مقاله‌ها…');
    for (const [value,[label]] of Object.entries(topics)) form.elements.topic.add(new Option(label,value));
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
    await Promise.allSettled([read('/assets/radar.json')]);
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
