// Fjordlys Games — custom lettering "fjordlys", v3.
// Soft geometric lowercase drawn as ONE-WEIGHT strokes (round caps/joins): every letter has the same stroke, so the weights are balanced.
// The "y" is the fjord: its two arms are the cliffs, and an aurora curtain rises from the valley between them up to ascender height.
// Metrics (outer edges): ascender top 0, x-height 40, baseline 100, descender bottom 140; stroke SW = 15 (centre-lines are inset by 7.5).

export const SW = 15;
const R = SW / 2;

/* centre-line paths per glyph, local coordinates (outer bounding box starts at x = 0) */
export const GLYPH = {
  f: { w: 56, strokes: ['M24 92.5V32C24 17 33 7.5 48 7.5', 'M7.5 47.5H42'] },
  j: { w: 34, strokes: ['M26 47.5V112C26 124 20 132.5 8 132.5'] },
  o: { w: 65, strokes: ['M57.5 70A25 25 0 1 1 7.5 70A25 25 0 1 1 57.5 70'] },
  r: { w: 47, strokes: ['M7.5 47.5V92.5', 'M7.5 74C7.5 58 17 47.5 30 47.5C34 47.5 37.5 48.4 40 50'] },
  d: { w: 65, strokes: ['M57.5 70A25 25 0 1 1 7.5 70A25 25 0 1 1 57.5 70', 'M57.5 7.5V92.5'] },
  l: { w: 15, strokes: ['M7.5 7.5V92.5'] },
  y: { w: 56, strokes: ['M7.5 47.5V72C7.5 84 16.5 92.5 28 92.5C39.5 92.5 48.5 84 48.5 72', 'M48.5 47.5V118C48.5 127 42.5 132.5 33 132.5'] },
  s: { w: 46, strokes: ['M42 57C38 50.5 33 47.5 26 47.5C16 47.5 10.5 52.5 10.5 59.5C10.5 66.5 17 69 26 70.8C35 72.6 42 75.2 42 83C42 89.5 36.5 92.5 26.5 92.5C18 92.5 12 90 8 84'] },
};
export const ORDER = ['f', 'j', 'o', 'r', 'd', 'l', 'y', 's'];
const GAPS = { f: -12, j: 8, o: 8, r: 4, d: 10, l: 10, y: 10 };   // gap AFTER each letter (optical spacing)
export const LAYOUT = (() => {
  const xs = {}; let x = 0;
  for (const ch of ORDER) { xs[ch] = x; x += GLYPH[ch].w + (GAPS[ch] ?? 0); }
  return { xs, width: x - (GAPS.s ?? 0), height: 140, baseline: 100, xheight: 40 };
})();

const sh = (d, dx) => d.replace(/([MLCAHVQ])([^MLCAHVQZ]*)/g, (m, c, rest) => {
  const nums = rest.trim().split(/[\s,]+/).filter(Boolean).map(Number);
  if (c === 'H') return `H${+(nums[0] + dx).toFixed(2)}`;
  if (c === 'V') return `V${nums[0]}`;
  if (c === 'A') { const o = []; for (let i = 0; i < nums.length; i += 7) { o.push(nums[i], nums[i + 1], nums[i + 2], nums[i + 3], nums[i + 4], +(nums[i + 5] + dx).toFixed(2), nums[i + 6]); } return `A${o.join(' ')}`; }
  const o = nums.map((v, i) => (i % 2 === 0 ? +(v + dx).toFixed(2) : v)); return c + o.join(' ');
});
/** every stroke of the word with absolute x, in writing order */
export const STROKES = ORDER.flatMap((ch) => GLYPH[ch].strokes.map((d, i) => ({ ch, i, d: sh(d, LAYOUT.xs[ch]) })));
export const wordStrokeD = () => STROKES.map((s) => s.d).join('');

/* j-dot: a small four-point spark */
export const SPARK = { cx: LAYOUT.xs.j + 26, cy: 14, r: 12 };

const n = (v) => +v.toFixed(2);
export function sparkD({ cx, cy, r }, k = 0.2) {
  const a = r * k;
  return `M${n(cx)} ${n(cy - r)}L${n(cx + a)} ${n(cy - a)}L${n(cx + r)} ${n(cy)}L${n(cx + a)} ${n(cy + a)}L${n(cx)} ${n(cy + r)}L${n(cx - a)} ${n(cy + a)}L${n(cx - r)} ${n(cy)}L${n(cx - a)} ${n(cy - a)}Z`;
}

/** The aurora curtain behind the word: ONE continuous drape (a soft body with a wavy lower edge) plus very fine vertical striations.
 *  Same formulas live in site/js/art.js (it animates them): keep the two in sync. */
export const CURTAIN = { top: -56, bottom: 46 };
const sstep = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export function curtainShape(phase = 0) {
  const Wd = LAYOUT.width, bot = [], top = [];
  for (let x = 6; x <= Wd - 6; x += 4) {
    const by = 34 + 9 * Math.sin(x * 0.03 + 1 + phase) + 4 * Math.sin(x * 0.071 + 2 + phase * 1.3);
    const tp = sstep(6, 90, x) * sstep(Wd - 6, Wd - 90, x);
    const h = (30 + 30 * (0.5 + 0.5 * Math.sin(x * 0.021 + 0.4 + phase * 0.8)) * (0.72 + 0.28 * Math.sin(x * 0.057 + 2 + phase))) * tp;
    bot.push([x, +by.toFixed(1)]); top.push([x, +(by - h).toFixed(1)]);
  }
  const f = (p) => p[0] + ' ' + p[1];
  const d = 'M' + top.map(f).join('L') + 'L' + [...bot].reverse().map(f).join('L') + 'Z';
  const stripes = [];
  for (let x = 10; x < Wd - 10; x += 3.1) { const i = Math.min(top.length - 1, Math.round((x - 6) / 4)); stripes.push({ x: +x.toFixed(1), y1: top[i][1], y2: bot[i][1], o: +(0.05 + 0.14 * Math.abs(Math.sin(x * 1.7) * Math.cos(x * 0.37))).toFixed(2) }); }
  return { d, top, bot, stripes };
}

/** The o is a window onto a fjord: sky and aurora, two cliffs forming the valley, water with reflections.
 *  Drawn in unit space (circle of radius 1 around the origin) so the same scene serves the letter and the round mark. */
export const WINDOW = { cx: LAYOUT.xs.o + 32.5, cy: 70, r: 18 };
export function windowDefs(p = 'w') {
  return `<linearGradient id="${p}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a86"/><stop offset=".5" stop-color="#1a5594"/><stop offset="1" stop-color="#0f3a5c"/></linearGradient>
<linearGradient id="${p}au" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#9dffd8"/><stop offset=".45" stop-color="#46e0b8"/><stop offset=".8" stop-color="#8d7bff"/><stop offset="1" stop-color="#8d7bff" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6a86"/><stop offset="1" stop-color="#06182a"/></linearGradient>
<filter id="${p}b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation=".035"/></filter><filter id="${p}b2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation=".06"/></filter>
<clipPath id="${p}c"><circle r="1"/></clipPath>`;
}
export const CLIFF_L = 'M-1.1 .3V-.65L-.9 -.78L-.78 -.5L-.7 -.2L-.52 .05L-.42 .3Z', CLIFF_R = 'M1.1 .3V-.5L.95 -.62L.82 -.36L.72 -.1L.58 .08L.5 .3Z', RIDGE = 'M-1.1 .3V.12L-.7 .02L-.5 .14L-.25 -.04L0 .12L.3 .02L.55 .15L.8 -.02L1.1 .1V.3Z';
/* a longship (dragon prow, sheer line, square sail, rigging) drawn in unit coordinates: width ≈ 1.2, waterline y = 0, keel +.12, mast top −.6.
   It is the one nod to games in the logo: a player in no hurry, under the light. */
export const SHIP = {
  hull: 'M-.55 -.17L-.5 -.15Q0 .07 .46 -.14L.5 -.22C.5 -.3 .52 -.36 .58 -.36C.62 -.36 .66 -.33 .67 -.3L.6 -.29C.57 -.29 .56 -.26 .56 -.22L.55 -.12Q.42 .11 0 .12Q-.4 .11 -.55 -.17Z',
  mast: 'M-.012 -.6H.012V-.04H-.012Z', yard: 'M-.3 -.52H.3V-.5H-.3Z',
  sail: 'M-.28 -.5Q0 -.44 .28 -.5L.25 -.15Q0 -.09 -.25 -.15Z', rig: 'M0 -.6L.52 -.22M0 -.6L-.52 -.16',
};
const shipSvg = (o = 1) => `<g opacity="${o}" fill="#04080f"><path d="${SHIP.hull}"/><path d="${SHIP.sail}" fill="#101d33"/><path d="${SHIP.mast}"/><path d="${SHIP.yard}"/><path d="${SHIP.rig}" stroke="#04080f" stroke-width=".011" fill="none"/></g>`;
const CL = CLIFF_L, CR = CLIFF_R;
export function windowBody(cx, cy, r, p = 'w', { detail = 1 } = {}) {
  const bY = (x) => -0.1 + 0.07 * Math.sin(x * 2.1), hY = (x) => 0.38 + 0.26 * (0.5 + 0.5 * Math.sin(x * 3.2 + 0.5));
  const pts = []; for (let x = -1.05; x <= 1.05; x += 0.07) pts.push(+x.toFixed(2));
  const body = 'M' + pts.map((x) => x + ' ' + (bY(x) - hY(x)).toFixed(3)).join('L') + 'L' + [...pts].reverse().map((x) => x + ' ' + bY(x).toFixed(3)).join('L') + 'Z';
  let stripes = ''; for (let x = -0.98; x < 1; x += 0.045) stripes += `<rect x="${x.toFixed(3)}" y="${(bY(x) - hY(x)).toFixed(3)}" width=".014" height="${hY(x).toFixed(3)}" fill="url(#${p}au)" opacity="${(0.2 + 0.4 * Math.abs(Math.sin(x * 23))).toFixed(2)}"/>`;
  const stars = detail ? [[-.62, -.72], [.55, -.74], [.78, -.35], [-.3, -.42], [-.85, -.3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".022" fill="#eaf3ff" opacity=".8"/>`).join('') : '';
  const star = `<g filter="url(#${p}b)"><path d="${sparkD({ cx: 0.1, cy: -0.55, r: 0.2 })}" fill="#fff" opacity=".9"/></g><path d="${sparkD({ cx: 0.1, cy: -0.55, r: detail ? 0.2 : 0.26 })}" fill="#fff"/>`;
  return `<g transform="translate(${cx} ${cy}) scale(${r})"><g clip-path="url(#${p}c)">
<rect x="-1" y="-1" width="2" height="2" fill="url(#${p}sk)"/>${stars}
<g filter="url(#${p}b2)"><path d="${body}" fill="url(#${p}au)" opacity=".9"/></g><g filter="url(#${p}b)">${stripes}</g>
<path d="M-1 -.02C-.7 -.12 -.4 .02 -.1 -.08S.6 -.1 1 -.04" fill="none" stroke="#c4ffe9" stroke-width=".06" filter="url(#${p}b)" opacity=".8"/>${star}
<rect x="-1" y=".3" width="2" height=".8" fill="url(#${p}wt)"/>
<g transform="translate(0 .6) scale(1 -1)" opacity=".5"><path d="${RIDGE}" fill="#16466a"/><path d="${CL}" fill="#050a16"/><path d="${CR}" fill="#050a16"/></g>
<ellipse cx="0" cy=".52" rx=".4" ry=".07" fill="#46e0b8" opacity=".5" filter="url(#${p}b2)"/>${detail ? `<g transform="translate(.03 .3) scale(.62 -.62)" opacity=".55">${shipSvg(.5)}</g>` : ''}
<path d="${RIDGE}" fill="#16466a"/><path d="${CL}" fill="#050a16"/><path d="${CR}" fill="#050a16"/>
<path d="M-.9 -.78L-.78 -.5L-.7 -.2L-.52 .05L-.42 .3M.95 -.62L.82 -.36L.72 -.1L.58 .08L.5 .3" fill="none" stroke="#6fc6d6" stroke-width=".025" stroke-linejoin="round" opacity=".75"/>
<rect x="-1" y=".298" width="2" height=".012" fill="#7dffc9" opacity=".5"/>${detail ? `<g transform="translate(.03 .3) scale(.62)">${shipSvg(1)}</g>` : ''}</g></g>`;
}

/** GAMES: monoline rounded caps matching the strokes */
export function gamesD(h = 24, track = 0.62, x0 = 0, y0 = 0) {
  const w = h * 0.8, tr = h * track;
  const L = [
    (x) => `M${n(x + w * 0.96)} ${n(y0 + h * 0.2)}C${n(x + w * 0.82)} ${n(y0 + h * 0.04)} ${n(x + w * 0.66)} ${n(y0)} ${n(x + w / 2)} ${n(y0)}C${n(x + w * 0.2)} ${n(y0)} ${n(x)} ${n(y0 + h * 0.2)} ${n(x)} ${n(y0 + h / 2)}C${n(x)} ${n(y0 + h * 0.8)} ${n(x + w * 0.2)} ${n(y0 + h)} ${n(x + w / 2)} ${n(y0 + h)}C${n(x + w * 0.82)} ${n(y0 + h)} ${n(x + w)} ${n(y0 + h * 0.8)} ${n(x + w)} ${n(y0 + h * 0.55)}H${n(x + w * 0.55)}`,
    (x) => `M${n(x)} ${n(y0 + h)}L${n(x + w / 2)} ${n(y0)}L${n(x + w)} ${n(y0 + h)}M${n(x + w * 0.2)} ${n(y0 + h * 0.68)}H${n(x + w * 0.8)}`,
    (x) => `M${n(x)} ${n(y0 + h)}V${n(y0)}L${n(x + w / 2)} ${n(y0 + h * 0.6)}L${n(x + w)} ${n(y0)}V${n(y0 + h)}`,
    (x) => `M${n(x + w)} ${n(y0)}H${n(x)}V${n(y0 + h)}H${n(x + w)}M${n(x)} ${n(y0 + h / 2)}H${n(x + w * 0.72)}`,
    (x) => `M${n(x + w * 0.9)} ${n(y0 + h * 0.2)}C${n(x + w * 0.78)} ${n(y0 + h * 0.06)} ${n(x + w * 0.62)} ${n(y0)} ${n(x + w / 2)} ${n(y0)}C${n(x + w * 0.22)} ${n(y0)} ${n(x + w * 0.06)} ${n(y0 + h * 0.14)} ${n(x + w * 0.06)} ${n(y0 + h * 0.28)}C${n(x + w * 0.06)} ${n(y0 + h * 0.46)} ${n(x + w * 0.9)} ${n(y0 + h * 0.5)} ${n(x + w * 0.94)} ${n(y0 + h * 0.74)}C${n(x + w * 0.96)} ${n(y0 + h * 0.92)} ${n(x + w * 0.7)} ${n(y0 + h)} ${n(x + w / 2)} ${n(y0 + h)}C${n(x + w * 0.3)} ${n(y0 + h)} ${n(x + w * 0.12)} ${n(y0 + h * 0.94)} ${n(x + w * 0.02)} ${n(y0 + h * 0.8)}`,
  ];
  let x = x0, d = '';
  for (const f of L) { d += f(x); x += w + tr; }
  return { d, width: x - tr - x0, h, stroke: h * 0.17 };
}
