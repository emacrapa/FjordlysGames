// Fjordlys Pixel: our own bitmap display font (5×7 capitals), written out as a TrueType file with no dependencies.
//   node _brand/tools/build-pixel-font.mjs   →  fonts/FjordlysPixel.ttf
// Lowercase letters map to the capitals. One font pixel = 1/8 em: use sizes that are multiples of 8px.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const G = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#', B: '####./#...#/#...#/####./#...#/#...#/####.', C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.', E: '#####/#..../#..../####./#..../#..../#####', F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.', H: '#...#/#...#/#...#/#####/#...#/#...#/#...#', I: '###/.#./.#./.#./.#./.#./###',
  J: '..###/...#./...#./...#./#..#./#..#./.##..', K: '#...#/#..#./#.#../##.../#.#../#..#./#...#', L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....', Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.', T: '#####/..#../..#../..#../..#../..#../..#..', U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '#####/....#/...#./..#../.#.../#..../#####',
  'Æ': '.####/#.#../#.#../#####/#.#../#.#../#.###', 'Ø': '.##.#/#..#./#.###/#.#.#/###.#/.#..#/#.##.', 'Å': '..#../.#.#./..#../.###./#...#/#####/#...#',
  0: '.###./#...#/#..##/#.#.#/##..#/#...#/.###.', 1: '..#../.##../..#../..#../..#../..#../.###.', 2: '.###./#...#/....#/...#./..#../.#.../#####',
  3: '####./....#/....#/.###./....#/....#/####.', 4: '...#./..##./.#.#./#..#./#####/...#./...#.', 5: '#####/#..../####./....#/....#/#...#/.###.',
  6: '.###./#..../#..../####./#...#/#...#/.###.', 7: '#####/....#/...#./..#../.#.../.#.../.#...', 8: '.###./#...#/#...#/.###./#...#/#...#/.###.',
  9: '.###./#...#/#...#/.####/....#/....#/.###.',
  '.': './././././#/#', ',': '../../../../.#/.#/#.', ':': './#/#/././#/#', ';': '../.#/.#/../.#/.#/#.', '!': '#/#/#/#/#/./#', '?': '.###./#...#/....#/...#./..#../...../..#..',
  "'": '#/#/./././.', '’': '#/#/./././.', '"': '#.#/#.#/.../.../.../...', '-': '..../..../..../####/..../..../....', '–': '...../...../...../#####/...../...../.....', '—': '......./......./......./#######/......./......./.......',
  '+': '...../..#../..#../#####/..#../..#../.....', '&': '.##../#..#./#..#./.##../#.#.#/#..#./.##.#', '/': '....#/....#/...#./..#../.#.../#..../#....',
  '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.', '·': './././#/././.', '…': '...../...../...../...../...../#.#.#/#.#.#', '©': '.###./#...#/#.##./#.#../#.##./#...#/.###.',
  '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.', '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.', '→': '...../..#../...#./#####/...#./..#../.....', '←': '...../..#../.#.../#####/.#.../..#../.....',
};

const PX = 100, glyphs = [{ cps: [], rows: ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#####'] }, { cps: [32, 160], rows: ['...'] }];
for (const [ch, art] of Object.entries(G)) {
  const cps = [ch.codePointAt(0)]; const low = ch.toLowerCase(); if (low !== ch) cps.push(low.codePointAt(0));
  glyphs.push({ cps, rows: art.split('/') });
}

const u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16BE(v & 0xffff); return b; };
const i16 = (v) => { const b = Buffer.alloc(2); b.writeInt16BE(v); return b; };
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; };
const cat = (...a) => Buffer.concat(a);

let maxPoints = 0, maxContours = 0, bbox = [0, -100, 0, 800];
const glyf = [], loca = [0], hmtx = []; let offset = 0;
for (const g of glyphs) {
  const w = Math.max(...g.rows.map((r) => r.length)), rects = [];
  g.rows.forEach((row, j) => { let i = 0; while (i < row.length) { if (row[i] !== '#') { i++; continue; } let k = i; while (row[k] === '#') k++; const y1 = (7 - j) * PX; rects.push([i * PX, y1 - PX, k * PX, y1]); i = k; } });
  const advance = (w + 1) * PX; let data = Buffer.alloc(0), lsb = 0;
  if (rects.length) {
    const xs = rects.flatMap((r) => [r[0], r[2]]), ys = rects.flatMap((r) => [r[1], r[3]]);
    const pts = rects.flatMap(([a, b, c, d]) => [[a, b], [a, d], [c, d], [c, b]]);
    maxPoints = Math.max(maxPoints, pts.length); maxContours = Math.max(maxContours, rects.length); bbox[2] = Math.max(bbox[2], Math.max(...xs)); lsb = Math.min(...xs);
    let px = 0, py = 0; const dx = [], dy = [];
    for (const [x, y] of pts) { dx.push(i16(x - px)); dy.push(i16(y - py)); px = x; py = y; }
    data = cat(i16(rects.length), i16(Math.min(...xs)), i16(Math.min(...ys)), i16(Math.max(...xs)), i16(Math.max(...ys)),
      ...rects.map((_, i) => u16(i * 4 + 3)), u16(0), Buffer.alloc(pts.length, 1), ...dx, ...dy);
    if (data.length % 4) data = cat(data, Buffer.alloc(4 - (data.length % 4)));
  }
  glyf.push(data); offset += data.length; loca.push(offset); hmtx.push(cat(u16(advance), i16(lsb)));
}

const map = []; glyphs.forEach((g, gid) => g.cps.forEach((cp) => map.push([cp, gid]))); map.sort((a, b) => a[0] - b[0]); map.push([0xffff, 0]);
const n = map.length, pow = 2 ** Math.floor(Math.log2(n));
const sub = cat(u16(4), u16(16 + n * 8), u16(0), u16(n * 2), u16(pow * 2), u16(Math.log2(pow)), u16((n - pow) * 2),
  ...map.map(([cp]) => u16(cp)), u16(0), ...map.map(([cp]) => u16(cp)), ...map.map(([cp, gid]) => u16(cp === 0xffff ? 1 : gid - cp)), ...map.map(() => u16(0)));
const cmap = cat(u16(0), u16(1), u16(3), u16(1), u32(12), sub);

const avg = Math.round(hmtx.reduce((s, h) => s + h.readUInt16BE(0), 0) / hmtx.length);
const head = cat(u32(0x00010000), u32(0x00010000), u32(0), u32(0x5f0f3cf5), u16(0x000b), u16(800), Buffer.alloc(16), i16(bbox[0]), i16(bbox[1]), i16(bbox[2]), i16(bbox[3]), u16(0), u16(8), i16(2), i16(1), i16(0));
const hhea = cat(u32(0x00010000), i16(800), i16(-200), i16(0), u16(800), i16(0), i16(0), i16(bbox[2]), i16(1), i16(0), i16(0), Buffer.alloc(8), i16(0), u16(glyphs.length));
const maxp = cat(u32(0x00010000), u16(glyphs.length), u16(maxPoints), u16(maxContours), u16(0), u16(0), u16(2), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0));
const os2 = cat(u16(4), i16(avg), u16(400), u16(5), u16(0), i16(500), i16(500), i16(0), i16(100), i16(500), i16(500), i16(0), i16(400), i16(100), i16(300), i16(0), Buffer.alloc(10),
  u32(0x80000003), u32(0), u32(0), u32(0), Buffer.from('FJLY'), u16(0x40), u16(32), u16(0xfffd), i16(800), i16(-200), i16(0), u16(800), u16(200), u32(1), u32(0), i16(500), i16(700), u16(0), u16(32), u16(0));
const names = [[1, 'Fjordlys Pixel'], [2, 'Regular'], [3, 'Fjordlys Pixel 1.0'], [4, 'Fjordlys Pixel'], [5, 'Version 1.0'], [6, 'FjordlysPixel-Regular'], [0, 'Copyright 2026 Fjordlys Games']].sort((a, b) => a[0] - b[0]);
let strOff = 0; const strs = [], recs = names.map(([id, s]) => { const b = Buffer.from(s, 'utf16le').swap16(); const r = cat(u16(3), u16(1), u16(0x409), u16(id), u16(b.length), u16(strOff)); strOff += b.length; strs.push(b); return r; });
const name = cat(u16(0), u16(names.length), u16(6 + names.length * 12), ...recs, ...strs);
const post = cat(u32(0x00030000), u32(0), i16(-100), i16(50), u32(0), u32(0), u32(0), u32(0), u32(0));

const tables = { 'OS/2': os2, cmap, glyf: cat(...glyf), head, hhea, hmtx: cat(...hmtx), loca: cat(...loca.map(u32)), maxp, name, post };
const tags = Object.keys(tables).sort();
const sum = (b) => { let s = 0; const p = b.length % 4 ? cat(b, Buffer.alloc(4 - (b.length % 4))) : b; for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };
const nt = tags.length, p2 = 2 ** Math.floor(Math.log2(nt));
let at = 12 + nt * 16; const dir = [], body = [];
for (const tag of tags) { const t = tables[tag], padded = t.length % 4 ? cat(t, Buffer.alloc(4 - (t.length % 4))) : t; dir.push(cat(Buffer.from(tag), u32(sum(t)), u32(at), u32(t.length))); body.push(padded); at += padded.length; }
const font = cat(u32(0x00010000), u16(nt), u16(p2 * 16), u16(Math.log2(p2)), u16(nt * 16 - p2 * 16), ...dir, ...body);
const headAt = font.readUInt32BE(12 + tags.indexOf('head') * 16 + 8);
font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, headAt + 8);
const out = fileURLToPath(new URL('../../fonts/FjordlysPixel.ttf', import.meta.url));
writeFileSync(out, font);
console.log('✓ fonts/FjordlysPixel.ttf', (font.length / 1024).toFixed(1), 'KB,', glyphs.length, 'glyphs');
