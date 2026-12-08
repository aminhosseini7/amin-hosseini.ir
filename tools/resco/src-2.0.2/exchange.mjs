import { cleanRecord, MAX_FILE_BYTES, normalizeProject, SCHEMA, SETTINGS, TABLES } from './project.mjs';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const XML_BASE = 'http://schemas.openxmlformats.org';
const OFFICE = `${XML_BASE}/officeDocument/2006/relationships`;
const PKG = `${XML_BASE}/package/2006/relationships`;
const SS = `${XML_BASE}/spreadsheetml/2006/main`;
const CONTENT = `${XML_BASE}/package/2006/content-types`;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const escapeXml = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function parseCsv(data) {
  const text = data.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let reading = 'plain';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (reading === 'quoted') {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += c; i++; }
      else reading = 'closed';
    } else if (c === ',' || c === '\r' || c === '\n') {
      row.push(field);
      field = '';
      reading = 'plain';
      if (c !== ',') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        rows.push(row);
        row = [];
        if (rows.length > 12001) throw new Error('CSV exceeds 12,000 data rows.');
      }
    } else if (c === '"' && field === '' && reading === 'plain') reading = 'quoted';
    else if (c === '"' || reading === 'closed') throw new Error('Invalid CSV quoting.');
    else field += c;
  }
  if (reading === 'quoted') throw new Error('Unclosed quote in CSV.');
  if (field || row.length || reading === 'closed') rows.push([...row, field]);
  if (rows.length > 12001) throw new Error('CSV exceeds 12,000 data rows.');
  return rows;
}

export function toCsv(rows) {
  return rows.map((row) => row.map((value) => {
    const text = value == null ? '' : String(value);
    const safe = typeof value === 'string' && /^(?:[\t\r\n]|\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20])/.test(text) ? "'" + text : text;
    return '"' + safe.replace(/"/g, '""') + '"';
  }).join(',')).join('\r\n') + '\r\n';
}

export function importRows(rows, fields) {
  if (!rows.length) return [];
  const keys = rows[0].map((v) => String(v ?? '').trim());
  while (keys.at(-1) === '') keys.pop();
  if (!keys.length || keys.some((k) => !fields.some((f) => f.key === k)) || new Set(keys).size !== keys.length) {
    throw new Error('Unrecognized or repeated table header. Use the field keys from the template.');
  }
  return rows.slice(1).flatMap((row, i) => {
    if (!row.some((v) => v !== null && v !== undefined && v !== '')) return [];
    if (row.slice(keys.length).some((v) => v !== null && v !== undefined && v !== '')) throw new Error(`Row ${i + 2} contains values past the last header.`);
    try { return [cleanRecord(Object.fromEntries(keys.map((key, ix) => [key, row[ix]])), fields, { convert: true })]; }
    catch (error) { throw new Error(`Row ${i + 2}. ${error.message}`); }
  });
}

export function tableRows(records, fields) {
  return [fields.map((f) => f.key), ...records.map((r) => fields.map((f) => r[f.key]))];
}

export function projectSheets(project) {
  return [
    ['Project', [['key', 'value'], ['schemaVersion', SCHEMA], ...SETTINGS.map((f) => [f.key, project.settings[f.key]])]],
    ...Object.entries(TABLES).map(([key, tab]) => [tab.sheet, tableRows(project[key], tab.fields)]),
  ];
}

export function projectFromSheets(sheets) {
  const header = sheets.get('Project');
  if (header?.[0]?.[0] !== 'key' || header?.[0]?.[1] !== 'value') throw new Error('The workbook needs a Project sheet with key and value headers.');
  const settings = Object.create(null);
  let schemaVersion;
  for (const [key, v] of header.slice(1)) {
    if (key == null || key === '') continue;
    if (key === 'schemaVersion') {
      if (schemaVersion !== undefined) throw new Error('Repeated schemaVersion in Project.');
      schemaVersion = Number(v);
    } else {
      if (Object.hasOwn(settings, key)) throw new Error(`Repeated setting ${key}.`);
      if (!SETTINGS.some((f) => f.key === key)) throw new Error(`Unknown project setting ${key}.`);
      settings[key] = v;
    }
  }
  const raw = { schemaVersion, settings: cleanRecord(settings, SETTINGS, { convert: true }) };
  for (const [key, table] of Object.entries(TABLES)) {
    try { raw[key] = importRows(sheets.get(table.sheet) ?? [], table.fields); }
    catch (error) { throw new Error(`${table.sheet}. ${error.message}`); }
  }
  return normalizeProject(raw);
}

const CRCTABLE = Uint32Array.from({ length: 256 }, (_, i) => {
  let h = i;
  for (let j = 0; j < 8; j++) h = h & 1 ? 0xedb88320 ^ (h >>> 1) : h >>> 1;
  return h >>> 0;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRCTABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
const HEADER = { local: 0x04034b50, central: 0x02014b50, end: 0x06054b50 };

export function zipStored(files) {
  const parts = [];
  const directory = [];
  let offset = 0;
  let dirSize = 0;
  for (const [name, content] of files) {
    const key = encoder.encode(name);
    const data = typeof content === 'string' ? encoder.encode(content) : content;
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, HEADER.local, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x800, true);
    local.setUint16(12, 33, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, key.length, true);
    parts.push(local.buffer, key, data);
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, HEADER.central, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(8, 0x800, true);
    central.setUint16(14, 33, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, data.length, true);
    central.setUint32(24, data.length, true);
    central.setUint16(28, key.length, true);
    central.setUint32(42, offset, true);
    directory.push(central.buffer, key);
    dirSize += 46 + key.length;
    offset += 30 + key.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, HEADER.end, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  return [...parts, ...directory, end.buffer];
}

const MAX_EXPANDED = 32 * 1024 * 1024;
const zipError = () => new Error('Invalid or unsupported XLSX ZIP container.');

async function inflate(raw, expected) {
  let reader;
  try { reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); }
  catch { throw new Error('This browser cannot decompress XLSX. Use a current browser, JSON or CSV.'); }
  const out = new Uint8Array(expected);
  let cursor = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (cursor + value.length > expected) throw zipError();
      out.set(value, cursor);
      cursor += value.length;
    }
    if (cursor !== expected) throw zipError();
    return out;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function openZip(buffer) {
  if (buffer.byteLength < 22 || buffer.byteLength > MAX_FILE_BYTES) throw zipError();
  const b = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const i16 = (at) => view.getUint16(at, true);
  const i32 = (at) => view.getUint32(at, true);
  let tail = b.length - 22;
  const min = Math.max(0, tail - 65535);
  while (tail >= min && (i32(tail) !== HEADER.end || tail + 22 + i16(tail + 20) !== b.length)) tail--;
  if (tail < min || i16(tail + 4) !== 0 || i16(tail + 6) !== 0) throw zipError();
  const count = i16(tail + 10);
  if (count < 1 || count > 192 || count !== i16(tail + 8)) throw zipError();
  const central = i32(tail + 16);
  if (central + i32(tail + 12) !== tail) throw zipError();
  let cursor = central;
  let expanded = 0;
  const files = new Map();
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > tail || i32(cursor) !== HEADER.central) throw zipError();
    const flags = i16(cursor + 8);
    const method = i16(cursor + 10);
    const crc = i32(cursor + 16);
    const size = i32(cursor + 20);
    const expected = i32(cursor + 24);
    const nameLength = i16(cursor + 28);
    const local = i32(cursor + 42);
    const next = cursor + 46 + nameLength + i16(cursor + 30) + i16(cursor + 32);
    if (next > tail || local + 30 > central || i32(local) !== HEADER.local || flags & 1 || ![0, 8].includes(method)) throw zipError();
    const name = decoder.decode(b.subarray(cursor + 46, cursor + 46 + nameLength));
    if (i16(local + 8) !== method || (i16(local + 6) & 1) || i16(local + 26) !== nameLength ||
      decoder.decode(b.subarray(local + 30, local + 30 + nameLength)) !== name || files.has(name)) throw zipError();
    const begin = local + 30 + nameLength + i16(local + 28);
    if (begin + size > central || name.includes('\\') || name.split('/').includes('..') || name.startsWith('/')) throw zipError();
    expanded += expected;
    if (expanded > MAX_EXPANDED) throw new Error('Workbook expands beyond the 32 MiB limit.');
    if (method === 0 && size !== expected) throw zipError();
    files.set(name, { begin, size, expected, method, crc });
    cursor = next;
  }
  if (cursor !== tail) throw zipError();
  return async (name) => {
    const entry = files.get(name);
    if (!entry) throw new Error(`Missing workbook part ${name}.`);
    const raw = b.subarray(entry.begin, entry.begin + entry.size);
    const result = entry.method === 0 ? raw : await inflate(raw, entry.expected);
    if (crc32(result) !== entry.crc) throw zipError();
    return decoder.decode(result);
  };
}

function xmlDocument(text) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('XML declarations for DTDs and entities are unsupported.');
  const xml = new DOMParser().parseFromString(text, 'application/xml');
  if (xml.getElementsByTagNameNS('*', 'parsererror').length) throw new Error('Malformed workbook XML.');
  return xml;
}
const nodes = (x, name) => Array.from(x.getElementsByTagNameNS('*', name));
const readText = (x) => nodes(x, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');

function column(ref) {
  const match = /^([A-Z]{1,3})[1-9][0-9]*$/.exec(ref);
  if (!match) throw new Error('Invalid workbook cell reference.');
  const i = [...match[1]].reduce((n, c) => 26 * n + c.charCodeAt(0) - 64, 0) - 1;
  if (i >= 64) throw new Error('Input sheets support up to 64 columns.');
  return i;
}

function xmlRows(doc, strings) {
  const rows = nodes(doc, 'row');
  if (rows.length > 12001) throw new Error('Workbook sheet exceeds 12,000 data rows.');
  return rows.map((r) => {
    const cells = [];
    for (const c of nodes(r, 'c')) {
      const i = column(c.getAttribute('r'));
      if (i in cells) throw new Error('Repeated workbook cell.');
      if (nodes(c, 'f').length) throw new Error('Formula cells are unsupported. Paste values in the input workbook.');
      const type = c.getAttribute('t');
      const v = nodes(c, 'v')[0]?.textContent;
      if (type === 'e') throw new Error('An input cell contains an Excel error.');
      if (type === 'inlineStr') cells[i] = readText(c);
      else if (v === undefined) cells[i] = null;
      else if (type === 's') {
        if (!/^\d+$/.test(v) || Number(v) >= strings.length) throw new Error('Invalid shared string index.');
        cells[i] = strings[Number(v)];
      } else if (type === 'b') {
        if (v !== '0' && v !== '1') throw new Error('Invalid boolean input.');
        cells[i] = v === '1';
      } else if (type === 'str' || type === 'd') cells[i] = v;
      else {
        const number = Number(v);
        if (v.trim() === '' || !Number.isFinite(number)) throw new Error('Invalid workbook number.');
        cells[i] = number;
      }
    }
    return Array.from(cells, (c) => c ?? null);
  });
}

export async function readXlsx(buffer) {
  const read = openZip(buffer);
  const book = xmlDocument(await read('xl/workbook.xml'));
  const rel = xmlDocument(await read('xl/_rels/workbook.xml.rels'));
  const relations = new Map(nodes(rel, 'Relationship').map((r) => [r.getAttribute('Id'), r]));
  const part = (r) => {
    const target = r?.getAttribute('Target') ?? '';
    if (r?.getAttribute('TargetMode') === 'External' || !/^(?:\/xl\/)?[A-Za-z0-9_./-]+\.xml$/.test(target) || target.split('/').includes('..')) {
      throw new Error('Unsupported workbook relationship.');
    }
    return target.startsWith('/') ? target.slice(1) : 'xl/' + target;
  };
  const shared = [...relations.values()].find((r) => r.getAttribute('Type')?.endsWith('/sharedStrings'));
  const strings = shared ? nodes(xmlDocument(await read(part(shared))), 'si').map(readText) : [];
  const known = new Set(['Project', ...Object.values(TABLES).map((t) => t.sheet)]);
  const sheets = new Map();
  for (const sheet of nodes(book, 'sheet')) {
    const name = sheet.getAttribute('name');
    if (!known.has(name)) continue;
    if (sheets.has(name)) throw new Error(`Repeated workbook sheet ${name}.`);
    const id = sheet.getAttributeNS(OFFICE, 'id') || sheet.getAttribute('r:id');
    sheets.set(name, xmlRows(xmlDocument(await read(part(relations.get(id)))), strings));
  }
  return projectFromSheets(sheets);
}

function colName(i) {
  let name = '';
  for (i++; i; i = Math.floor((i - 1) / 26)) name = String.fromCharCode(65 + (i - 1) % 26) + name;
  return name;
}

function sheetXml(rows) {
  const data = rows.map((row, i) => {
    const cells = row.map((value, c) => {
      if (value === null || value === undefined || value === '') return '';
      const addr = colName(c) + (i + 1);
      if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${addr}"><v>${value}</v></c>`;
      if (typeof value === 'boolean') return `<c r="${addr}" t="b"><v>${Number(value)}</v></c>`;
      const safe = escapeXml(String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''));
      return `<c r="${addr}" t="inlineStr"><is><t xml:space="preserve">${safe}</t></is></c>`;
    }).join('');
    return `<row r="${i + 1}">${cells}</row>`;
  }).join('');
  return `${XML}<worksheet xmlns="${SS}"><sheetData>${data}</sheetData></worksheet>`;
}

export function createXlsx(sheets) {
  const members = sheets.map(([name, rows], index) => ({ name, rows, id: index + 1, part: `worksheets/sheet${index + 1}.xml` }));
  const files = [
    ['[Content_Types].xml', `${XML}<Types xmlns="${CONTENT}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${members.map((m) => `<Override PartName="/xl/${m.part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${SS}" xmlns:r="${OFFICE}"><sheets>${members.map((m) => `<sheet name="${escapeXml(m.name)}" sheetId="${m.id}" r:id="rId${m.id}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${PKG}">${members.map((m) => `<Relationship Id="rId${m.id}" Type="${OFFICE}/worksheet" Target="${m.part}"/>`).join('')}</Relationships>`],
    ...members.map((m) => ['xl/' + m.part, sheetXml(m.rows)]),
  ];
  return new Blob(zipStored(files), { type: XLSX_TYPE });
}

export function download(name, content, type = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
