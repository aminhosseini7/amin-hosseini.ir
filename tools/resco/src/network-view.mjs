import { indexed, routeDistance } from './project.mjs';
import { element as e, fmt, selectField, svgEl } from './ui.mjs';

const CATEGORY = {
  Supplier: ['source', 'Supplier'], Collection: ['hub', 'Collection'], Process: ['process', 'Processing'],
  Market: ['market', 'Market'], Terminal: ['market', 'Terminal'], Recovery: ['hub', 'Recovery'],
  Storage: ['hub', 'Storage'], Distribution: ['hub', 'Distribution'], Other: ['hub', 'Other'],
};
const WIDTH = 900;
const HEIGHT = 390;
const SVG_LIMIT = 100;
const ROUTE_LIMIT = 350;

function layout(nodes) {
  const geocoded = nodes.every((n) => n.lon !== null && n.lat !== null);
  const lons = nodes.map((n) => n.lon);
  const lats = nodes.map((n) => n.lat);
  const xmin = Math.min(...lons);
  const ymin = Math.min(...lats);
  const dx = Math.max(...lons) - xmin;
  const dy = Math.max(...lats) - ymin;
  const geographic = geocoded && Math.min(dx, 360 - dx) === dx && (dx > 0 || dy > 0);
  const lanes = ['Supplier', 'Collection', 'Process', 'Storage', 'Recovery', 'Distribution', 'Other', 'Terminal', 'Market'];
  const groups = new Map();
  for (const n of nodes) {
    if (!groups.has(n.kind)) groups.set(n.kind, []);
    groups.get(n.kind).push(n.id);
  }
  const used = lanes.filter((k) => groups.has(k));
  const coordinates = new Map();
  for (const n of nodes) {
    const list = groups.get(n.kind);
    const i = list.indexOf(n.id);
    const lon = dx ? (n.lon - xmin) / dx : 0.5;
    const lat = dy ? (n.lat - ymin) / dy : 0.5;
    const x = geographic ? 97 + lon * (WIDTH - 194) : 98 + used.indexOf(n.kind) * (WIDTH - 196) / Math.max(used.length - 1, 1);
    const y = geographic ? 67 + (1 - lat) * (HEIGHT - 145) : (i + 1) * HEIGHT / (list.length + 1);
    coordinates.set(n.id, { x, y });
  }
  return { coordinates, geographic };
}

function attachInteractive(group, title, fn) {
  group.setAttribute('tabindex', '0');
  group.setAttribute('role', 'button');
  group.setAttribute('aria-label', title);
  group.append(svgEl('title', {}, title));
  group.addEventListener('click', fn);
  group.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fn(); }
  });
}

export function networkView(p, solution, state, update, inspect, { compact = false } = {}) {
  const { products, nodes: allNodes } = indexed(p);
  const period = state.period || p.periods[0]?.id;
  const details = solution?.scenarios.find((s) => (s.id ?? '') === state.scenario) ?? solution?.scenarios[0];
  const records = new Map(details?.operations.filter((r) => r.kind === 'flow' && r.period === period).map((r) => [r.record, r]) ?? []);
  let routes = p.routes.filter((r) => !state.product || r.product === state.product);
  const routesNodeIds = new Set(routes.flatMap((r) => [r.from, r.to]));
  const nodes = p.nodes.filter((n) => (!state.nodeKind || n.kind === state.nodeKind) && (!state.product || routesNodeIds.has(n.id))).slice(0, SVG_LIMIT);
  const { coordinates, geographic } = layout(nodes);
  routes = routes.filter((r) => coordinates.has(r.from) && coordinates.has(r.to)).slice(0, ROUTE_LIMIT);
  const live = new Map((details?.facilities ?? solution?.facilities)?.filter((f) => f.period === period).map((f) => [f.node, f.open]) ?? []);
  const largestFlow = Math.max(1, ...[...records.values()].map((r) => r.quantity));
  const gridId = compact ? 'overview-grid' : 'designer-grid';
  const svg = svgEl('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: 'network-svg', role: 'group', 'aria-label': 'Interactive project network' });
  const defs = svgEl('defs');
  const pattern = svgEl('pattern', { id: gridId, width: 22, height: 22, patternUnits: 'userSpaceOnUse' });
  pattern.append(svgEl('circle', { cx: 1, cy: 1, r: 1.05, fill: '#c6d3d0' }));
  defs.append(pattern);
  svg.append(defs, svgEl('rect', { width: WIDTH, height: HEIGHT, fill: `url(#${gridId})` }));

  const pairs = new Map();
  for (const r of routes) {
    const a = coordinates.get(r.from);
    const b = coordinates.get(r.to);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const key = [r.from, r.to].sort().join('|');
    const n = pairs.get(key) ?? 0;
    pairs.set(key, n + 1);
    const curve = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 20 : 0;
    const start = [a.x + dx * 18 / dist, a.y + dy * 18 / dist];
    const end = [b.x - dx * 21 / dist, b.y - dy * 21 / dist];
    const mid = [(a.x + b.x) / 2 - dy * curve / dist, (a.y + b.y) / 2 + dx * curve / dist];
    const d = `M${start.join(',')} Q${mid.join(',')} ${end.join(',')}`;
    const actual = records.get(r.id);
    const active = (actual?.quantity ?? 0) > 1e-8;
    const kind = active ? 'active' : r.enabled && !solution ? 'available' : 'inactive';
    const g = svgEl('g', { class: 'route-target' });
    g.append(svgEl('path', { d, class: `route-link ${kind}`, 'stroke-width': active ? 2 + 4 * actual.quantity / largestFlow : 1.5 }),
      svgEl('path', { d, class: 'route-hit', 'stroke-width': 16 }));
    if (dist > 30) {
      const angle = Math.atan2(end[1] - mid[1], end[0] - mid[0]) * 180 / Math.PI;
      g.append(svgEl('path', { d: 'M-6 -4 0 0 -6 4', class: `route-arrow ${kind}`, transform: `translate(${end.join(' ')}) rotate(${angle})` }));
    }
    const length = routeDistance(r, allNodes);
    const unit = products.get(r.product)?.unit ?? '';
    const caption = `${r.id} · ${fmt(length.km)} km${actual ? ` · ${fmt(actual.quantity)} ${unit} dispatched` : ''}`;
    attachInteractive(g, caption, () => inspect('routes', r.id));
    svg.append(g);
  }

  for (const n of nodes) {
    const pt = coordinates.get(n.id);
    const [kind] = CATEGORY[n.kind] ?? CATEGORY.Other;
    const g = svgEl('g', { class: `map-node ${kind}${live.get(n.id) === false ? ' closed' : ''}`, transform: `translate(${pt.x},${pt.y})` });
    const title = `${n.name}, ${n.kind}${live.has(n.id) ? (live.get(n.id) ? ', open' : ', closed') : ''}`;
    g.append(svgEl('circle', { r: 21, class: 'halo' }), svgEl('circle', { r: 14, class: 'center' }),
      svgEl('path', { d: ({
        source: 'M-6 2 0-5 6 2M-5 5H5', hub: 'M-5-5H5V5H-5ZM-5 0H5', process: 'M-6 5V-1l4 2v-4l4 2v-4h4v10Z',
        market: 'M-5-4H5v8H-5ZM-2-4v-3h4v3',
      })[kind], class: 'symbol' }),
      svgEl('text', { y: 34, 'text-anchor': 'middle', class: 'node-name' }, n.name.length > 25 ? n.name.slice(0, 24) + '…' : n.name),
      svgEl('text', { y: 51, 'text-anchor': 'middle', class: 'node-id' }, n.id));
    attachInteractive(g, title, () => inspect('nodes', n.id));
    svg.append(g);
  }

  const legend = e('div', { class: 'legend' },
    ...Object.values(CATEGORY).filter(([_, label]) =>
      ['Supplier', 'Collection', 'Processing', 'Market'].includes(label))
      .map(([key, label]) => e('span', {}, e('i', { class: key }), label)),
    e('span', {}, e('i', { class: `line ${solution ? 'active' : ''}` }), solution ? 'Positive flow' : 'Enabled route'));
  const tools = compact ? null : e('div', { class: 'network-filters' },
    selectField('Product', [['', 'All products'], ...p.products.map((r) => [r.id, r.name])], state.product, (v) => update('product', v), 'network-product'),
    selectField('Node type', [['', 'All node types'], ...Object.keys(CATEGORY).map((x) => [x, x])], state.nodeKind, (v) => update('nodeKind', v), 'network-type'),
    selectField('Period', p.periods.map((r) => [r.id, r.name]), period || '', (v) => update('period', v), 'network-period'),
    solution?.scenarios.length > 1 ? selectField('Scenario', solution.scenarios.map((r) => [r.id ?? '', r.name]), details?.id ?? '', (v) => update('scenario', v), 'network-scenario') : null);
  return e('div', { class: 'network-widget' }, tools,
    e('div', { class: 'network-canvas' },
      e('span', { class: 'map-basis' }, geographic ? 'Coordinate view' : 'Network schematic'),
      nodes.length ? svg : e('p', { class: 'empty-row quiet' }, 'No nodes match this view.'),
      p.nodes.length > SVG_LIMIT || p.routes.length > ROUTE_LIMIT ? e('small', { class: 'map-limit' }, `View limit ${SVG_LIMIT} nodes and ${ROUTE_LIMIT} routes. Use filters and solver tables for the rest.`) : null),
    legend);
}
