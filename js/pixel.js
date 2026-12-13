/* Fjordlys Games — the pixel-art look. Everything here is DRAWN as pixel art on a small grid (about 320×180 on a landscape screen), it is not
   the classic picture shrunk: a hand-set logo, banded skies with dithering only at the seams, faceted mountains with snow and pine shores,
   red cabins, painted boats, a mirrored fjord. The skylines are the same real fjords as the classic look (FjordlysArt.fjordRidges).
   The art is scaled by a whole number of device pixels so every pixel stays square; the mountains and boats glide in device pixels.
     FjordlysPixel.create(canvas, { fjord }) → { fit(cw, ch, quality, dpr), render(t, opts), destroy(), size, fjordName }
     FjordlysPixel.logo() / .mark()          → small canvases for the page's own logos */
(function () {
  'use strict';
  const Art = window.FjordlysArt;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const u32 = (hex) => { const n = parseInt(hex.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n & 0xff00) | (n >> 16)) >>> 0; };   // little-endian RGBA
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')]; };

  /* ═════════ the logo, set by hand on a pixel grid: one weight (5 px), x-height 20, baseline on row 29 ═════════ */
  const LH = 39;
  const run = (set, x, y, a, b) => { for (let c = a; c <= b; c++) set(x + c, y); };
  const stem = (set, x, y0, y1, top = true, bottom = true) => { for (let y = y0; y <= y1; y++) { const cap = (y === y0 && top) || (y === y1 && bottom); run(set, x, y, cap ? 1 : 0, cap ? 3 : 4); } };
  const OUT = [6, 4, 3, 2, 1, 1, 0, 0, 0, 0], INN = [3, 1, 1, 0, 0];
  const ring = (set, x, y) => {
    for (let r = 0; r < 20; r++) {
      const o = OUT[Math.min(r, 19 - r)];
      for (let c = o; c <= 19 - o; c++) { if (r >= 5 && r <= 14) { const i = INN[Math.min(r - 5, 14 - r)]; if (c >= 5 + i && c <= 14 - i) continue; } set(x + c, y + r); }
    }
  };
  const S_ROWS = ['....#######....', '..###########..', '.#############.', '######...#####.', '#####.....###..', '#####..........', '######.........', '########.......', '.###########...', '..############.',
    '....###########', '.......########', '.........######', '..........#####', '..........#####', '.###.....######', '#####...######.', '##############.', '.############..', '...########....'];
  const BASE_GLYPHS = [
    (set) => { const x = 0; [[5, 9], [3, 10], [2, 10], [2, 10], [2, 9], [2, 7]].forEach(([a, b], i) => run(set, x, i, a, b)); stem(set, 2, 6, 29, false, true); [[1, 10], [0, 11], [0, 11], [0, 11], [1, 10]].forEach(([a, b], i) => run(set, x, 11 + i, a, b)); },
    (set) => { stem(set, 16, 10, 33, true, false); [[14, 20], [13, 20], [13, 20], [13, 19], [14, 17]].forEach(([a, b], i) => run(set, 0, 34 + i, a, b)); },
    (set) => ring(set, 23, 10),
    (set) => { stem(set, 45, 10, 29); [[6, 11], [4, 12], [2, 12], [0, 12], [0, 11], [0, 6], [0, 5]].forEach(([a, b], i) => run(set, 45, 10 + i, a, b)); },
    (set) => { ring(set, 60, 10); stem(set, 75, 0, 29, true, false); run(set, 75, 29, 0, 3); },
    (set) => stem(set, 82, 0, 29),
    (set) => {
      const x = 89, O = [5, 3, 2, 1, 1, 0, 0, 0, 0], I = [2, 1, 0, 0];
      stem(set, x, 10, 21, true, false); stem(set, x + 13, 10, 33, true, false);
      for (let y = 21; y <= 29; y++) { const o = O[29 - y]; for (let c = o; c <= 17 - o; c++) { if (y <= 24) { const i = I[24 - y]; if (c >= 5 + i && c <= 12 - i) continue; } set(x + c, y); } }
      [[12, 17], [9, 17], [8, 16], [8, 15], [9, 13]].forEach(([a, b], i) => run(set, x, 34 + i, a, b));
    },
    (set) => S_ROWS.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') set(109 + i, 10 + j); }),
  ];
  /* the pen: for each letter the paths it is written with (grid coordinates) */
  const circle = (cx, cy, r) => { const p = []; for (let i = 0; i <= 14; i++) { const a = -0.9 - (i / 14) * Math.PI * 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
  const BASE_PEN = [
    [0, [[10, 2], [5, 3], [4, 8], [4, 29]]], [0, [[0, 13], [11, 13]]], [1, [[18, 11], [18, 33], [17, 36], [14, 37]]], [2, circle(32.5, 19.5, 7.5)],
    [3, [[47, 29], [47, 12]]], [3, [[47, 16], [50, 13], [56, 12]]], [4, circle(69.5, 19.5, 7.5)], [4, [[77, 1], [77, 29]]], [5, [[84, 1], [84, 29]]],
    [6, [[91, 11], [91, 22], [95, 27], [100, 27], [104, 23]]], [6, [[104, 11], [104, 33], [102, 36], [98, 37]]],
    [7, [[121, 13], [116, 11], [111, 13], [112, 17], [117, 20], [121, 23], [120, 27], [115, 28], [110, 26]]],
  ];
  const WRITE0 = 0.9, WRITE1 = 3.0;
  /* a round brush of 5 pixels dragged along a path: the same stroke weight as the stems, so curves keep the weight of everything else */
  const brushDist = (x, y, segs) => { let best = 1e9; for (const [p, q] of segs) { const dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy, u = l ? clamp(((x - p[0]) * dx + (y - p[1]) * dy) / l) : 0; best = Math.min(best, Math.hypot(x - p[0] - dx * u, y - p[1] - dy * u)); } return best; };
  const strokeGlyph = (pts, skip) => (set) => {
    const segs = pts.slice(1).map((q, i) => [pts[i], q]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.floor(Math.min(...xs) - 3), x1 = Math.ceil(Math.max(...xs) + 3), y0 = Math.floor(Math.min(...ys) - 3), y1 = Math.ceil(Math.max(...ys) + 3), w = x1 - x0 + 1, h = y1 - y0 + 1, m = new Uint8Array(w * h);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (brushDist(x, y, segs) <= 2.52) m[(y - y0) * w + x - x0] = 1;
    const on = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? m[y * w + x] : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = on(x - 1, y) + on(x + 1, y) + on(x, y - 1) + on(x, y + 1); if (m[y * w + x] && n <= 1) m[y * w + x] = 0; else if (!m[y * w + x] && n >= 3) m[y * w + x] = 1; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && !(skip && skip(x + x0, y + y0))) set(x + x0, y + y0);
  };
  const arcPts = (cx, cy, r, a0, a1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + (a1 - a0) * i / n) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const bezPts = (a, b, c, d, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
  /* an S drawn as one stroke of constant weight (centre line in a 15×20 box at 109,10) */
  const S_LINE = [...bezPts([12, 4.5], [11.2, 3], [9.5, 2.5], [7.5, 2.5]), ...bezPts([7.5, 2.5], [4.5, 2.5], [2.7, 4], [2.7, 6.2]), ...bezPts([2.7, 6.2], [2.7, 8.6], [5, 9.3], [7.5, 10]),
    ...bezPts([7.5, 10], [10, 10.7], [12.3, 11.4], [12.3, 13.8]), ...bezPts([12.3, 13.8], [12.3, 16], [10.2, 17.5], [7.5, 17.5]), ...bezPts([7.5, 17.5], [5, 17.5], [3.2, 16.8], [2.2, 15.2])].map(([x, y]) => [x + 109, y + 10]);
  /* the foot of the j as an arc of the same stroke: radius R, ending at angle "end" (degrees, 90 = the lowest point) */
  const hookLine = (h) => { const cy = 36 - h.R; return { cy, pts: [[18, cy], ...arcPts(18 - h.R, cy, h.R, 0, h.end)] }; };
  /* the lettering for a set of options: fj, rd = pixels taken out of the gap before the j and before the d; sStroke = even-weight S; hook = {R, end} */
  /* the lettering as shipped: f–j and r–d gaps tightened by 2, a chunky S with a rounded base, a j whose foot is 4 rows thick (the earlier lettering is the git tag logo-perfetto-v1 and makeLogo({})) */
  const SHIPPED = {
    fj: 2, rd: 2,
    sRows: ['...............', '....########...', '..############.', '..#############', '.##############', '.##############', '.######....###.', '.######........', '.#########.....', '.###########...', '..############.', '....###########', '......#########', '.###.....######', '#####....######', '###############', '###############', '.#############.', '..###########..', '....#######....'],
    jFoot: { y0: 34, rows: [[15, 20], [12, 20], [11, 19], [11, 18], [12, 16]] },
  };
  function makeLogo(o = SHIPPED) {
    const fj = o.fj || 0, rd = o.rd || 0, shift = [0, -fj, -fj, -fj, -fj - rd, -fj - rd, -fj - rd, -fj - rd], LW = 124 - fj - rd;
    const glyphs = BASE_GLYPHS.slice(), pen = BASE_PEN.filter(([g]) => !((g === 1 && (o.hook || o.jFoot)) || (g === 7 && (o.sStroke || o.sRows))));
    if (o.hook) { const { cy, pts } = hookLine(o.hook); glyphs[1] = (set) => { stem(set, 16, 10, Math.floor(cy), true, false); strokeGlyph(pts)(set); }; pen.push([1, [[18, 11], ...pts]]); }
    if (o.jFoot) { const { y0, rows } = o.jFoot; glyphs[1] = (set) => { stem(set, 16, 10, y0 - 1, true, false); rows.forEach(([a, b], i) => run(set, 0, y0 + i, a, b)); }; pen.push([1, [[18, 11], [18, y0 + 2], [17, y0 + rows.length - 1.5], [14, y0 + rows.length - 1.5]]]); }
    if (o.sRows) { glyphs[7] = (set) => o.sRows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') set(109 + i, 10 + j); }); pen.push([7, S_LINE.filter((_, i) => i % 2 === 0)]); }
    if (o.sStroke) { glyphs[7] = strokeGlyph(S_LINE); pen.push([7, S_LINE.filter((_, i) => i % 2 === 0)]); }
    pen.sort((p, q) => p[0] - q[0]);
    const PEN = pen.map(([g, p]) => [g, p.map(([x, y]) => [x + shift[g], y])]);
    const len = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
    const total = PEN.reduce((s, [, p]) => s + len(p), 0), pause = 0.04, avail = WRITE1 - WRITE0 - pause * (PEN.length - 1), SAMPLES = [];
    let t = WRITE0;
    for (const [g, p] of PEN) {
      const L = len(p), dur = (L / total) * avail; let done = 0;
      for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue; const n = Math.max(1, Math.ceil(d)); for (let k = 0; k <= n; k++) SAMPLES.push({ g, x: a[0] + (b[0] - a[0]) * k / n, y: a[1] + (b[1] - a[1]) * k / n, t: t + ((done + d * k / n) / L) * dur }); done += d; }
      t += dur + pause;
    }
    const GLYPH_END = glyphs.map((_, g) => Math.max(...SAMPLES.filter((q) => q.g === g).map((q) => q.t)));
    /* mask: for every grid cell, the moment the pen reaches it (0 = not part of the name) */
    const WHEN = new Float32Array(LW * LH);
    glyphs.forEach((draw, g) => {
      const mine = SAMPLES.filter((q) => q.g === g);
      draw((x0, y) => { const x = x0 + shift[g]; if (x < 0 || y < 0 || x >= LW || y >= LH) return; let best = 1e9, tt = WRITE0; for (const q of mine) { const d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y); if (d < best) { best = d; tt = q.t; } } WHEN[y * LW + x] = tt; });
    });
    return { LW, SAMPLES, GLYPH_END, WHEN, holeX: 28 + shift[2], holeC: 33 + shift[2], sparkX: 14 + shift[1] };
  }
  let LOGO = makeLogo(), LW = LOGO.LW, SAMPLES = LOGO.SAMPLES, GLYPH_END = LOGO.GLYPH_END, WHEN = LOGO.WHEN, HOLE_X = LOGO.holeX, HOLE_C = LOGO.holeC, SPARK_X = LOGO.sparkX;

  /* the window in the "o" (10×10, inside the ring at 28..37 / 15..24): sky, aurora, a star, two cliffs, water, a drakkar with a red sail — mirrored left/right */
  const WIN = ['..aaaaaa..', '.bbb..bbb.', 'bbbbWWbbbb', 'KcccWWcccK', 'KKgggggggK', 'KKggrrggKK', 'KKKehrhKKK', 'wwhhhhhhww', '.vvvuuvvv.', '..vvvvvv..'];
  const WINC = { a: '#2a2a86', b: '#1d4a8e', c: '#1f78a0', g: '#7dffc9', K: '#060b1a', W: '#ffffff', r: '#d8443a', h: '#6a3620', e: '#e8b25a', w: '#2a8294', v: '#12486a', u: '#46e0b8', '.': '#0c2f52' };

  const BC = { o: '#0b0a14', h: '#4a2616', H: '#8a4c26', L: '#b8733a', s: '#d23f36', S: '#97282b', w: '#f2ead6', W: '#c9bfa8', m: '#3a2416', y: '#f0c04e', b: '#4a7ed0', g: '#5fc98a', c: '#e9eef6', C: '#a9b8cc', Y: '#ffd37a', R: '#c64238', r: '#8a2a2c', u: '#2f64a8', U: '#1d3f6e', k: '#16202f' };
  /* The emblem view, used large: inside the "o" of the name (on a finer grid than the letters), in the press-kit logos and as the emblem itself.
     The drakkar is an odd number of pixels wide and the star's arms are one pixel wide, so both sit on a true centre pixel. */
  const MINI = ['.........m.........', '.....mmmmmmmmm.....', '.....swwsssswws....', '.....swwsssswws....', '.....swwsssswws....', '.....SwwSSSSwwS....', '.........m......HH.', '.H.......m.....HyHL', '.HH......m.....HH..', '..HLLLLLLLLLLLLH...', '..HHyyHbbHyyHbbH...', '...hhhhhhhhhhhh....'];
  const MID = ['.......m.......', '..mmmmmmmmmmm..', '...sswwswwss...', '...sswwswwss...', '...sswwswwss...', '...SSwwSwwSS...', '.......m....HH.', '.H.....m...HyHL', '.HHLLLLLLLLHH..', '..HyyHbbHyyHb..', '...hhhhhhhhh...'];
  const TINY = ['.....m.....', '.mmmmmmmmm.', '..swswsws..', '..swswsws..', '..SwSwSwS..', '.....m...H.', 'H....m..HyH', 'HLLLLLLLLH.', '.hybhybhh..'];
  /* sky, an aurora that sweeps up to one side, a star, two cliffs, water, a drakkar. R = radius (2R+1 pixels across); mono = one colour */
  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function paintWindow(put, cx, cy, R, mono) {
    const N = 2 * R + 1, grid = new Array(N * N);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > (R + 0.4) * (R + 0.4)) continue;
      const nx = dx / R, ny = dy / R, ax = Math.abs(nx), x = cx + dx, y = cy + dy;
      const top = -0.32 + (0.95 - ax) * 1.45 + ((Math.abs(dx) % 3) === 0 ? 0.06 : 0), onCliff = ax > 0.4 && ny >= top && ny < 0.46;
      const rim = onCliff && ny - top < 1.5 / R;
      if (mono) { if (rim || (dy === Math.round(R * 0.5) && ax > 0.5)) put(x, y, mono); continue; }
      let col = ny < -0.55 ? '#1e1f5c' : ny < -0.2 ? '#2a2a86' : ny < 0.12 ? '#1d4a8e' : '#1f6a86';
      const hem = 0.02 - 0.24 * nx + 0.13 * Math.sin(nx * 3.6 + 0.9), k = (hem - ny) * R, tall = R * (0.44 + 0.2 * nx);
      if (k >= 0 && k < tall) { const q = k / tall; if (!(q > 0.7 && bay(x, y) < (q - 0.7) * 3)) col = k < 1.2 ? '#c4ffdc' : q < 0.4 ? '#42d894' : q < 0.7 ? '#1d936e' : '#503daa'; }
      if (ny >= 0.46) col = ny < 0.6 ? '#1a6a82' : ny < 0.78 ? '#12486a' : '#0f3a5c';
      if (ny >= 0.5 && (dy % 3) === 0 && ax > 0.2 && ax < 0.45 + (dy % 2) * 0.2) col = '#46e0b8';
      if (onCliff) col = rim ? '#6fc6d6' : '#060b1a';
      grid[(dy + R) * N + dx + R] = col; put(x, y, col);
    }
    /* the star: a four-pointed sparkle with a bright heart, arms that thin to one pixel at the tips (a cross would have equal arms), and a soft glow of its own */
    const sy = -Math.round(R * 0.56), L = Math.max(5, Math.round(R * 0.42)), sL = Math.sqrt(L);
    for (let oy = -2 * L; oy <= 2 * L; oy++) for (let ox = -2 * L; ox <= 2 * L; ox++) {
      const dx = ox, dy = sy + oy; if (dx * dx + dy * dy > (R + 0.4) * (R + 0.4)) continue;
      const base = grid[(dy + R) * N + dx + R]; if (!base && !mono) continue;
      const m = Math.sqrt(Math.abs(ox)) + Math.sqrt(Math.abs(oy)), x = cx + dx, y = cy + dy;
      if (m <= sL + 0.05) put(x, y, mono || (Math.abs(ox) + Math.abs(oy) <= 1 ? '#ffffff' : m <= 0.62 * sL ? '#f2fffc' : m <= 0.86 * sL ? '#c4fff0' : '#8fe9ee'));
      else if (!mono && m <= 1.55 * sL) { const p = 1 - (m - sL) / (0.55 * sL); if (bay(x, y) < 0.6 * p) put(x, y, mix(base, '#9defff', 0.55)); }
    }
    const rows = R >= 18 ? MINI : R >= 14 ? MID : TINY, w = Math.max(...rows.map((r) => r.length)), left = cx - ((w - 1) >> 1), bottom = cy + Math.round(R * 0.66);
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = BC[row[i]]; if (col) put(left + i, bottom - rows.length + 1 + j, mono || col); } });
  }
  function windowCanvas(R, mono) {
    const [c, g] = mk(2 * R + 1, 2 * R + 1);
    paintWindow((x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, R, R, R, mono);
    return c;
  }

  const STAR = ['....#....', '....#....', '...###...', '..#####..', '#########', '..#####..', '...###...', '....#....', '....#....'];
  const STAR2 = ['.........', '....#....', '....#....', '...###...', '.#######.', '...###...', '....#....', '....#....', '.........'];

  const M = 7; let TW = LW + M * 2, TH = LH + M * 2;                 // the title canvas: the grid plus room for outline and glow
  /* the name's colours: on dark backgrounds (the site), on light ones, and in a single colour */
  const SCHEMES = {
    light: { bands: ['#ffffff', '#eef6ff', '#d3e8ff', '#b9f0e4', '#86efc6'], hi: '#ffffff', shade: '#8fa6de', shade2: '#4fbfa4', outline: '#0a1136', shadow: '#040616', spark: ['#ffffff', '#c9ffe9'], games: ['#eef5ff', '#c4d6f2', '#8fa9d8', '#04071a'], drape: ['#c9ffe0', '#67f0ad', '#2ec48c', '#1a8a78', '#4d4fb0'] },
    dark: { bands: ['#2b3d7c', '#24346c', '#1d2c5c', '#17565c', '#0f7d64'], hi: '#46609f', shade: '#121d46', shade2: '#0a5546', outline: null, shadow: null, spark: ['#0f7d64', '#1aa683'], games: ['#2b3d7c', '#24346c', '#1d2c5c', null], drape: ['#0f8a6c', '#27b48b', '#52caa6', '#8bdcc6', '#9c8ce6'], halo: '#f4f7fa' },
    monoLight: { bands: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], hi: '#ffffff', shade: '#ffffff', shade2: '#ffffff', outline: null, shadow: null, spark: ['#ffffff', '#ffffff'], games: ['#ffffff', '#ffffff', '#ffffff', null], mono: '#ffffff' },
    monoDark: { bands: ['#0a1136', '#0a1136', '#0a1136', '#0a1136', '#0a1136'], hi: '#0a1136', shade: '#0a1136', shade2: '#0a1136', outline: null, shadow: null, spark: ['#0a1136', '#0a1136'], games: ['#0a1136', '#0a1136', '#0a1136', null], mono: '#0a1136' },
  };
  /* paint the name as pixels at time T (T ≥ 50: finished) into an ImageData of TW×TH */
  function paintTitle(img, t, T, opts) {
    const d = new Uint32Array(img.data.buffer), live = T < 50, vis = new Uint8Array(TW * TH), S = SCHEMES[opts.scheme || 'light'];
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const w = WHEN[y * LW + x]; if (w && (!live || T >= w)) vis[(y + M) * TW + x + M] = 1; }
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < TW && y < TH) d[y * TW + x] = c; };
    const at = (x, y) => (x >= 0 && y >= 0 && x < TW && y < TH ? vis[y * TW + x] : 0);
    const O = S.outline && u32(S.outline), SH = S.shadow && u32(S.shadow), G1 = u32('#2a8f95'), G2 = u32('#1a4f74');
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      if (vis[y * TW + x]) continue;
      let near = 9;
      for (let r = 1; r <= 3 && near === 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r + (r === 1 ? 1 : 0) && at(x + dx, y + dy)) near = r;
      if (near === 1 && O) put(x, y, O);
      else if (near === 1 && S.halo && opts.halo) put(x, y, u32(S.halo));
      else if (SH && (at(x - 1, y - 3) || at(x - 2, y - 3))) put(x, y, SH);
      else if (opts.glow && near === 2 && bay(x, y) < 0.55) put(x, y, G1);
      else if (opts.glow && near === 3 && bay(x, y) < 0.34) put(x, y, G2);
    }
    const BANDS = [9, 17, 24, 29, 99].map((row, i) => [row, u32(S.bands[i])]);
    const HI = u32(S.hi), SHADE = u32(S.shade), SHADE2 = u32(S.shade2), GL = u32('#c9ffe9');
    const shine = opts.shine;
    for (let y = M; y < M + LH; y++) for (let x = M; x < M + LW; x++) {
      if (!vis[y * TW + x]) continue;
      const gy = y - M; let k = 0; while (gy > BANDS[k][0]) k++;
      let c = BANDS[k][1];
      if (k < 4 && gy === BANDS[k][0] && ((x + y) & 1)) c = BANDS[k + 1][1];
      if (!at(x, y + 1) || !at(x + 1, y)) c = gy > 24 ? SHADE2 : SHADE;
      if (!at(x, y - 1) || (!at(x - 1, y) && at(x + 1, y))) c = HI;
      if (shine > 0 && shine < 1) { const p = (x - M) + gy * 0.6 - (-20 + shine * (LW + 60)); if (p > -7 && p < 0) c = p > -3 ? HI : GL; }
      put(x, y, c);
    }
    /* the window in the o, once the o is closed */
    if (!live || T > GLYPH_END[2]) WIN.forEach((row, j) => { for (let i = 0; i < 10; i++) {          // the o's opening: left see-through for the large view beneath
      const ins = INN[Math.min(j, 9 - j)]; if (i < ins || i > 9 - ins) continue;
      let ch = row[i]; if (ch === '.' && j > 1 && j < 8) ch = 'c';
      if (!opts.tiny) d[(M + 15 + j) * TW + M + HOLE_X + i] = 0;
      else if (S.mono) { if ('Wrhe'.includes(ch)) put(M + HOLE_X + i, M + 15 + j, u32(S.mono)); } else put(M + HOLE_X + i, M + 15 + j, u32(WINC[ch]));
    } });
    /* the spark that dots the j */
    if (!live || T > GLYPH_END[1]) {
      const art = Math.floor(t * 2.2) % 4 === 0 ? STAR2 : STAR;
      art.forEach((row, j) => { for (let i = 0; i < 9; i++) if (row[i] === '#') put(M + SPARK_X + i, M - 1 + j, u32(S.spark[Math.abs(i - 4) + Math.abs(j - 4) < 2 ? 0 : 1])); });
    }
    /* the pen of light */
    if (live && T > WRITE0 && T < WRITE1) {
      let p = null; for (const s of SAMPLES) if (s.t <= T && (!p || s.t > p.t)) p = s;
      if (p) { const px = Math.round(p.x) + M, py = Math.round(p.y) + M; for (let i = -3; i <= 3; i++) { put(px + i, py, u32(Math.abs(i) < 2 ? '#ffffff' : '#7dffc9')); put(px, py + i, u32(Math.abs(i) < 2 ? '#ffffff' : '#7dffc9')); } put(px - 1, py - 1, u32('#c9ffe9')); put(px + 1, py + 1, u32('#c9ffe9')); put(px - 1, py + 1, u32('#c9ffe9')); put(px + 1, py - 1, u32('#c9ffe9')); }
    }
  }

  /* the small aurora curtain behind the name, rising as the letters are written */
  let DW = LW + 16; const DH = 40;
  function paintDrape(img, t, T, scheme = 'light') {
    const d = new Uint32Array(img.data.buffer), live = T < 50, ph = t * 0.5; d.fill(0);
    if (!SCHEMES[scheme].drape) return;
    const C = SCHEMES[scheme].drape.map(u32);
    for (let x = 0; x < DW; x++) {
      const r = live ? smooth(0, 1, (T - (WRITE0 + (x / DW) * (WRITE1 - WRITE0))) / 0.7) : 1; if (r <= 0) continue;
      const u0 = x / DW, taper = smooth(8, 34, x) * smooth(DW - 1, DW - 16, x);
      const base = Math.round(30 - 6.5 * (u0 - 0.5) + 3.1 * Math.sin(x * 0.068 + 1 + ph * 0.4) + 1.5 * Math.sin(x * 0.18 + ph * 0.6));
      const h = (9.5 + 12.5 * smooth(0.2, 0.86, u0) + 3.5 * Math.sin(x * 0.094 + 2 + ph * 0.3)) * taper * r, ray = 0.5 + 0.5 * Math.sin(x * 1.05 + 2 * Math.sin(x * 0.13 + ph));
      for (let k = 0; k < h; k++) {
        const y = base - k; if (y < 0) break;
        const u = k / h, fade = u * u * u * (1.25 - ray * 0.4); if (bay(x, y) < fade) continue;
        d[y * DW + x] = u < 0.38 ? C[ray > 0.4 ? 1 : 2] : u < 0.66 ? C[ray > 0.5 ? 2 : 3] : u < 0.84 ? C[3] : C[4];
      }
      if (taper > 0.04 && base < DH - 1) { d[base * DW + x] = taper > 0.35 || ((x & 1) === 0) ? C[0] : C[2]; if (bay(x, base + 1) < 0.5 * taper) d[(base + 1) * DW + x] = C[3]; }
    }
  }

  /* GAMES: 7×9 capitals with 2 px strokes */
  const CAPS = {
    G: ['.#####.', '##...##', '##.....', '##.....', '##.####', '##...##', '##...##', '##...##', '.#####.'],
    A: ['..###..', '.##.##.', '##...##', '##...##', '#######', '##...##', '##...##', '##...##', '##...##'],
    M: ['##...##', '###.###', '#######', '##.#.##', '##...##', '##...##', '##...##', '##...##', '##...##'],
    E: ['#######', '##.....', '##.....', '##.....', '######.', '##.....', '##.....', '##.....', '#######'],
    S: ['.#####.', '##...##', '##.....', '##.....', '.#####.', '.....##', '.....##', '##...##', '.#####.'],
  };
  const GW = 5 * 7 + 4 * 7 + 2, GH = 12;
  const gamesCanvas = (scheme = 'light', outline = false) => {
    const [c, g] = mk(GW, GH), [top, mid, low, shadow] = SCHEMES[scheme].games;
    if (outline) { g.fillStyle = '#0a1136'; ['G', 'A', 'M', 'E', 'S'].forEach((ch, n) => CAPS[ch].forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') g.fillRect(n * 14 + i, j, 3, 3); })); }          // in the scene: a dark rim, so it reads when a boat passes behind
    ['G', 'A', 'M', 'E', 'S'].forEach((ch, n) => CAPS[ch].forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') { const x = 1 + n * 14 + i; if (shadow) { g.fillStyle = shadow; g.fillRect(x + 1, j + 2, 1, 1); } g.fillStyle = j < 4 ? top : j < 7 ? mid : low; g.fillRect(x, j + 1, 1, 1); } }));
    return c;
  };
  const gamesC = gamesCanvas('light', true);

  /* ═════════ sprites ═════════ */
  const sprite = (rows, colors) => { const w = Math.max(...rows.map((r) => r.length)), [c, x] = mk(w, rows.length); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = colors[row[i]]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } } }); return c; };
  const BOATS = [
    sprite([                                                                  // a drakkar: striped red sail, shields, dragon head
      '................m.................',
      '................mss...............',
      '................ms................',
      '.......mmmmmmmmmmmmmmmmmmm........',
      '........sssswwwsssswwwssss........',
      '.......sssswwwwsssswwwwssss.......',
      '.......sssswwwwsssswwwwssss.......',
      '.......sssswwwwsssswwwwsssS.......',
      '.......sssswwwwsssswwwwsssS.......',
      '.......SsswwwwSSsswwwwSSssS.......',
      '........SSswwWSSSswwWSSSsS....HH..',
      '.........SSwWWSSSSwWWSSSS....HyHH.',
      '................m...........HHo.HL',
      '..HH............m...........HH....',
      '.HH.H...........m..........HH.....',
      '.H..HH..........m.........HH......',
      '.HHHLLLLLLLLLLLLLLLLLLLLLLLHH.....',
      '..HHyyHssHbbHyyHssHbbHyyHssH......',
      '...hhyyhsshbbhyyhsshbbhyyhsh......',
      '....hhhhhhhhhhhhhhhhhhhhhhh.......',
      '......ooooooooooooooooooo.........',
    ], BC),
    sprite([                                                                  // a fishing boat: red hull, white wheelhouse with the light on
      '.............m............',
      '.............mk...........',
      '.............m.k..........',
      '.......cccccccm..k........',
      '.......cYYcYYcm...k.......',
      '.......cYYcYYcm....k......',
      '.......CcccccCm.....k.....',
      '.......CcccccCm......k....',
      '.cccccccccccccccccccccccc.',
      '.RRRRRRRRRRRRRRRRRRRRRRRRR',
      '..RRRRRRRRRRRRRRRRRRRRRRR.',
      '...rrrrrrrrrrrrrrrrrrrrr..',
      '....ooooooooooooooooooo...',
    ], BC),
    sprite([                                                                  // a sailing boat: two cream sails, blue hull
      '...........m..........',
      '...........mR.........',
      '..........wmw.........',
      '.........wwmww........',
      '........wwwmwww.......',
      '.......wwwwmwwww......',
      '......wwwwwmwwwww.....',
      '.....WwwwwwmWwwwww....',
      '....WwwwwwwmWwwwwww...',
      '...WWwwwwwwmWWwwwwww..',
      '..WWWwwwwwwmWWWwwwwww.',
      '.WWWWWWWWWWmWWWWWWWWW.',
      '...........m..........',
      'uuuuuuuuuuuuuuuuuuuuuu',
      '.uuuuuuuuuuuuuuuuuuuu.',
      '..UUUUUUUUUUUUUUUUUU..',
      '...oooooooooooooooo...',
    ], BC),
  ];
  const CABIN = sprite(['......c......', '.....cCc.....', '....cCkCc....', '...cCkkkCc...', '..cCkkkkkCc..', '.cCCCCCCCCCc.', '..RRRRRRRRR..', '..RYYRRRYYR..', '..RYYRrRYYR..', '..RRRRrRRRR..', '..rrrrrrrrr..'], { ...BC, k: '#5a3f6e' });
  const CABIN2 = sprite(['.....c.....', '....cCc....', '...cCkCc...', '..cCkkkCc..', '.cCCCCCCCc.', '..RRRRRRR..', '..RYRrRYR..', '..RRRrRRR..', '..rrrrrrr..'], { ...BC, k: '#5a3f6e', R: '#d1883f', r: '#8d5526' });
  const BIG = ['......c......', '.....cCc.....', '....cCkCc....', '...cCkkkCc...', '..cCkkkkkCc..', '.cCCCCCCCCCc.', '..RRRRRRRRR..', '..RYYRRRYYR..', '..RYYRrRYYR..', '..RRRRrRRRR..', '..rrrrrrrrr..'];
  const SMALL = ['.....c.....', '....cCc....', '...cCkCc...', '..cCkkkCc..', '.cCCCCCCCc.', '..RRRRRRR..', '..RYRrRYR..', '..RRRrRRR..', '..rrrrrrr..'];
  const HOUSES = [
    CABIN, CABIN2,
    sprite(BIG, { ...BC, k: '#8a3140', R: '#d9e2ee', r: '#9fb0c8' }),                    // white farmhouse, red roof
    sprite(SMALL, { ...BC, k: '#2f2744', R: '#4a79b4', r: '#2e4f80' }),                  // blue
    sprite(SMALL, { ...BC, k: '#3a2a52', R: '#b23c36', r: '#762629' }),                  // small red
    sprite(['.......c.......', '......cCc......', '.....cCkCc.....', '....cCkkkCc....', '...cCCCCCCCc...', '..RRRRRRRRRRRRR', '..RYRRYRRRRYRYR', '..RYRRYRRrRYRYR', '..RRRRRRRrRRRRR', '..rrrrrrrrrrrrr'], { ...BC, k: '#5a3f6e' }),   // long house
  ];
  const NAUST = sprite(['.....c.....', '....cCc....', '...cCkCc...', '..cCkkkCc..', '.cCCCCCCCc.', '.RRRoooRRR.', '.RRoooooRR.', '.RRoooooRR.', '.rroooooRr.'], { ...BC, k: '#2f2744', R: '#a23631', r: '#6d2226' });   // boathouse: no lamp, a dark door
  const TALL = sprite(['.....c.....', '....cCc....', '...cCkCc...', '..cCkkkCc..', '.cCCCCCCCc.', '..ccccccc..', '..cYcccYc..', '..ccccccc..', '..cYcocYc..', '..cccoccc..', '..CCCoCCC..'], { ...BC, k: '#33406a' });      // a two-storey white house
  const JETTY = sprite(['LLLLLLLLLLLLLL', '.m...m...m...m', '.m...m...m...m'], BC);
  /* each fjord has its own village: [houses on the left, houses on the right, a tall white house, boathouses] — same order as FjordlysArt.FJORDS */
  const VILLAGES = [[1, 4, 1, 1], [1, 0, 0, 1], [0, 2, 0, 1], [4, 2, 1, 0], [2, 5, 1, 1], [1, 3, 0, 0], [2, 0, 0, 2], [0, 1, 0, 1], [1, 1, 0, 0], [0, 3, 1, 0], [5, 4, 0, 3], [3, 0, 0, 1], [0, 4, 1, 1], [2, 3, 0, 2], [4, 1, 0, 0]];

  /* ═════════ the scene ═════════ */
  const SKY = ['#04051a', '#060a24', '#09102f', '#0c173a', '#0f2046', '#132b53', '#19395f'].map(u32);
  const RAMPS = [['#0e3342', '#125a52', '#1d936e', '#42d894', '#c4ffdc'], ['#171a48', '#2d2874', '#503daa', '#8668e2', '#d2bfff'], ['#0c283a', '#10414a', '#16665a', '#259c7c', '#74e6b0']].map((r) => r.map(u32));
  const AN = [31, 57, 83, 101].map((n) => Art.noise1(n));
  const LAYERS = [
    { fill: '#294873', lit: '#335989', dark: '#223d66', rim: '#5681b0', snow: '#a9c6e2', snowD: '#7497c0' },
    { fill: '#1c355e', lit: '#294b7b', dark: '#15294c', rim: '#5d92bf', snow: '#cfe4f7', snowD: '#83a7cd' },
    { fill: '#112343', lit: '#1b355e', dark: '#0c1833', rim: '#44759f', snow: '#b0cdea', snowD: '#6489b3' },
    { fill: '#09122a', lit: '#11213f', dark: '#050b1d', rim: '#2e5982', snow: '#8fb0d4', snowD: '#4b6d97' },
  ];

  /* waterfalls, where a fjord is known for them: [position across the picture, width in art pixels]. Geiranger has the Seven Sisters: one broad, two thin. */
  const FALLS = { Geirangerfjord: [[0.115, 7], [0.045, 3], [0.19, 4]], 'Nærøyfjord': [[0.13, 6], [0.87, 4]] };

  function create(canvas, { fjord = 0, seed = 11, blend = null, fleet = null } = {}) {
    const ix = ((fjord % Art.FJORDS.length) + Art.FJORDS.length) % Art.FJORDS.length, F = Art.FJORDS[ix];
    const AO = fleet == null ? 0 : (fleet % 4093) * 0.07;                        // the aurora's place in its noise: random on every visit, fixed for stills and video
    const out = canvas.getContext('2d', { alpha: false });
    let W = 0, H = 0, yH = 0, ds = 1, dpr = 1, skyC, skyX, skyImg, skyRow, stars = [], layers = [], sceneC, sceneX, waterC, waterX, lights = [], fadeC = null, fadeH = 0, falls = [];
    const [titleC, titleX] = mk(TW, TH), titleImg = titleX.createImageData(TW, TH), [drapeC, drapeX] = mk(DW, DH), drapeImg = drapeX.createImageData(DW, DH);
    let titleKey = '';
    let view = null, viewQ = 1;                                  // the emblem inside the o, on its own finer grid
    const PAD = 16;

    /* where the water comes down: beside the name, never on top of each other */
    function planFalls() {
      const edgeL = Math.floor((W - LW) / 2) - 8, edgeR = Math.floor((W + LW) / 2) + 8, out = [];
      for (const [u, wide] of FALLS[F.name] || []) {
        const w = W < 240 ? Math.min(wide, 4) : wide;                              // on a narrow screen, slimmer, so the spray stays off the name
        const x = u < 0.5 ? Math.min(Math.round(u * W), edgeL) : Math.max(Math.round(u * W), edgeR);
        if (x > 3 && x < W - 4 && out.every((f) => Math.abs(f.x - x) > f.w + w + 3)) out.push({ x, w });
      }
      return out;
    }
    const nearFall = (a, b, pad) => falls.some((f) => a < f.x + f.w + pad && b > f.x - pad);

    /* The course of each fall down the near wall (T gives the ridge): it springs from a gully, slides with the slope, tumbles sideways off two rock
       shelves, and fans out at the foot. Wet rock is painted into the layer; the water itself is drawn every frame. */
    function carveFalls(g, T) {
      falls.forEach((f, k) => {
        const rnd = Art.rng(ix * 131 + k * 977 + 5); for (let i = 0; i < 4; i++) rnd();
        const ridge = T(PAD + f.x), top = ridge + Math.max(3, Math.round((yH - ridge) * (0.1 + 0.14 * rnd() * (k ? 1 : 0)))), h = yH - top;
        f.rows = []; f.foam = [];
        if (h < 18) return;
        const slope = f.x < W / 2 ? 1 : -1, l1 = top + Math.round(h * (0.24 + 0.12 * rnd())), l2 = top + Math.round(h * (0.56 + 0.14 * rnd()));
        let c = f.x, step = 7 + Math.floor(rnd() * 5);                                      // centre of the stream
        for (let y = top; y < yH; y++) {
          const u = (y - top) / h, fan = Math.max(0, y - (yH - 7));
          let w = Math.max(2, Math.round(2 + (f.w - 2) * Math.min(1, u * 1.25))) + (fan >> 1);
          if (--step <= 0) { c += rnd() < 0.85 ? slope : -slope; step = 8 + Math.floor(rnd() * 8); }
          if (y === l1 || y === l2) {                                                       // a shelf: the water runs along it, then drops again further over
            const jump = (rnd() < 0.75 ? slope : -slope) * (1 + Math.floor(rnd() * 2));
            const a = Math.min(c, c + jump) - (w >> 1), b = Math.max(c, c + jump) + ((w - 1) >> 1);
            f.rows.push({ y, x0: a, x1: b, shelf: true }, { y: y + 1, x0: a + (jump > 0 ? 1 : 0), x1: b - (jump < 0 ? 1 : 0) });
            f.foam.push({ y, x0: a, x1: b });
            c += jump; y += 1; continue;
          }
          f.rows.push({ y, x0: c - (w >> 1), x1: c + ((w - 1) >> 1) });
        }
        f.foot = c; f.spread = Math.round(f.w * 0.9) + 4;
        // the gully it springs from, ragged wet rock along the sides, the shelves
        const lip = f.rows[0];
        g.fillStyle = '#4a7aa8'; g.fillRect(PAD + lip.x0 - 2, top, 2, 1); g.fillRect(PAD + lip.x1 + 1, top, 2, 1); g.fillRect(PAD + lip.x0, top - 1, lip.x1 - lip.x0 + 1, 1);
        g.fillStyle = '#02060f';
        for (const r of f.rows) { if (rnd() < 0.55) g.fillRect(PAD + r.x0 - 1, r.y, 1, 1); if (rnd() < 0.55) g.fillRect(PAD + r.x1 + 1, r.y, 1, 1); }
        for (const l of f.foam) {
          g.fillStyle = '#02060f'; g.fillRect(PAD + l.x0 - 1, l.y + 2, l.x1 - l.x0 + 3, 1);
          g.fillStyle = '#2c4f7a'; g.fillRect(PAD + l.x0 - 3, l.y + 1, 3, 1); g.fillRect(PAD + l.x1 + 1, l.y + 1, 3, 1);
          g.fillStyle = '#4a7aa8'; g.fillRect(PAD + l.x0 - 2, l.y, 2, 1); g.fillRect(PAD + l.x1 + 1, l.y, 2, 1);
        }
      });
    }

    /* the running water: streaks sliding down with ragged edges, white breaking on the shelves, a round cloud of spray at the foot */
    function drawFalls(t, off) {
      const px = (x, y, c) => { out.fillStyle = c; out.fillRect(x * ds + off, y * ds, ds, ds); };
      falls.forEach((f, k) => {
        if (!f.rows || !f.rows.length) return;
        const flow = Math.floor(t * 18);
        out.globalAlpha = 0.22; for (const r of f.rows) { px(r.x0 - 1, r.y, '#8dbbe4'); px(r.x1 + 1, r.y, '#8dbbe4'); } out.globalAlpha = 1;
        for (const r of f.rows) for (let x = r.x0; x <= r.x1; x++) {
          const edge = r.x1 - r.x0 >= 2 && (x === r.x0 || x === r.x1), phase = (((r.y - flow + ((x * 5 + k * 3) % 11)) % 11) + 11) % 11;
          if (edge && phase > 7) continue;                                                    // the edge breaks up as it falls
          px(x, r.y, edge ? (phase < 3 ? '#a9d2f4' : '#4c80b6') : phase < 3 ? '#ffffff' : phase < 7 ? '#c6e4fb' : '#7fb2e0');
          if (!edge && phase === 9 && (x + r.y) % 3 === 0) px(x, r.y, '#4c80b6');
        }
        for (const l of f.foam) for (let x = l.x0 - 1; x <= l.x1 + 1; x++) {
          const v = (((x * 3 + Math.floor(t * 10) + k) % 5) + 5) % 5;
          if (x >= l.x0 && x <= l.x1) px(x, l.y, v < 3 ? '#ffffff' : '#c6e4fb');
          if (v === 0) px(x, l.y - 1, '#e6f4ff'); else if (v === 3) px(x, l.y + 1, '#a9d2f4');
        }
        const s = f.spread, tall = 3 + Math.round(f.w * 0.7), cx = f.foot, puff = Math.floor(t * 6);
        for (let dx = -s; dx <= s; dx++) {
          const top = Math.round(tall * Math.sqrt(Math.max(0, 1 - (dx * dx) / (s * s + 1))) + Math.sin(dx * 1.9 + t * 5 + k) * 1.1);
          for (let i = 0; i < top; i++) {
            const y = yH - 1 - i, q = i / Math.max(1, top);
            if (q > 0.35 && bay(cx + dx + puff, y + puff) < (q - 0.35) * 1.5) continue;
            px(cx + dx, y, q < 0.35 ? '#f2faff' : q < 0.65 ? '#cfe7fb' : '#8dbbe4');
          }
        }
        for (let i = 0; i < 4 + f.w; i++) {                                                    // drops thrown out of the spray
          const age = (((t * 1.3 + i * 0.37 + k * 0.2) % 1) + 1) % 1, dir = i % 2 ? 1 : -1;
          px(cx + dir * Math.round(s * 0.5 + age * (3 + (i % 3))), yH - 1 - Math.round(Math.sin(age * Math.PI) * (tall + 2 + (i % 3))), age < 0.5 ? '#e6f4ff' : '#8dbbe4');
        }
      });
    }

    function village(g, T) {
      const rnd = Art.rng(ix * 7919 + 331), plan = VILLAGES[ix % VILLAGES.length], [nl, nr, tall, boathouses] = plan;
      for (let i = 0; i < 6; i++) rnd();
      const built = [];
      [[-1, nl], [1, nr]].forEach(([side, count]) => {
        const edge = side < 0 ? Math.floor((W - LW) / 2) - 5 : Math.floor((W + LW) / 2) + 5, room = side < 0 ? edge - 1 : W - 1 - edge;
        const list = Array.from({ length: count }, () => HOUSES[Math.floor(rnd() * HOUSES.length)]);
        if (tall && count > 0 && count >= Math.max(nl, nr)) list.splice(Math.floor(rnd() * (list.length + 1)), 0, TALL);
        const sheds = side < 0 ? Math.ceil(boathouses / 2) : Math.floor(boathouses / 2);
        for (let i = 0; i < sheds; i++) list.splice(Math.floor(rnd() * (list.length + 1)), 0, NAUST);
        let x = edge + side * Math.floor(rnd() * room * (count > 3 ? 0.1 : 0.45)), high = rnd() < 0.5;
        for (const spr of list) {
          const left = Math.round(side < 0 ? x - spr.width : x);
          if (left < 1 || left + spr.width > W - 1) break;
          const ground = yH - T(PAD + left + (spr.width >> 1));                            // how high the shore climbs here
          x += side * (spr.width - 2 + Math.floor(rnd() * 7));
          if (ground < 3 || nearFall(left, left + spr.width, 5)) continue;                   // open water, or a waterfall: nothing to build on
          high = !high;
          const lift = spr === NAUST ? 0 : high ? Math.max(0, Math.min(3 + Math.floor(rnd() * 8), ground - 6)) : 0;
          built.push({ spr, left, lift });
          if (spr === NAUST && rnd() < 0.8 && !nearFall(left - 14, left + spr.width + 14, 3)) built.push({ spr: JETTY, left: left + (side < 0 ? spr.width - 3 : -JETTY.width + 3), lift: -0.5 });
        }
      });
      built.sort((p, q) => q.lift - p.lift);                                                // the ones higher up first, so those in front overlap them
      for (const { spr, left, lift } of built) {
        const l = Math.floor(lift < 0 ? 0 : lift);
        if (left < 1 || left + spr.width > W - 1) continue;
        g.drawImage(spr, PAD + left, yH - spr.height - l);
        if (spr !== NAUST && spr !== JETTY) lights.push(left + spr.width / 2);
      }
    }

    function mountains() {
      const R = Art.fjordRidges(ix, seed, W, H, yH, PAD), n = Art.noise1(97 + ix), snowK = [0.9, 0.95, 1, 1], hs = [0.6, 0.5, 0.75, 1];
      lights = []; falls = planFalls();
      return R.map(({ ridge }, li) => {
        const width = W + PAD * 2, [c, g] = mk(width, yH), img = g.createImageData(width, yH), d = new Uint32Array(img.data.buffer), P = LAYERS[li];
        const col = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, u32(v)])), mist = u32(li === 3 ? '#0f2748' : '#1f466c');
        const top = Int16Array.from(ridge, (v) => Math.round(v)), T = (x) => top[x < 0 ? 0 : x >= width ? width - 1 : x];
        for (let x = 0; x < width; x++) {
          const side = x - PAD < W / 2 ? -1 : 1;                     // walls on the left face right (toward the light), and the other way round
          for (let y = Math.max(0, T(x)); y < yH; y++) {
            const depth = y - T(x), xs = x + Math.round(side * depth * 0.62 + (n(y * 0.21 + li * 9) - 0.5) * 3);   // facets run diagonally down from the ridge
            const slope = T(xs + 2) - T(xs - 2), facing = slope * -side;                     // > 0: this face looks toward the middle of the fjord
            const fade = clamp((depth - 5 - 14 * n(xs * 0.09 + li)) / 14);
            let k = col.fill;
            if (facing > 1 && bay(x, y) >= fade) k = col.lit; else if (facing < -1 && bay(x, y) >= fade) k = col.dark;
            if (n(xs * 0.42 + li * 5) > 0.74 && depth > 3 && depth < 8 + 26 * n(xs * 0.13)) k = col.dark;            // gullies
            const above = yH - T(xs), snowDepth = (F.snow || 0) * snowK[li] * Math.max(0, above - H * 0.13 * hs[li]) * (0.16 + 0.5 * n(xs * 0.23 + li * 4));
            if (depth < snowDepth && (depth < snowDepth - 1.5 || bay(x, y) < 0.5)) k = facing >= -0.5 ? col.snow : col.snowD;
            if (depth === 0) k = facing >= 0 || (F.snow || 0) > 0.4 ? col.rim : col.lit;
            const m = clamp((y - (yH - 9)) / 9) * (li === 3 ? 0.45 : 0.8); if (bay(x, y) < m) k = mist;
            d[y * width + x] = k;
          }
        }
        g.putImageData(img, 0, 0);
        if (li === 2 || li === 3) {                                  // pine woods along the shore
          const rnd = Art.rng(seed * 71 + li * 13 + ix * 5), dark = li === 3 ? '#030716' : '#091730', edge = li === 3 ? '#2a6a80' : '#34718c';
          for (let x = 2; x < width - 2; x += 3 + Math.floor(rnd() * 3)) {
            const above = yH - T(x); if (above < 5 || n(x * 0.07 + li * 11) < 0.42 || nearFall(x - PAD - 3, x - PAD + 3, 4)) continue;
            const tall = 4 + Math.floor(rnd() * (li === 3 ? 7 : 4)), base = yH - 1 - Math.floor(rnd() * Math.min(7, above - 4));
            for (let i = 0; i < tall; i++) { const half = Math.floor((i * 3) / tall) + (i > 0 && i % 2 === 0 ? 1 : 0); g.fillStyle = dark; g.fillRect(x - half, base - tall + i, half * 2 + 1, 1); if (i % 2 === 0) { g.fillStyle = edge; g.fillRect(x - side0(x) * half, base - tall + i, 1, 1); } }
          }
          function side0(x) { return x - PAD < W / 2 ? -1 : 1; }
        }
        if (li === 3) {                                              // this fjord's village, at the foot of the walls and clear of the name
          carveFalls(g, T);
          village(g, T);
        }
        return c;
      });
    }

    function fit(cw, ch, quality, ratio = 1, forced = 0) {
      dpr = Math.min(ratio || 1, 3);
      const devW = Math.round(cw * dpr), devH = Math.round(ch * dpr), portrait = ch > cw;
      ds = Math.max(1, Math.floor(Math.min(devW / (portrait ? 188 : 320), devH / (portrait ? 320 : 180))));
      while (ds > 1 && devW / ds < 150) ds--;
      if (forced) ds = forced;
      W = Math.ceil(devW / ds); H = Math.ceil(devH / ds); yH = Math.round(H * (portrait ? 0.76 : 0.72));
      canvas.width = W * ds; canvas.height = H * ds; canvas.style.width = (W * ds) / dpr + 'px'; canvas.style.height = (H * ds) / dpr + 'px';
      out.imageSmoothingEnabled = false;
      [skyC, skyX] = mk(W, yH); skyImg = skyX.createImageData(W, yH); [sceneC, sceneX] = mk(W * ds, yH); [waterC, waterX] = mk(W * ds, H - yH); sceneX.imageSmoothingEnabled = waterX.imageSmoothingEnabled = false;   // the mirror is as wide as the screen, so it can move by single screen pixels
      skyRow = new Uint32Array(W * yH);
      const band = yH / SKY.length;
      for (let y = 0; y < yH; y++) for (let x = 0; x < W; x++) { let b = Math.floor(y / band); const into = y - b * band; if (b < SKY.length - 1 && into > band - 4 && bay(x, y) < (into - (band - 4)) / 4) b++; skyRow[y * W + x] = SKY[Math.min(SKY.length - 1, b)]; }
      const r = Art.rng(seed + 3);
      stars = Array.from({ length: Math.round((W * yH) / 340) }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * yH * 0.8), p: r() * 7, s: 0.6 + r() * 1.8, big: r() < 0.06 }));
      layers = mountains();
      fadeC = null;
      if (blend) {
        fadeH = Math.max(10, Math.min(Math.round((H - yH) * 0.4), 34));
        const [c, g] = mk(W, fadeH); g.fillStyle = blend;
        for (let y = 0; y < fadeH; y++) { const p = smooth(0, 1, (y + 1) / (fadeH - 4)); for (let x = 0; x < W; x++) if (bay(x, y) < p) g.fillRect(x, y, 1, 1); }
        fadeC = c;
      }
    }

    /* The aurora: four curtains of light on the sky (320×130, scaled by K), drawn with the colour ramps and Bayer dithering. Nothing in it is a regular wave:
       the hems come from noise, every ray has its own length and brightness, the curtains break into patches that drift, and below the hem the light fades out
       (dithered) instead of stopping. AO moves all of the noise to another place, so every visit has its own sky. */
    function aurora(t, amp, mx, my, d, level, K, lift) {
      t += AO;
      const sin = Math.sin, pow = Math.pow, nz = (k, a) => AN[k & 3](a);
      const boost = (x, y) => { const gx = mx == null ? 0 : Math.exp(-Math.pow((x / W - mx) / 0.18, 2)); return gx ? 1 + 0.55 * gx * Math.exp(-Math.pow((y / yH - my) / 0.28, 2)) : 1; };
      const put = (x, y, I, ramp) => {
        let lv = Math.floor(I * 4.3 + (bay(x, y) - 0.5) * 0.9 + 0.35); if (lv > 4) lv = 4;
        const i = y * W + x; if (lv > 0 && lv >= level[i]) { level[i] = lv; d[i] = ramp[lv - 1]; }
      };
      const rampOf = (x, y, m) => (bay(x + 1, y + 3) < m ? RAMPS[1] : null);
      const nh = (rx, k, f, ph, sp = 0.04) => (nz(k, rx / 320 * f + ph + t * sp) - 0.5) * 2;
      /* one curtain: p.hem(rx) the lower edge, p.len the height of its rays, p.soft how far the light trails below the edge, p.gap how often it breaks, p.v its strength */
      const soft = (p) => {
        for (let x = 0; x < W; x++) {
          const rx = (x - W / 2) / K + 160, hemY = lift + p.hem(rx) * K;
          const lf = 0.3 + 0.95 * nz(p.seed, rx * 0.37 + p.seed * 7 + t * 0.03), Lray = Math.max(2, p.len(rx) * K * lf);
          const tail = Math.max(2, p.soft * K * (0.4 + 1.2 * nz(p.seed + 1, rx * 0.16 + p.seed * 3 + t * 0.04)));
          const patch = smooth(p.gap, p.gap + 0.22, nz(p.seed + 2, rx * 0.011 + p.seed * 5 + t * 0.012)), v = p.v(rx) * patch * amp;
          if (v <= 0.02) continue;
          const ray = clamp(0.5 + 0.32 * sin(rx * 0.62 + 2.4 * sin(rx * 0.06 + t * 0.35 + p.seed) + t * 0.6) + 0.3 * (nz(p.seed + 3, rx * 0.29 + t * 0.15 + p.seed) - 0.5) * 2 + 0.12 * sin(rx * 1.1 + 3 * sin(rx * 0.03 + p.seed)));
          const top = Math.max(0, Math.floor(hemY - Lray)), bottom = Math.min(yH - 1, Math.ceil(hemY + tail));
          for (let y = top; y <= bottom; y++) {
            let I;
            if (y <= hemY) { const q = 1 - (hemY - y) / Lray; if (q <= 0) continue; I = pow(q, 1.15) * (0.3 + 0.9 * ray); }
            else { const sdn = (y - hemY) / tail; I = (1 - sdn) * (1 - sdn) * (0.5 + 0.35 * ray); }
            I *= v * boost(x, y);
            const q2 = y <= hemY ? 1 - (hemY - y) / Lray : 1, r = p.violet ? rampOf(x, y, smooth(0.4, 0.95, 1 - q2) * 0.9) || p.ramp : p.ramp;
            put(x, y, I, r);
          }
        }
      };
      const spot = (rx) => 1 + 0.55 * Math.exp(-Math.pow((rx - (160 + 130 * sin(t * 0.09))) / 50, 2));      // a brighter stretch that travels slowly along the arcs
      soft({ seed: 8, ramp: RAMPS[2], violet: false, gap: 0.0, soft: 26, hem: (rx) => 60 + 20 * nh(rx, 1, 1.5, 1), len: () => 62, v: () => 0.45 });                                // the faint glow behind
      soft({ seed: 9, ramp: RAMPS[0], violet: true, gap: 0.14, soft: 15, hem: (rx) => 76 + 18 * nh(rx, 0, 1.9, 6) + 6 * nh(rx, 3, 6, 2), len: () => 50, v: spot });             // the big arc
      soft({ seed: 10, ramp: RAMPS[0], violet: true, gap: 0.26, soft: 12, hem: (rx) => 44 + 16 * nh(rx, 3, 1.6, 4) + 5 * nh(rx, 2, 6, 8), len: () => 34, v: (rx) => 0.75 * spot(rx) }); // the higher, smaller one
      soft({ seed: 11, ramp: RAMPS[2], violet: false, gap: 0.4, soft: 9, hem: (rx) => 96 + 9 * nh(rx, 2, 2.8, 5, 0.05), len: () => 22, v: () => 0.5 });                              // a few low wisps near the mountains
    }
    const STARS = [u32('#5f7fb6'), u32('#c8dcff'), u32('#ffffff')];
    function sky(t, amp, mx, my) {
      const d = new Uint32Array(skyImg.data.buffer); d.set(skyRow);
      for (const s of stars) {
        const v = Math.sin(t * s.s + s.p), c = STARS[v > 0.6 ? 2 : v > -0.2 ? 1 : 0], i = s.y * W + s.x; d[i] = c;
        if (s.big && v > 0.2 && s.x > 0 && s.x < W - 1 && s.y > 0) { d[i - 1] = d[i + 1] = d[i - W] = d[i + W] = STARS[0]; }
      }
      const level = new Uint8Array(W * yH);
      /* The aurora has one shape, drawn for a 320×130 sky and scaled by the same factor both ways: a wider screen shows more of it, a narrower one less,
         nothing is ever stretched. On tall screens it grows a little (up to 1.7×) and sits a bit lower in the sky. */
      const K = Math.min(1.7, yH / 130), lift = Math.max(0, yH - 130 * K) * 0.3;
      aurora(t, amp, mx, my, d, level, K, lift);
      skyX.putImageData(skyImg, 0, 0);
    }

    /* Which boats are out at time t. With a fleet number (the website passes a random one on every load) kinds, directions, lanes and positions
       differ each visit: one to three boats are already under way when the page opens, later ones sail in from outside the picture.
       Without it (stills, video) the traffic is always the same. */
    let sails = null, nextAt = 0, dice = null, lastType = 0;
    const OPEN = 20;                                                          // the time value of the first frame
    function traffic(t) {
      if (fleet == null) {
        const SLOT = 24, list = [];
        for (let k = Math.floor(t / SLOT) - 3; k <= Math.floor(t / SLOT); k++) {
          const r = Art.rng(k * 977 + 13), spawn = k * SLOT + r() * 16, type = (r() * 3) | 0, dir = r() < 0.5 ? 1 : -1, dur = 52 + r() * 34; r(); const ok = r() < 0.8;
          if (ok) list.push({ k, spawn, type, dir, dur, y0: (((k % 4) + 4) % 4) / 3 });                    // four lanes, taken in turn: a lane is free again after 96 s, longer than any crossing
        }
        return list;
      }
      let id = 0;
      const boat = (type, dir, dur, spawn, lane) => ({ k: ++id + Math.floor(spawn), type, dir, dur, spawn, y0: lane / 2, lane });
      if (!sails) {
        dice = Art.rng((Math.imul(fleet >>> 0, 2654435761) ^ 0x5bd1e995) >>> 0); for (let i = 0; i < 8; i++) dice();
        const kinds = [0, 1, 2], lanes = [0, 1, 2]; for (const a of [kinds, lanes]) for (let i = 2; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        const q = dice(), n = q < 0.18 ? 1 : q < 0.82 ? 2 : 3, side = dice() < 0.5;
        sails = [];
        for (let i = 0; i < n; i++) {                                          // already out: spread across the water, not on top of each other
          const at = n === 1 ? 0.1 + dice() * 0.8 : n === 2 ? (i === (side ? 0 : 1) ? 0.08 : 0.64) + dice() * 0.28 : [0.06, 0.4, 0.74][i] + dice() * 0.2;
          const dir = dice() < 0.5 ? 1 : -1, dur = 52 + dice() * 34;
          sails.push(boat(kinds[i], dir, dur, OPEN - (dir > 0 ? at : 1 - at) * dur, lanes[i]));
        }
        lastType = kinds[n - 1]; nextAt = OPEN + 7 + dice() * 18;
      }
      while (nextAt <= t) {                                                    // new arrivals: never the same kind twice in a row, and always on a strip of water nobody else is using
        const busy = new Set(sails.filter((b) => b.spawn + b.dur > nextAt).map((b) => b.lane)), free = [0, 1, 2].filter((l) => !busy.has(l));
        if (!free.length) { nextAt += 3; continue; }                           // all three strips taken: wait until one empties
        lastType = (lastType + 1 + Math.floor(dice() * 2)) % 3;
        sails.push(boat(lastType, dice() < 0.5 ? 1 : -1, 52 + dice() * 34, nextAt, free[Math.floor(dice() * free.length)]));
        nextAt += 16 + dice() * 24;
      }
      sails = sails.filter((b) => t - b.spawn <= b.dur);
      return sails;
    }

    function boats(t, shift) {                    // shift: how far the near shore has slid with the pointer, in screen pixels
      const rh = H - yH;
      for (const { k, spawn, type, dir, dur, y0 } of [...traffic(t)].sort((a, b) => a.y0 - b.y0)) {       // the nearer ones are drawn last
        const u = (t - spawn) / dur; if (u < 0 || u > 1) continue;
        const spr = BOATS[type], x = (dir > 0 ? -spr.width + u * (W + spr.width * 2) - spr.width / 2 : W + spr.width / 2 - u * (W + spr.width * 2)), bob = Math.sin(t * 1.7 + k) > 0.3 ? 1 : 0;
        const base = yH + Math.round(rh * (fadeC ? 0.38 + 0.26 * y0 : 0.5 + 0.3 * y0)) + bob;
        out.save(); out.translate(Math.round(x * ds) + Math.round(shift * (1.15 + 0.35 * y0)), base * ds);      // closer than the shore, so they slide a bit more (the nearest lane most)
        if (dir < 0) out.scale(-1, 1);                                                                      // the boats are drawn facing right: sailing left they are mirrored, wake included
        const w = spr.width * ds, h = spr.height * ds;
        for (let row = 0; row < Math.min(spr.height, 14, fadeC ? H - base - 8 : 99); row++) {                                    // its reflection, broken into wavering rows
          out.globalAlpha = 0.34 * (1 - row / 15);
          out.drawImage(spr, 0, spr.height - 1 - row, spr.width, 1, -w / 2 + Math.round(Math.sin(row * 0.9 + t * 3)) * ds, row * ds, w, ds);
        }
        out.globalAlpha = 1; out.drawImage(spr, -w / 2, -h, w, h);
        out.fillStyle = '#7fe8d8'; for (let i = 0; i < 5; i++) if ((Math.floor(t * 4) + i) % 3) out.fillRect(-w / 2 - (3 + i * 4) * ds, (i % 2) * ds - ds, 2 * ds, ds);   // wake
        out.restore();
      }
    }

    /* the mirror: rows are one art pixel tall and ripple in art pixels, but the shore they mirror slides in screen pixels, exactly with the mountains above */
    function water(t, amp, dev) {
      const rh = H - yH, g = waterX, wide = W * ds;
      sceneX.drawImage(skyC, 0, 0, W, yH, 0, 0, wide, yH); layers.forEach((c, i) => sceneX.drawImage(c, 0, 0, c.width, yH, -PAD * ds + dev[i], 0, c.width * ds, yH));
      g.globalAlpha = 1; g.fillStyle = '#07102a'; g.fillRect(0, 0, wide, rh);
      for (let y = 0; y < rh; y++) {
        const src = yH - 1 - Math.floor(y * 1.5); if (src < 0) break;
        const dp = y / rh, off = Math.round(Math.sin(y * 1.3 + t * 2.1) * (0.5 + dp * 1.6) + Math.sin(y * 0.37 - t * 1.3) * dp * 2.5);
        g.globalAlpha = 0.58 * (1 - dp * 0.75); g.drawImage(sceneC, 0, src, wide, 1, off * ds, y, wide, 1);
      }
      g.globalAlpha = 1; g.fillStyle = '#2b6d86'; g.fillRect(0, 0, wide, 1);
      for (let i = 0; i < Math.round(W / 11); i++) {                  // glints on the water
        const ph = i * 2.399, y = 2 + ((i * 29) % Math.max(1, rh - 4)), x = Math.floor((((i * 0.618) % 1) * W + Math.sin(t * 0.3 + ph) * 8 + W) % W), v = Math.sin(t * 1.6 + ph * 3);
        if (v < 0.1) continue; g.fillStyle = v > 0.75 ? '#8fffd8' : '#2f7f94'; g.fillRect(x * ds, y, (v > 0.75 ? 3 : 5) * ds, 1);
      }
      for (const f of falls) if (f.rows && f.rows.length) {                          // the white of the falls, broken up in the water
        for (let y = 1; y < Math.min(rh - 2, 20); y++) { const w = Math.max(2, Math.round(f.spread * 2 * (1 - y / 26))) - (y % 2) * 2; g.globalAlpha = 0.5 * (1 - y / 20); g.fillStyle = y % 3 ? '#8dbbe4' : '#eef8ff'; g.fillRect(Math.round(f.foot - w / 2 + Math.sin(y * 1.2 + t * 3.2) * 1.4) * ds + dev[3], y, Math.max(1, w) * ds, 1); }
      }
      g.globalAlpha = 1;
      for (const lx of lights) { g.fillStyle = '#ffd37a'; for (let y = 1; y < 11; y += 2) { g.globalAlpha = 0.5 * (1 - y / 12) * amp; g.fillRect(Math.round(lx - 2 + Math.sin(y + t * 3)) * ds + dev[3], y, 4 * ds, 1); } }
      g.globalAlpha = 1;
    }

    function render(t, o = {}) {
      if (!W) return;
      const intro = o.intro, T = intro == null ? 99 : intro, live = T < 50, amp = intro == null ? 1 : smooth(0.2, 2.2, T);
      const par = o.parallax || [0, 0, 0], devOff = [par[0] * 0.4, par[0], par[1], par[2]].map((v) => Math.round(v));
      sky(t, amp, o.mx == null ? null : o.mx, o.my == null ? 0.4 : o.my);
      out.globalAlpha = 1; out.drawImage(skyC, 0, 0, W * ds, yH * ds);
      layers.forEach((c, i) => out.drawImage(c, -PAD * ds + devOff[i], 0, c.width * ds, yH * ds));
      drawFalls(t, devOff[3]);
      water(t, amp, devOff); out.drawImage(waterC, 0, yH * ds, W * ds, (H - yH) * ds);
      if (fadeC) out.drawImage(fadeC, 0, (H - fadeH) * ds, W * ds, fadeH * ds);

      const left = Math.floor((W - LW) / 2), top = yH - 31;                       // the baseline of the name rests on the waterline
      const nm = o.name !== false;                                                // false: the scene without the name (backgrounds for other pages)
      if (nm) { paintDrape(drapeImg, t, T); drapeX.putImageData(drapeImg, 0, 0); }
      const shine = intro == null ? ((t * 0.12) % 4 < 1 ? (t * 0.12) % 4 : -1) : (T > 4.4 && T < 5.4 ? T - 4.4 : -1);
      const key = live || (shine > 0 && shine < 1) ? '' : 'still' + (Math.floor(t * 2.2) % 4 === 0);
      if (!key || key !== titleKey) { titleKey = key; titleImg.data.fill(0); paintTitle(titleImg, t, T, { glow: true, shine }); titleX.putImageData(titleImg, 0, 0); }
      const dx = (left - 8) * ds, dy = (top - 20) * ds;
      if (nm) out.drawImage(drapeC, dx, dy, DW * ds, DH * ds);
      const refl = intro == null ? 1 : smooth(1.8, 3.4, T);
      for (let row = 0; row < 12 && refl > 0 && nm; row++) {                            // the name in the water
        const src = M + 29 - row, off = Math.round(Math.sin(row * 1.1 + t * 2.4) * (0.4 + row / 12));
        out.globalAlpha = 0.26 * (1 - row / 12) * refl; out.drawImage(titleC, 0, src, TW, 1, (left - M + off) * ds, (yH + 9 + row) * ds, TW * ds, ds);
      }
      out.globalAlpha = 1;
      if (o.boats) boats(t, devOff[3]);                                 // order on the water: the name's reflection, then the boats, then the name and GAMES on top
      if (nm && (!live || T > GLYPH_END[2])) {                      // inside the o: the emblem at its own resolution (a whole number of screen pixels per dot)
        const q = Math.max(1, Math.round((10 * ds) / 33)), R = Math.ceil((10 * ds / q - 1) / 2);   // about 25 to 41 dots across, boat and star in the emblem's proportions
        if (!view || view.width !== 2 * R + 1 || viewQ !== q) { view = windowCanvas(R, null); viewQ = q; }
        const size = view.width * q;
        out.drawImage(view, Math.round((left + HOLE_C) * ds - size / 2), Math.round((top + 20) * ds - size / 2), size, size);
      }
      if (nm) out.drawImage(titleC, (left - M) * ds, (top - M) * ds, TW * ds, TH * ds);
      const gk = intro == null ? 1 : smooth(3.2, 4.0, T);
      if (gk > 0 && nm && o.games !== false) { const shown = Math.round(GW * gk); out.drawImage(gamesC, 0, 0, shown, GH, Math.floor((W - GW) / 2) * ds, (yH + 20) * ds, shown * ds, GH * ds); }
    }

    return {
      kind: 'pixel', fjordName: F.name, fit, render, boatsAt: (t) => traffic(t).filter((b) => t >= b.spawn && t <= b.spawn + b.dur).map((b) => ({ ...b })),   // (for tests)
      get size() { return [W * ds, H * ds]; },
      destroy() { layers = []; },
    };
  }

  /* ═════════ the logo on its own: for the page, the press kit and the icons ═════════ */
  const titleCanvas = (scheme, extra) => { const [c, g] = mk(TW, TH), img = g.createImageData(TW, TH); paintTitle(img, 0.2, 99, { glow: false, shine: -1, scheme, ...extra }); g.putImageData(img, 0, 0); return c; };
  function crop(c, pad) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const [o, g] = mk(x1 - x0 + 1 + pad * 2, y1 - y0 + 1 + pad * 2); g.drawImage(c, x0 - pad, y0 - pad, o.width, o.height, 0, 0, o.width, o.height); return o;
  }
  /* the name alone (wordmark), or with the aurora behind it and GAMES under it (lockup). The letters are the same pixels as on the site, written at 4×
     so that the view inside the o can be drawn in full detail. */
  const K = 4;
  function wordmark(scheme = 'light', { drape = false, games = false } = {}) {
    const [c, g] = mk((LW + 32) * K, (LH + 64) * K), ox = 16, oy = 24; g.imageSmoothingEnabled = false;
    const put = (src, x, y) => g.drawImage(src, x * K, y * K, src.width * K, src.height * K);
    if (drape) { const [dc, dg] = mk(DW, DH), img = dg.createImageData(DW, DH); paintDrape(img, 0, 99, scheme); dg.putImageData(img, 0, 0); put(dc, ox - 8, oy - 20); }
    const w = windowCanvas(20, SCHEMES[scheme].mono);
    if (SCHEMES[scheme].mono) g.clearRect((ox + HOLE_X) * K + 4, (oy + 15) * K + 4, 32, 32);
    g.drawImage(w, (ox + HOLE_C) * K - 20, (oy + 20) * K - 20);
    put(titleCanvas(scheme, { halo: drape }), ox - M, oy - M);
    if (games) put(gamesCanvas(scheme), ox + Math.floor((LW - GW) / 2), oy + 45);
    return crop(c, 3 * K);
  }
  /* the small logo of the page header: shown pixel for pixel, with the tiny window */
  function logo() { const [o, g] = mk(LW + 6, LH + 6); g.drawImage(titleCanvas('light', { tiny: true }), M - 3, M - 3, LW + 6, LH + 6, 0, 0, LW + 6, LH + 6); return o; }
  /* the emblem, 49×49: a ring around the same view */
  function emblem(scheme = 'light') {
    const mono = SCHEMES[scheme].mono, [c, g] = mk(49, 49);
    const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < 49; y++) for (let x = 0; x < 49; x++) {
      const d = Math.hypot(x - 24, y - 24); if (d > 24.4) continue;
      if (d > 23.2) put(x, y, mono || '#0a1136');
      else if (d > 20.4) put(x, y, mono || (x + y > 58 ? (y > 35 ? '#4fbfa4' : '#8fa6de') : y < 17 ? '#ffffff' : y < 31 ? '#eef6ff' : y < 40 ? '#b9f0e4' : '#86efc6'));
    }
    paintWindow(put, 24, 24, 20, mono);
    return c;
  }
  /* a smaller, simpler emblem for browser tabs */
  function mark() {
    const [c, g] = mk(25, 25), put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { const d = Math.hypot(x - 12, y - 12); if (d <= 12.4 && d > 9.4) put(x, y, y < 9 ? '#ffffff' : y < 16 ? '#eef6ff' : '#9ff0cf'); }
    paintWindow(put, 12, 12, 9, null);
    return c;
  }

  function setLogo(o) { LOGO = makeLogo(o); LW = LOGO.LW; SAMPLES = LOGO.SAMPLES; GLYPH_END = LOGO.GLYPH_END; WHEN = LOGO.WHEN; HOLE_X = LOGO.holeX; HOLE_C = LOGO.holeC; SPARK_X = LOGO.sparkX; TW = LW + M * 2; TH = LH + M * 2; DW = LW + 16; return LOGO; }
  window.FjordlysPixel = { create, logo, mark, wordmark, emblem, setLogo };
})();
