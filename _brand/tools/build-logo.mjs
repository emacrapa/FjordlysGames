// Fjordlys Games — logo generator.   Run:  node tools/build-logo.mjs
// Writes every SVG to _brand/logo/, mirrors them into the site (assets/logo/, favicon.svg) and writes
// js/lettering.js (the lettering as data for the canvas renderer).
// Idea: an aurora curtain hangs behind the name, and the "o" is a window onto a fjord (cliffs, water, aurora).
import { mkdirSync, writeFileSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYOUT, STROKES, SW, SPARK, sparkD, gamesD, curtainShape, CURTAIN, WINDOW, windowDefs, windowBody, CLIFF_L, CLIFF_R, RIDGE, SHIP } from './lettering.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, '..');                 // the website repo root (this kit lives in site/_brand)
const out = join(root, 'logo');
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) rmSync(join(out, f));

export const C = { night: '#050914', green: '#58F2B2', violet: '#8B6CFF', snow: '#F4F7FA', mist: '#A9B8CC', slate: '#46566E' };
const W = LAYOUT.width, PAD = 14;
const svg = (vb, body, label = 'Fjordlys Games') => { const [x, y, w, h] = vb; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w * 2)}" height="${Math.round(h * 2)}" role="img" aria-label="${label}"><title>${label}</title>${body}</svg>\n`; };

const letterGrad = (id, dark = false) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="142">${dark
  ? '<stop offset="0" stop-color="#0b1426"/><stop offset=".6" stop-color="#0d2236"/><stop offset="1" stop-color="#11505a"/>'
  : '<stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e3edff"/><stop offset="1" stop-color="#9ff0d6"/>'}</linearGradient>`;
const curtainDefs = (dark = false) => `<linearGradient id="cs" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="0" y2="-56">${dark
  ? '<stop offset="0" stop-color="#0fb27f"/><stop offset=".45" stop-color="#12998c"/><stop offset=".8" stop-color="#5a5be8"/><stop offset="1" stop-color="#5a5be8" stop-opacity="0"/>'
  : '<stop offset="0" stop-color="#9dffd8"/><stop offset=".45" stop-color="#46e0b8"/><stop offset=".8" stop-color="#8d7bff"/><stop offset="1" stop-color="#8d7bff" stop-opacity="0"/>'}</linearGradient>
<filter id="cb1" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="4.5"/></filter><filter id="cb2" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="1.4"/></filter><filter id="cb3" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation=".45"/></filter>`;
const curtainSvg = (c, dark) => { const fringe = `<path d="M${c.bot.map((q) => q.join(' ')).join('L')}" fill="none" stroke="${dark ? '#0fb27f' : '#c4ffe9'}" stroke-width="2.4" stroke-linejoin="round" opacity=".7"/>`;
  const st = c.stripes.map((q) => `<rect x="${q.x}" y="${q.y1}" width="1.3" height="${(q.y2 - q.y1).toFixed(1)}" fill="url(#cs)" opacity="${(q.o * 2.6).toFixed(2)}"/>`).join('');
  return `<g filter="url(#cb1)"><path d="${c.d}" fill="url(#cs)" opacity=".8"/></g><g filter="url(#cb3)">${st}</g><g filter="url(#cb2)">${fringe}</g>`; };
const curtain = (dark = false) => curtainSvg(curtainShape(0), dark);

const strokesOf = (pred) => STROKES.filter(pred).map((s) => `<path d="${s.d}"/>`).join('');
const ring = (stroke, halo) => `${halo ? `<g fill="none" stroke="${halo}" stroke-width="${SW + 6}" stroke-linecap="round" stroke-linejoin="round" opacity=".45">${strokesOf(() => true)}</g>` : ''}<g fill="none" stroke="${stroke}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round">${strokesOf((s) => s.ch !== 'o')}</g>`;
const oRing = (stroke) => `<g fill="none" stroke="${stroke}" stroke-width="${SW}">${strokesOf((s) => s.ch === 'o')}</g>`;
const word = (stroke, { halo = null, window: win = true, spark = C.green } = {}) => `${ring(stroke, halo)}${win ? windowBody(WINDOW.cx, WINDOW.cy, WINDOW.r, 'w') : ''}${oRing(stroke)}<path d="${sparkD(SPARK)}" fill="${spark}"/>`;

const games = gamesD(24, 0.62, 0, 0), GY = 140 + 38;
const gamesPath = (col) => `<path transform="translate(${(W - games.width) / 2} ${GY})" d="${games.d}" fill="none" stroke="${col}" stroke-width="${games.stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
const TOP = -56;
const WM_VB = [-PAD, TOP - PAD, W + PAD * 2, 140 - TOP + PAD * 2];
const LK_VB = [-PAD, TOP - PAD, W + PAD * 2, GY + 24 - TOP + PAD * 2];

const files = {};
const V = { light: { dark: false, spark: C.green, games: C.mist, halo: C.night }, dark: { dark: true, spark: '#0fb27f', games: C.slate, halo: '#ffffff' } };
for (const [name, v] of Object.entries(V)) {
  const defs = `<defs>${letterGrad('tg', v.dark)}${curtainDefs(v.dark)}${windowDefs('w')}</defs>`;
  const body = `${defs}${curtain(v.dark)}${word('url(#tg)', { halo: v.halo, spark: v.spark })}`;
  files[`wordmark-${name}.svg`] = svg(WM_VB, body);
  files[`lockup-${name}.svg`] = svg(LK_VB, body + gamesPath(v.games));
}
/* letters + window, no curtain (navigation bars, small sizes) */
const PL_VB = [-4, -4, W + 8, 148];
files['wordmark-plain-light.svg'] = svg(PL_VB, `<defs>${letterGrad('tg')}${windowDefs('w')}</defs>${word('url(#tg)')}`);
files['wordmark-plain-dark.svg'] = svg(PL_VB, `<defs>${letterGrad('tg', true)}${windowDefs('w')}</defs>${word('url(#tg)', { spark: '#0fb27f' })}`);
/* one colour: letters, the cliffs of the valley as a silhouette inside the o, no curtain */
for (const [name, col] of [['mono-light', C.snow], ['mono-dark', C.night]]) {
  const cliff = `<g transform="translate(${WINDOW.cx} ${WINDOW.cy}) scale(${WINDOW.r})"><clipPath id="mc"><circle r="1"/></clipPath><g clip-path="url(#mc)" fill="${col}"><path d="${CLIFF_L}"/><path d="${CLIFF_R}"/><rect x="-1" y=".62" width="2" height=".1"/></g></g>`;
  const body = `${ring(col, null)}${cliff}${oRing(col)}<path d="${sparkD(SPARK)}" fill="${col}"/>`;
  files[`wordmark-${name}.svg`] = svg(PL_VB, body);
  files[`lockup-${name}.svg`] = svg([-4, -4, W + 8, GY + 24 + 8], body + gamesPath(col));
}

/* ───── the mark: the window onto the fjord, as a round emblem ───── */
const emblem = (strokeW, detail) => `<defs>${letterGrad('mt')}${windowDefs('w')}</defs>${windowBody(100, 100, 100 - strokeW - 1, 'w', { detail })}<circle cx="100" cy="100" r="${100 - strokeW / 2}" fill="none" stroke="url(#mt)" stroke-width="${strokeW}"/>`;
const mtFix = (s) => s.replace('id="mt" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="142"', 'id="mt" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="200"');
files['mark.svg'] = svg([0, 0, 200, 200], mtFix(emblem(8, 1)));
files['icon-simple.svg'] = svg([0, 0, 200, 200], mtFix(emblem(15, 0)));
const monoMark = (col) => `<clipPath id="mc"><circle cx="100" cy="100" r="87"/></clipPath><circle cx="100" cy="100" r="95" fill="none" stroke="${col}" stroke-width="8"/><g clip-path="url(#mc)"><g fill="${col}" transform="translate(100 100) scale(87)"><path d="${CLIFF_L}"/><path d="${CLIFF_R}"/><rect x="-1" y=".4" width="2" height=".05"/><rect x="-.6" y=".6" width="1.2" height=".04"/><g transform="translate(.03 .3) scale(.62)"><path d="${SHIP.hull}"/><path d="${SHIP.sail}"/><path d="${SHIP.mast}"/><path d="${SHIP.yard}"/></g></g></g>`;
files['mark-mono-light.svg'] = svg([0, 0, 200, 200], monoMark(C.snow));
files['mark-mono-dark.svg'] = svg([0, 0, 200, 200], monoMark(C.night));

/* ───── animated lockup (web, SMIL): the curtain sways, the spark breathes ───── */
const PH = [0, 2.1, 4.2, 6.28].map((ph) => curtainShape(ph));
const anim = `<g filter="url(#cb1)"><path fill="url(#cs)" opacity=".8"><animate attributeName="d" dur="9s" repeatCount="indefinite" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1" keyTimes="0;.33;.66;1" values="${PH.map((c) => c.d).join(';')}"/></path></g><g filter="url(#cb3)">${PH[0].stripes.map((q) => `<rect x="${q.x}" y="${q.y1}" width="1.3" height="${(q.y2 - q.y1).toFixed(1)}" fill="url(#cs)" opacity="${(q.o * 2.6).toFixed(2)}"/>`).join('')}</g>`;
files['lockup-animated.svg'] = svg(LK_VB, `<defs>${letterGrad('tg')}${curtainDefs()}${windowDefs('w')}</defs>${anim}${ring('url(#tg)', C.night)}${windowBody(WINDOW.cx, WINDOW.cy, WINDOW.r, 'w')}${oRing('url(#tg)')}<g transform="translate(${SPARK.cx} ${SPARK.cy})"><path d="${sparkD({ cx: 0, cy: 0, r: SPARK.r })}" fill="${C.green}"><animateTransform attributeName="transform" type="scale" values="1;.55;1.15;1" keyTimes="0;.4;.7;1" dur="3.2s" repeatCount="indefinite"/></path></g>${gamesPath(C.mist)}`);

for (const [f, s] of Object.entries(files)) { writeFileSync(join(out, f), s); console.log('✓ _brand/logo/' + f, (s.length / 1024).toFixed(1) + ' KB'); }

const siteLogo = join(site, 'assets', 'logo'); mkdirSync(siteLogo, { recursive: true });
for (const f of readdirSync(siteLogo)) rmSync(join(siteLogo, f));
for (const f of readdirSync(out)) copyFileSync(join(out, f), join(siteLogo, f));
copyFileSync(join(out, 'icon-simple.svg'), join(site, 'favicon.svg'));

/* lettering as data for the canvas renderer (classic script, so it also works from file://) */
const data = {
  width: W, height: 140, baseline: 100, xheight: 40, sw: SW,
  strokes: STROKES, spark: SPARK, sparkD: sparkD({ cx: 0, cy: 0, r: SPARK.r }),
  window: { ...WINDOW, cliffL: CLIFF_L, cliffR: CLIFF_R, ridge: RIDGE, ship: SHIP },
  games: { d: games.d, width: games.width, h: 24, stroke: games.stroke },
};
writeFileSync(join(site, 'js', 'lettering.js'), `/* generated by tools/build-logo.mjs — do not edit */\nwindow.FJ = ${JSON.stringify(data)};\n`);
console.log('→ assets/logo, favicon.svg, js/lettering.js');
