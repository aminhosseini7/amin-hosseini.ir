import { locale, t } from './i18n.mjs';

const paths = {
  logo: '<path d="M5 16.5 12 4l7 12.5M3 19h18M7 13h10"/><circle cx="12" cy="4" r="1.3"/><circle cx="5" cy="16.5" r="1.3"/><circle cx="19" cy="16.5" r="1.3"/>',
  overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/>',
  network: '<circle cx="5.5" cy="12" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="m8 11 8-4.5M8 13l8 4.5"/>',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 4 16 4 16 0v-6M4 11.5v6c0 4 16 4 16 0v-6"/>',
  optimize: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8z"/>',
  results: '<path d="M4 4v16h16M8 16v-4m5 4V8m5 8V5"/>',
  compare: '<path d="M6 4v12a4 4 0 0 0 4 4h7M6 9h8a4 4 0 0 0 4-4V4"/><circle cx="6" cy="4" r="1.5"/><circle cx="18" cy="4" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  finance: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9.5h17m-13 5h4"/>',
  book: '<path d="M12 5c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v14"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="m9 5 11 7L9 19V5Z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none"/>',
  save: '<path d="M5 4h12l3 3v13H4V4h1Zm2 0v6h9V4M8 20v-6h8v6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  shield: '<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="M4 20h4l12-12-4-4L4 16Zm10-14 4 4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Zm0 9 8-4.5M12 12 4 7.5M12 12v9"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  report: '<path d="M5 3h10l4 4v14H5Zm9 0v5h5M8 12h8m-8 4h8"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
const NS = 'http://www.w3.org/2000/svg';
export function element(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') e.className = value;
    else if (key.startsWith('on')) e.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'attr') for (const [k, v] of Object.entries(value)) e.setAttribute(k, v);
    else if (value !== null && value !== undefined) e[key] = value;
  }
  e.append(...children.flat(Infinity).filter((v) => v !== null && v !== undefined && typeof v !== 'boolean').map((v) => v instanceof Node ? v : String(v)));
  return e;
}

export function svgEl(tag, attrs = {}, label) {
  const e = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) e.setAttribute(key, value);
  if (label !== undefined) e.textContent = label;
  return e;
}

export function icon(key, size = 18) {
  const svg = svgEl('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', 'stroke-width': 1.65, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    'aria-hidden': 'true' });
  // All paths are static strings declared in this module.
  svg.innerHTML = paths[key] ?? paths.box;
  return svg;
}

export function button(label, action, { glyph, kind = 'secondary', disabled = false, type = 'button', title = '' } = {}) {
  return element('button', { type, disabled, class: `button ${kind}`, title, ...(action ? { onClick: action } : {}) },
    glyph && icon(glyph), t(label));
}

export const fmt = (x, digits = 2) => Number.isFinite(x) ? new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(x) : '—';
export const pct = (x) => Number.isFinite(x) ? new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 2 }).format(x) : '—';

export function tableView(headers, rows, empty = 'No records yet.') {
  if (!rows.length) return element('p', { class: 'quiet empty-row' }, t(empty));
  return element('div', { class: 'table-wrap', tabIndex: 0, attr: {role:'region','aria-label':t('Scrollable data table')} },
    element('table', {},
      element('thead', {}, element('tr', {}, headers.map((v) => element('th', { scope: 'col' }, t(v))))),
      element('tbody', {}, rows.map((row) => element('tr', {}, row.map((v) => element('td', {}, v ?? '—')))))));
}

export function panel(title, caption, tools, ...children) {
  return element('section', { class: 'panel' },
    element('header', { class: 'panel-head' },
      element('div', {}, element('h2', {}, t(title)), caption && element('p', {}, t(caption))),
      tools && element('div', { class: 'actions' }, tools)),
    ...children);
}

export function selectField(title, options, value, change, id) {
  const select = element('select', { id, onChange: (e) => change(e.target.value) },
    options.map(([val, label]) => element('option', { value: val }, t(label))));
  select.value = value;
  return element('label', { class: 'field' }, element('span', {}, t(title)), select);
}

export function bars(items, label) {
  const max = Math.max(...items.map(([, v]) => v), 0);
  return element('div', { class: 'bars', attr: { 'aria-label': label } },
    items.map(([k, v, color = 'teal']) => element('div', { class: 'bar-row' },
      element('span', {}, k),
      element('progress', { class: color, value: Math.max(0, v), max: max || 1, attr: { 'aria-label': k } }),
      element('strong', {}, fmt(v)))));
}

export function scatter(points, currency) {
  if (!points.length) return element('p', { class: 'empty-row quiet' }, 'No audited points in this range.');
  const svg = svgEl('svg', { viewBox: '0 0 620 270', class: 'scatter', role: 'img', 'aria-label': 'Scatter plot of audited cost and greenhouse gas points' });
  const bounds = (key) => {
    const min = Math.min(...points.map((p) => p[key]));
    const max = Math.max(...points.map((p) => p[key]));
    const pad = (max - min) * 0.13 || Math.max(Math.abs(max) * 0.1, 1);
    return [min - pad, max + pad];
  };
  const [x0, x1] = bounds('emissions');
  const [y0, y1] = bounds('cost');
  for (let t = 0; t < 5; t++) {
    const x = 75 + t * 124;
    const y = 220 - t * 46;
    svg.append(svgEl('path', { d: `M75 ${y}H571 M${x} 36V220`, class: 'chart-grid' }),
      svgEl('text', { x, y: 241, 'text-anchor': 'middle' }, fmt(x0 + (x1 - x0) * t / 4, 1)),
      svgEl('text', { x: 65, y: y + 4, 'text-anchor': 'end' }, fmt(y0 + (y1 - y0) * t / 4, 1)));
  }
  svg.append(svgEl('text', { x: 320, y: 264, 'text-anchor': 'middle' }, 'Modeled GHG (kg CO₂e)'),
    svgEl('text', { x: 76, y: 20 }, `Cost (${currency})`));
  for (const row of points) {
    const circle = svgEl('circle', { cx: 75 + (row.emissions - x0) / (x1 - x0) * 496, cy: 220 - (row.cost - y0) / (y1 - y0) * 184, r: 6, class: 'scatter-point' });
    circle.append(svgEl('title', {}, `${fmt(row.emissions)} kg CO₂e, ${currency} ${fmt(row.cost)}`));
    svg.append(circle);
  }
  return svg;
}
