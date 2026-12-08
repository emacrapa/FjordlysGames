// The scattered pixel stars behind the lower sections of the site.   node _brand/tools/build-stars.mjs  →  assets/pixel/stars-a.svg, stars-b.svg
// Two tiles of unrelated sizes are laid over each other, so no grid shows up. Positions are random but never crowded (and wrap at the edges).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let seed = 20261208;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
for (let i = 0; i < 10; i++) rnd();

function tile(name, W, H, count, minDist, kinds) {
  const pts = [];
  for (let tries = 0; pts.length < count && tries < 20000; tries++) {
    const x = Math.floor(rnd() * (W / 2)) * 2, y = Math.floor(rnd() * (H / 2)) * 2;
    if (pts.every(([a, b]) => { const dx = Math.min(Math.abs(a - x), W - Math.abs(a - x)), dy = Math.min(Math.abs(b - y), H - Math.abs(b - y)); return dx * dx + dy * dy > minDist * minDist; })) pts.push([x, y]);
  }
  const total = kinds.reduce((s, k) => s + k.weight, 0), rects = [];
  for (const [x, y] of pts) {
    let pick = rnd() * total, k = kinds[0]; for (const c of kinds) { pick -= c.weight; if (pick <= 0) { k = c; break; } }
    const px = Math.min(x, W - 8), py = Math.min(y, H - 8);
    if (k.cross) rects.push(`<path fill="${k.color}" d="M${px + 2} ${py}h2v2h2v2h-2v2h-2v-2h-2v-2h2z"/>`);
    else rects.push(`<rect x="${px}" y="${py}" width="${k.size}" height="${k.size}" fill="${k.color}"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  writeFileSync(fileURLToPath(new URL(`../../assets/pixel/${name}`, import.meta.url)), svg);
  console.log('✓ assets/pixel/' + name, pts.length, 'stars');
}

tile('stars-a.svg', 974, 886, 62, 58, [{ weight: 52, size: 2, color: '#34528c' }, { weight: 26, size: 2, color: '#5f7fb6' }, { weight: 8, size: 2, color: '#a9c4f2' }, { weight: 6, size: 4, color: '#2b4576' }, { weight: 8, cross: true, color: '#4d6ca6' }]);
tile('stars-b.svg', 626, 562, 17, 80, [{ weight: 70, size: 2, color: '#24406a' }, { weight: 30, size: 2, color: '#3d5c94' }]);
