import { indexed, normalizeProject, routeDistance, validateProject } from './project.mjs';

const MAX_FEATURES = 4000;
const knownId = (id) => typeof id === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(id);
function coordinates(x) {
  if (!Array.isArray(x) || x.length < 2 || !Number.isFinite(x[0]) || !Number.isFinite(x[1]) ||
      Math.abs(x[0]) > 180 || Math.abs(x[1]) > 90) throw new Error('GeoJSON requires valid longitude and latitude coordinates.');
  return x.slice(0, 2);
}

export function applyGeoJSON(project, raw) {
  if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features) || raw.features.length > MAX_FEATURES) {
    throw new Error(`Use a GeoJSON FeatureCollection with at most ${MAX_FEATURES} features.`);
  }
  const nodes = new Map(project.nodes.map((n) => [n.id, n]));
  const routes = new Map(project.routes.map((r) => [r.id, r]));
  const imported = new Set();
  for (const feature of raw.features) {
    if (feature?.type !== 'Feature') throw new Error('Invalid GeoJSON feature.');
    const props = feature.properties ?? {};
    const id = feature.id ?? props.id;
    if (!knownId(id)) throw new Error('Every feature needs an ASCII identifier.');
    const key = feature.geometry?.type + '|' + id;
    if (imported.has(key)) throw new Error(`Repeated GeoJSON feature ${id}.`);
    imported.add(key);
    if (feature.geometry?.type === 'Point') {
      const [lon, lat] = coordinates(feature.geometry.coordinates);
      nodes.set(id, { ...(nodes.get(id) ?? { id, name: props.name ?? id, kind: props.kind ?? 'Other' }), lon, lat });
    } else if (feature.geometry?.type === 'LineString') {
      if (!Array.isArray(feature.geometry.coordinates) || feature.geometry.coordinates.length < 2 || feature.geometry.coordinates.length > 1000) {
        throw new Error('A route needs a LineString of 2–1,000 coordinates.');
      }
      feature.geometry.coordinates.forEach(coordinates);
      const old = routes.get(id);
      const fields = Object.fromEntries(['from', 'to', 'product', 'mode', 'capacity', 'distance', 'distanceBasis']
        .filter((k) => Object.hasOwn(props, k)).map((k) => [k, props[k]]));
      routes.set(id, { ...old, ...fields, id });
    } else throw new Error('Supported geometries are Point and LineString.');
  }
  const result = normalizeProject({ ...project, nodes: [...nodes.values()], routes: [...routes.values()] });
  const issues = validateProject(result, { forSolve: false }).issues;
  if (issues.length) throw new Error(issues[0]);
  return result;
}

export function exportGeoJSON(p) {
  const { nodes } = indexed(p);
  const coord = (r) => Number.isFinite(r?.lon) && Number.isFinite(r?.lat) ? [r.lon, r.lat] : null;
  const features = p.nodes.flatMap((n) => coord(n) ? [{
    type: 'Feature', id: n.id, geometry: { type: 'Point', coordinates: coord(n) },
    properties: { name: n.name, kind: n.kind },
  }] : []);
  for (const r of p.routes) {
    const from = coord(nodes.get(r.from));
    const to = coord(nodes.get(r.to));
    if (!from || !to) continue;
    const d = routeDistance(r, nodes);
    features.push({ type: 'Feature', id: r.id, geometry: { type: 'LineString', coordinates: [from, to] },
      properties: Object.fromEntries(['from', 'to', 'product', 'mode', 'capacity', 'distance', 'distanceBasis']
        .map((key) => [key, r[key]]).concat([['modeledDistanceKm', d.km], ['modeledDistanceBasis', d.basis]])) });
  }
  return { type: 'FeatureCollection', features };
}

export function applyMeasuredDistances(project, rows) {
  if (rows[0]?.join(',') !== 'routeId,distanceKm') throw new Error('Use the columns routeId,distanceKm for measured distances.');
  const known = new Set(project.routes.map((r) => r.id));
  const distances = new Map();
  for (const row of rows.slice(1)) {
    if (row.every((v) => !v.trim())) continue;
    const [id, value] = row.map((s) => s.trim());
    if (row.length !== 2 || !known.has(id) || distances.has(id) || !/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 1e6) {
      throw new Error('Measured distances need unique existing route IDs and finite nonnegative decimal kilometers.');
    }
    distances.set(id, Number(value));
  }
  return normalizeProject({ ...project, routes: project.routes.map((r) => distances.has(r.id) ? {
    ...r, distance: distances.get(r.id), distanceBasis: 'Road matrix',
  } : r) });
}
