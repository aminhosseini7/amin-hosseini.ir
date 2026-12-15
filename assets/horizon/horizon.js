(() => {
  'use strict';
  const fa = document.documentElement.lang === 'fa';
  const words = text => text.normalize('NFKC').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ');
  const dialog = document.querySelector('#lookup');
  const query = document.querySelector('#query');
  const suggestions = document.querySelector('#suggestions');
  const toRadar = document.querySelector('#search-radar');
  const radarUrl = toRadar.pathname;
  let index;
  let loading = false;

  function findPages() {
    const terms = words(query.value.trim()).split(/\s+/);
    const matches = index.filter(page => terms.every(term => page.searchable.includes(term)));
    matches.sort((a,b) => Number(words(b.title).includes(terms[0])) - Number(words(a.title).includes(terms[0])));
    suggestions.replaceChildren();
    for (const page of matches.slice(0, 12)) {
      const link = document.createElement('a');
      link.href = page.url;
      link.textContent = page.title;
      suggestions.append(link);
    }
    if (!matches.length) suggestions.textContent = fa ? 'صفحه‌ای پیدا نشد.' : 'No matching pages.';
    suggestions.scrollTop = 0;
    toRadar.href = query.value ? radarUrl + '?q=' + encodeURIComponent(query.value.trim()) : radarUrl;
  }

  async function openSearch() {
    dialog.showModal();
    query.focus();
    if (index || loading) return;
    loading = true;
    try {
      const response = await fetch('/assets/horizon/search-' + (fa ? 'fa' : 'en') + '.json');
      if (!response.ok) throw new Error();
      index = await response.json();
    } catch {
      index = [...document.querySelectorAll('.main-links a,.endcap nav a')].map(a => ({
        title:a.textContent, text:'', url:a.pathname
      }));
    }
    for (const item of index) item.searchable = words(item.title + ' ' + item.text);
    loading = false;
    findPages();
  }

  document.querySelector('#open-search').addEventListener('click', openSearch);
  query.addEventListener('input', () => { if (index) findPages(); });
  query.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.key === 'Enter') (suggestions.querySelector('a') || toRadar).click();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });

  const stages = document.querySelectorAll('.stage');
  function collapse(except) {
    for (const stage of stages) {
      if (stage !== except) stage.setAttribute('aria-expanded','false');
    }
  }
  for (const stage of stages) {
    stage.addEventListener('click', () => {
      const open = stage.getAttribute('aria-expanded') !== 'true';
      collapse(stage);
      stage.toggleAttribute('data-dismissed', !open);
      stage.setAttribute('aria-expanded', String(open));
    });
    stage.addEventListener('blur', () => {
      stage.removeAttribute('data-dismissed');
      stage.setAttribute('aria-expanded','false');
    });
    stage.addEventListener('pointerleave', () => {
      if (!stage.matches(':focus-visible')) stage.removeAttribute('data-dismissed');
    });
    stage.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        collapse();
        stage.setAttribute('data-dismissed','');
      }
    });
  }
  document.addEventListener('click', event => {
    if (!event.target.closest('.process')) collapse();
  });
})();
