// Builds the all-station train data from the KAI Commuter GAPEKA 2026 timetable PDFs:
//   src/lib/trains/trips.json          every train and its stop times
//   src/lib/trains/tripSegments.json   the track between each pair of consecutive stops
//
// Usage:
//   pdftotext -table "<Jabodetabek>.pdf" jabo.txt
//   pdftotext -table "<Merak>.pdf" merak.txt
//   node scripts/build-all-trains.mjs jabo.txt merak.txt
//
// Each time is placed in its station column by its position on the page, so empty cells are safe.
// The Nambo trains are already in the Jabodetabek PDF. The script fails on anything it cannot place.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const inputs = process.argv.slice(2);
if (inputs.length === 0) {
  console.error('usage: node scripts/build-all-trains.mjs <timetable.txt> [...]');
  process.exit(1);
}

// PDF station codes -> app station names (src/lib/mock/krlStations.ts).
const NAMES = {
  NMO: 'Nambo', CBN: 'Cibinong', PDRG: 'Pondok Rajeg', BOO: 'Bogor', CLT: 'Cilebut', BJD: 'Bojong Gede',
  CTA: 'Citayam', DP: 'Depok', DPB: 'Depok Baru', POC: 'Pondok Cina', UI: 'Universitas Indonesia',
  UP: 'Universitas Pancasila', LNA: 'Lenteng Agung', TNT: 'Tanjung Barat', PSM: 'Pasar Minggu',
  PSMB: 'Pasar Minggu Baru', DRN: 'Duren Kalibata', CW: 'Cawang', TEB: 'Tebet', MRI: 'Manggarai',
  CKI: 'Cikini', GDD: 'Gondangdia', JUA: 'Juanda', SW: 'Sawah Besar', MGB: 'Mangga Besar',
  JAY: 'Jayakarta', JAKK: 'Jakarta Kota',
  CKR: 'Cikarang', TLM: 'Metland Telaga Murni', CIT: 'Cibitung', TB: 'Tambun', BKST: 'Bekasi Timur',
  BKS: 'Bekasi', KRI: 'Kranji', CUK: 'Cakung', KLDB: 'Klender Baru', BUA: 'Buaran', KLD: 'Klender',
  JNG: 'Jatinegara', MTR: 'Matraman', SUD: 'Sudirman', SUDB: 'BNI City', THB: 'Tanah Abang', DU: 'Duri',
  AK: 'Angke', KPB: 'Kampung Bandan', RJW: 'Rajawali', KMO: 'Kemayoran', PSE: 'Pasar Senen',
  GST: 'Gang Sentiong', KMT: 'Kramat', POK: 'Pondok Jati',
  RK: 'Rangkasbitung', CTR: 'Citeras', MJ: 'Maja', CKY: 'Cikoya', TGS: 'Tigaraksa', TEJ: 'Tenjo',
  DAR: 'Daru', CJT: 'Cilejit', PRP: 'Parung Panjang', JTK: 'Jatake', CC: 'Cicayur', CSK: 'Cisauk',
  SRP: 'Serpong', RU: 'Rawa Buntu', SDM: 'Sudimara', JMU: 'Jurang Mangu', PDJ: 'Pondok Ranji',
  KBY: 'Kebayoran', PLM: 'Palmerah',
  TNG: 'Tangerang', THI: 'Tanah Tinggi', BPR: 'Batu Ceper', PI: 'Poris', KDS: 'Kalideres',
  RW: 'Rawa Buaya', BOI: 'Bojong Indah', TKO: 'Taman Kota', PSG: 'Pesing', GRG: 'Grogol',
  AC: 'Ancol', TPK: 'Tanjung Priok',
  JBU: 'Jambu Baru', CT: 'Catang', CKL: 'Cikeusal', WLT: 'Walantaka', SG: 'Serang', KRA: 'Karangantu',
  TOJB: 'Tonjong Baru', CLG: 'Cilegon', KEN: 'Krenceng', MER: 'Merak',
};
// Columns where KRL trains pass without stopping.
const PASS_ONLY = new Set(['GMR', 'JIS']);
const WEEKEND_CANCELLED = /Sabtu\/Minggu\/Libur/;
const TIME = /^([01]\d|2[0-3])[:.]([0-5]\d)$/;
const isCode = (t) => t in NAMES || PASS_ONLY.has(t);

/** Line and direction label from the first and last column of a table. */
function describe(codes) {
  const has = (c) => codes.includes(c);
  const first = codes[0];
  const last = codes[codes.length - 1];
  if (has('MER')) return ['merak', NAMES[last]];
  if (has('TPK')) return ['tanjung_priok', NAMES[last]];
  if (has('TNG')) return ['tangerang', NAMES[last]];
  if (has('PLM')) return ['rangkasbitung', last === 'THB' ? 'Tanah Abang' : 'Rangkasbitung'];
  if (has('CKR')) return ['cikarang', first === 'CKR' ? 'Tanah Abang/Kampung Bandan' : 'Bekasi/Cikarang'];
  if (has('CTA')) return ['bogor', last === 'JAKK' ? 'Jakarta Kota' : 'Bogor/Depok/Nambo'];
  throw new Error(`unknown table ${codes.join(' ')}`);
}

function readPages(path) {
  return readFileSync(path, 'utf8')
    .split('\f')
    .map((page) =>
      page.split(/\r?\n/).flatMap((line, index) =>
        // x is the character column where the word starts; -table keeps columns aligned.
        [...line.matchAll(/\S+/g)].map((m) => ({ x: m.index, y: index * 10, text: m[0] })),
      ),
    );
}

/** Words grouped into visual rows, top to bottom, each left to right. */
function toRows(words) {
  const rows = [];
  for (const w of [...words].sort((a, b) => a.y - b.y)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(w.y - row.y) < 2.5) row.words.push(w);
    else rows.push({ y: w.y, words: [w] });
  }
  rows.forEach((r) => r.words.sort((a, b) => a.x - b.x));
  return rows;
}

/**
 * Where each header column's times really start. A header label can sit off its column, so when a
 * page has exactly one start position per column, those positions are used in order.
 */
function alignColumns(tables, rows) {
  const columns = tables.flat();
  const starts = [
    ...new Set(
      rows.flatMap((r) => {
        const cells = r.words.filter((w) => TIME.test(w.text) || w.text === 'Ls');
        return cells.length >= 2 ? cells.map((w) => w.x) : [];
      }),
    ),
  ].sort((a, b) => a - b);
  if (starts.length !== columns.length) return tables;
  let next = 0;
  return tables.map((table) => table.map((c) => ({ ...c, x: starts[next++] })));
}

/** A header row holds the station codes; side-by-side tables are split where a code repeats. */
function headerTables(row) {
  const codes = row.words
    .map((w) => ({ x: w.x, code: w.text.replace(/^\(|\)$/g, '') }))
    .filter((w) => isCode(w.code));
  if (codes.length < 4 || codes.length < row.words.length * 0.7) return null;
  const tables = [[]];
  const seen = new Set();
  for (const c of codes) {
    if (seen.has(c.code)) {
      tables.push([]);
      seen.clear();
    }
    seen.add(c.code);
    tables[tables.length - 1].push(c);
  }
  return tables;
}

const trips = [];
const problems = [];

for (const input of inputs) {
  let tables = null;
  for (const [pageNo, words] of readPages(input).entries()) {
    const rows = toRows(words);
    // A page's header may sit below its rows in the PDF text but is above them on the page.
    for (const row of rows) {
      const header = headerTables(row);
      if (header) {
        tables = alignColumns(header, rows);
        continue;
      }
      if (!tables) continue;

      tables.forEach((columns, index) => {
        const gap = (columns[columns.length - 1].x - columns[0].x) / (columns.length - 1);
        const left = columns[0].x - gap / 2;
        const right = columns[columns.length - 1].x + gap / 2;
        const previousRight = index === 0 ? -Infinity : tables[index - 1].at(-1).x + gap / 2;
        const nextLeft = index === tables.length - 1 ? Infinity : tables[index + 1][0].x - gap / 2;

        const cells = row.words.filter((w) => w.x >= left && w.x <= right && (TIME.test(w.text) || w.text === 'Ls'));
        if (!cells.some((c) => TIME.test(c.text))) return;
        const before = row.words.filter((w) => w.x > previousRight && w.x < left).map((w) => w.text);
        const after = row.words.filter((w) => w.x > right && w.x < nextLeft).map((w) => w.text).join(' ');
        const trainAt = before.findIndex((t, i) => i > 0 && /^\d{3,4}[A-Z]?$/.test(t));
        if (trainAt < 0) {
          problems.push(`${input} p${pageNo + 1}: no train number in "${before.join(' ')}"`);
          return;
        }

        const stops = [];
        let previous = null;
        let offset = 0;
        const used = new Set();
        const placed = cells
          .map((cell) => {
            const column = columns.reduce((a, b) => (Math.abs(b.x - cell.x) < Math.abs(a.x - cell.x) ? b : a));
            return { ...cell, code: column.code, order: columns.indexOf(column) };
          })
          .sort((a, b) => a.order - b.order);
        for (const cell of placed) {
          if (used.has(cell.code)) problems.push(`${input} p${pageNo + 1}: two times in ${cell.code} for ${before.join(' ')}`);
          used.add(cell.code);
          const m = TIME.exec(cell.text);
          if (!m || PASS_ONLY.has(cell.code)) continue;
          let minute = Number(m[1]) * 60 + Number(m[2]) + offset;
          if (previous === null && minute < 180) {
            offset = 1440;
            minute += 1440;
          } else if (previous !== null && minute < previous) {
            if (previous - minute > 720) {
              offset += 1440;
              minute += 1440;
            } else {
              problems.push(`${input} p${pageNo + 1}: time goes backwards at ${cell.code} for ${before.join(' ')}`);
            }
          }
          previous = minute;
          stops.push([cell.code, minute]);
        }
        if (stops.length < 2) return;

        const [line, direction] = describe(columns.map((c) => c.code));
        const rest = before.slice(trainAt + 1);
        // "5505 - 5506": the second number belongs to the train, not the route.
        const second = rest[0] === '-' && /^\d{4}$/.test(rest[1]) ? ` - ${rest.splice(0, 2)[1]}` : '';
        const relasi = rest.join(' ').replace('Commuter Line Merak ', '');
        trips.push({
          train: before[trainAt] + second,
          relasi,
          line,
          direction,
          days: WEEKEND_CANCELLED.test(after) ? ['weekday'] : ['weekday', 'weekend'],
          stops,
        });
      });
    }
  }
}

// Track between consecutive stops, along the OSM line geometry.
const coords = JSON.parse(readFileSync(join(root, 'src/lib/mock/krlCoordinates.json'), 'utf8'));
const geometry = JSON.parse(readFileSync(join(root, 'src/lib/map/krl-lines.json'), 'utf8'));

function haversine([lat1, lon1], [lat2, lon2]) {
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}

const nodeId = (p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;

// One graph of all KRL track: trains also run over sections tagged as another line.
const points = new Map();
const edges = new Map();
function link(a, b) {
  const d = haversine(a, b);
  for (const [x, y] of [[nodeId(a), nodeId(b)], [nodeId(b), nodeId(a)]]) {
    if (!edges.has(x)) edges.set(x, new Map());
    edges.get(x).set(y, d);
  }
}
const ends = [];
for (const path of geometry.flatMap((l) => l.paths)) {
  path.forEach((p) => points.set(nodeId(p), p));
  for (let i = 1; i < path.length; i += 1) link(path[i - 1], path[i]);
  ends.push(path[0], path[path.length - 1]);
}
for (let i = 0; i < ends.length; i += 1) {
  for (let j = i + 1; j < ends.length; j += 1) if (haversine(ends[i], ends[j]) < 30) link(ends[i], ends[j]);
}

const nearest = (target) => {
  let best = null;
  let distance = Infinity;
  for (const [id, p] of points) {
    const d = haversine(p, target);
    if (d < distance) [best, distance] = [id, d];
  }
  return { id: best, distance };
};

function shortestPath(from, to, limit) {
  const dist = new Map([[from, 0]]);
  const prev = new Map();
  const open = new Set([from]);
  while (open.size) {
    let u = null;
    for (const id of open) if (u === null || dist.get(id) < dist.get(u)) u = id;
    open.delete(u);
    if (u === to) {
      const ids = [to];
      while (ids[0] !== from) ids.unshift(prev.get(ids[0]));
      return ids.map((id) => points.get(id));
    }
    for (const [v, w] of edges.get(u) ?? []) {
      const next = dist.get(u) + w;
      if (next <= limit && next < (dist.get(v) ?? Infinity)) {
        dist.set(v, next);
        prev.set(v, u);
        open.add(v);
      }
    }
  }
  return null;
}

const segments = {};
const straightLines = [];
for (const trip of trips) {
  for (let i = 1; i < trip.stops.length; i += 1) {
    const [from, to] = [trip.stops[i - 1][0], trip.stops[i][0]];
    if (segments[`${from}-${to}`] || segments[`${to}-${from}`]) continue;
    const a = coords[NAMES[from]];
    const b = coords[NAMES[to]];
    if (!a || !b) {
      problems.push(`no coordinates for ${from} or ${to}`);
      continue;
    }
    const start = nearest(a);
    const end = nearest(b);
    const path =
      start.distance < 400 && end.distance < 400 ? shortestPath(start.id, end.id, haversine(a, b) * 2.5 + 500) : null;
    if (!path || path.length < 2) straightLines.push(`${from}-${to}`);
    segments[`${from}-${to}`] = path && path.length >= 2 ? path : [a, b];
  }
}

if (problems.length) {
  console.error([...new Set(problems)].slice(0, 40).join('\n'));
  console.error(`${problems.length} problems`);
  process.exit(1);
}

writeFileSync(join(root, 'src/lib/trains/trips.json'), `${JSON.stringify({ validFrom: '2026-12-01', names: NAMES, trips })}\n`);
writeFileSync(join(root, 'src/lib/trains/tripSegments.json'), `${JSON.stringify(segments)}\n`);

const count = {};
for (const t of trips) count[`${t.line} -> ${t.direction}`] = (count[`${t.line} -> ${t.direction}`] ?? 0) + 1;
console.log(count);
console.log('trips', trips.length, 'segments', Object.keys(segments).length, 'drawn straight', straightLines);
const stopped = new Set(trips.flatMap((t) => t.stops.map((s) => NAMES[s[0]])));
console.log('stations without any train', Object.keys(coords).filter((n) => !stopped.has(n)));
