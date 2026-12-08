// One page per game, from js/games.js.   node _brand/tools/build-games.mjs
// Writes games/<slug>.html, the placeholder covers, and refreshes the game addresses in sitemap.xml.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../../js/games.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const SITE = 'https://fjordlysgames.com';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (p) => (/^https?:/.test(p) ? p : '../' + p);

function page(g) {
  const facts = [['Genre', g.genre], ['Platforms', g.platforms], ['Release', g.release]].filter(([, v]) => v);
  const cover = g.cover ? `<div class="cover game-cover" style="background-image:url('${esc(abs(g.cover))}')" role="img" aria-label="${esc(g.title)}"></div>` : '<div class="cover empty game-cover" role="img" aria-label="No pictures yet"></div>';
  return `<!doctype html>
<html lang="en" data-style="pixel">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(g.title)} — Fjordlys Games</title>
<meta name="description" content="${esc(g.summary)}">
<meta name="theme-color" content="#050914">
<link rel="canonical" href="${SITE}/games/${g.slug}.html">
<link rel="icon" href="../assets/pixel/icon.png" type="image/png">
<link rel="apple-touch-icon" href="../assets/pixel/apple-touch.png">
<link rel="preload" href="../fonts/FjordlysPixel.ttf" as="font" type="font/ttf" crossorigin>
<meta property="og:title" content="${esc(g.title)} — Fjordlys Games">
<meta property="og:description" content="${esc(g.summary)}">
<meta property="og:image" content="${SITE}/${g.cover && !/^https?:/.test(g.cover) ? g.cover : 'assets/pixel/og.png'}">
<link rel="stylesheet" href="../css/site.css">
</head>
<body class="doc-page">
<header class="nav doc-nav">
  <a class="brand" href="../" aria-label="Fjordlys Games, home"><img class="px" src="../assets/pixel/logo.png" alt="Fjordlys" height="45"><span class="brand-sub">Games</span></a>
  <nav aria-label="Main"><a href="../#studio">Studio</a><a href="../#games">Games</a><a href="../#contact">Contact</a></nav>
</header>
<main class="wrap game">
  <p class="label"><a href="../#games">&larr; All games</a></p>
  <h1>${esc(g.title)}</h1>
  <p class="status"><i></i> ${esc(g.status)}</p>
  ${cover}
  <p class="game-summary">${esc(g.summary)}</p>
${g.description.map((p) => `  <p>${esc(p)}</p>`).join('\n')}
${facts.length ? `  <dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
${g.screenshots.length ? `  <h2>Screenshots</h2>\n  <div class="shots">${g.screenshots.map((s, i) => `<a href="${esc(abs(s))}"><img src="${esc(abs(s))}" alt="${esc(g.title)}, screenshot ${i + 1}" loading="lazy"></a>`).join('')}</div>` : ''}
  <p class="game-actions">${g.steamUrl ? `<a class="btn primary" href="${esc(g.steamUrl)}" target="_blank" rel="noopener">Wishlist on Steam</a>` : ''}${g.trailer ? `<a class="btn" href="${esc(g.trailer)}" target="_blank" rel="noopener">Watch the trailer</a>` : ''}<a class="btn" href="../#newsletter">Get news by email</a></p>
</main>
<footer class="footer">
  <div class="wrap foot">
    <div class="foot-brand"><img class="px" src="../assets/pixel/mark.png" alt="" width="48" height="48"><p>Fjordlys Games<br><span>Independent game studio</span></p></div>
    <nav class="foot-links" aria-label="Footer"><a href="../">Home</a><a href="../press.html">Press kit</a><a href="../privacy.html">Privacy &amp; cookies</a></nav>
    <p class="foot-note">&copy; <span data-year>2026</span> Fjordlys Games.<span data-legal></span></p>
  </div>
</footer>
<script type="module" src="../js/page.js"></script>
</body>
</html>
`;
}

const slugs = new Set();
mkdirSync(root + 'games', { recursive: true });
for (const g of GAMES) {
  if (!/^[a-z0-9-]+$/.test(g.slug) || slugs.has(g.slug)) throw new Error('bad or repeated slug: ' + g.slug);
  slugs.add(g.slug);
  writeFileSync(`${root}games/${g.slug}.html`, page(g));
  console.log('✓ games/' + g.slug + '.html');
}
for (const f of readdirSync(root + 'games')) if (f.endsWith('.html') && !slugs.has(f.slice(0, -5))) { unlinkSync(root + 'games/' + f); console.log('removed games/' + f); }

/* placeholder covers: a smooth one for the classic look and a pixel one */
mkdirSync(root + 'assets/games', { recursive: true });
const smooth = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050914"/><stop offset="1" stop-color="#13305a"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b6cff" stop-opacity="0"/><stop offset=".6" stop-color="#46e0b8" stop-opacity=".55"/><stop offset="1" stop-color="#7dffc9" stop-opacity="0"/></linearGradient></defs><rect width="640" height="360" fill="url(#s)"/><path d="M0 70C120 40 220 130 340 90S540 40 640 80V170C540 130 460 190 340 180S120 130 0 170Z" fill="url(#a)"/><path d="M0 150L70 120L130 170L210 270L250 280H0Z" fill="#0a1730"/><path d="M640 140L560 110L500 180L420 275L390 280H640Z" fill="#0a1730"/><rect y="280" width="640" height="80" fill="#07122a"/><rect y="280" width="640" height="2" fill="#46e0b8" opacity=".5"/><text x="320" y="215" text-anchor="middle" font-family="sans-serif" font-size="96" font-weight="700" fill="#e8f1ff" opacity=".85">?</text></svg>`;
writeFileSync(root + 'assets/games/placeholder.svg', smooth);
const R = [], px = (x, y, w, h, c) => R.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
['#04051a', '#060a24', '#09102f', '#0c173a', '#0f2046', '#132b53'].forEach((c, i) => px(0, i * 12, 128, 12, c));
for (let x = 0; x < 128; x++) {
  const y = Math.round(30 + 7 * Math.sin(x * 0.07) + 3 * Math.sin(x * 0.19)), h = Math.round(10 + 6 * Math.sin(x * 0.11 + 1)), r = Math.sin(x * 0.9) > 0;
  px(x, y - h, 1, Math.ceil(h * 0.4), '#2d2874'); px(x, y - Math.floor(h * 0.6), 1, Math.ceil(h * 0.4), r ? '#1d936e' : '#125a52'); px(x, y - Math.floor(h * 0.2), 1, Math.ceil(h * 0.2), '#42d894'); px(x, y, 1, 1, '#c4ffdc');
  const side = x < 64 ? x : 127 - x, top = Math.round(26 + side * 0.95 + 3 * Math.sin(x * 0.5) + 2 * Math.sin(x * 0.17));
  if (top < 56) { px(x, top, 1, 56 - top, '#0c1833'); px(x, top, 1, 3, top < 40 ? '#b0cdea' : '#44759f'); }
}
px(0, 56, 128, 16, '#07102a'); px(0, 56, 128, 1, '#2b6d86');
[[10, 60, 7], [40, 66, 5], [90, 62, 8], [108, 69, 4], [66, 68, 6]].forEach(([x, y, w]) => px(x, y, w, 1, '#2f7f94'));
['.####.', '##..##', '....##', '...##.', '..##..', '..##..', '......', '..##..'].forEach((row, j) => { for (let i = 0; i < 6; i++) if (row[i] === '#') { px(62 + i, 34 + j, 1, 1, '#04071a'); px(61 + i, 33 + j, 1, 1, '#eef5ff'); } });
[[8, 6], [30, 12], [55, 5], [77, 14], [99, 7], [120, 16]].forEach(([x, y]) => px(x, y, 1, 1, '#c8dcff'));
writeFileSync(root + 'assets/games/placeholder-pixel.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 72" shape-rendering="crispEdges">${R.join('')}</svg>`);

let map = readFileSync(root + 'sitemap.xml', 'utf8').replace(/\s*<url><loc>[^<]*\/games\/[^<]*<\/loc>.*?<\/url>/g, '');
const today = new Date().toISOString().slice(0, 10);
map = map.replace('</urlset>', GAMES.map((g) => `  <url><loc>${SITE}/games/${g.slug}.html</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>');
writeFileSync(root + 'sitemap.xml', map);
console.log('✓ covers and sitemap');
