// Fjordlys Games — PNG asset generator (favicons, OG image, social, Steam avatar, press kit).
// Needs Microsoft Edge (headless) — already on Windows.   Run:  node _brand/tools/build-logo.mjs && node _brand/tools/build-assets.mjs
// The backgrounds are drawn by the same renderer as the website hero and the boot splash (site/js/art.js).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, copyFileSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The site and the press kit are now pixel art (see pixel-kit.html). This script draws the CLASSIC files and would overwrite those: it only runs when asked.
if (!process.argv.includes('--classic')) { console.log('Not run: the brand files are pixel art now (use _brand/tools/pixel-kit.html). To rebuild the classic ones anyway: add --classic'); process.exit(0); }

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');   // _brand
const SITE = resolve(root, '..');                                       // website repo root
const tmp = join(root, 'tools', '.tmp'); mkdirSync(tmp, { recursive: true });
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = (...p) => pathToFileURL(join(root, ...p)).href;
const siteUrl = (...p) => pathToFileURL(join(SITE, ...p)).href;
const logo = (f) => url('logo', f);
const dir = (p, base = root) => { const d = join(base, p); mkdirSync(d, { recursive: true }); return d; };

function shot(html, out, w, h, transparent = false) {
  const f = join(tmp, 'page.html'); writeFileSync(f, html);
  const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${w},${h}`, '--virtual-time-budget=4000', `--screenshot=${out}`];
  if (transparent) args.push('--default-background-color=00000000');
  args.push(pathToFileURL(f).href);
  execFileSync(edge, args, { stdio: 'ignore' });
  console.log('✓', out.replace(root, '').replace(/\\/g, '/'));
}

/* a full-bleed picture of the brand scene: aurora, fjord, the name on the water */
const scene = (w, h, { games = true } = {}) => `<!doctype html><meta charset=utf-8><style>*{margin:0}html,body{width:${w}px;height:${h}px;overflow:hidden;background:#000}canvas{display:block}</style>
<canvas id=c></canvas><script src="${siteUrl('js', 'lettering.js')}"></script><script src="${siteUrl('js', 'art.js')}"></script>
<script>const a=FjordlysArt.create(document.getElementById('c'),{layout:'hero'});a.resize(${w},${h});a.render(31,{intro:null,games:${games}});</script>`;

const icon = (s, bg = 'transparent', pad = 0) =>
  `<!doctype html><style>*{margin:0}html,body{width:${s}px;height:${s}px;background:${bg};display:grid;place-items:center;overflow:hidden}img{width:${s - pad * 2}px;height:${s - pad * 2}px}</style><img src="${logo('icon-simple.svg')}">`;
const mark = (s, bg = 'transparent', pad = 0) => icon(s, bg, pad).replace('icon-simple.svg', 'mark.svg');

/* favicons, app icons */
const site = dir('assets', SITE);
shot(icon(32), join(site, 'favicon-32.png'), 32, 32, true);
shot(icon(192), join(site, 'favicon-192.png'), 192, 192, true);
shot(icon(180, '#050914', 14), join(site, 'apple-touch-icon.png'), 180, 180);

/* link preview + social */
shot(scene(1200, 630), join(site, 'og-image.png'), 1200, 630);
const soc = dir('social');
shot(mark(512, '#050914', 40), join(soc, 'avatar-512.png'), 512, 512);
shot(scene(1500, 500), join(soc, 'banner-1500x500.png'), 1500, 500);
shot(scene(2560, 1440), join(soc, 'banner-youtube-2560x1440.png'), 2560, 1440);
shot(scene(1920, 1080), join(soc, 'wallpaper-1920x1080.png'), 1920, 1080);

/* Steam */
const st = dir('steam');
shot(mark(184, '#050914', 10), join(st, 'studio-avatar-184.png'), 184, 184);
shot(mark(512, '#050914', 40), join(st, 'studio-icon-512.png'), 512, 512);

/* press kit */
const pr = dir('press-kit');
for (const f of readdirSync(pr)) rmSync(join(pr, f));
const img = (f, w, h) => `<!doctype html><style>*{margin:0}html,body{width:${w}px;height:${h}px;background:transparent;overflow:hidden}img{width:100%;height:100%;object-fit:contain}</style><img src="${logo(f)}">`;
shot(img('lockup-light.svg', 2000, 1000), join(pr, 'lockup-light-2000.png'), 2000, 1000, true);
shot(img('lockup-dark.svg', 2000, 1000), join(pr, 'lockup-dark-2000.png'), 2000, 1000, true);
shot(img('mark.svg', 1024, 1024), join(pr, 'mark-1024.png'), 1024, 1024, true);
shot(img('icon-simple.svg', 1024, 1024), join(pr, 'icon-simple-1024.png'), 1024, 1024, true);
for (const f of readdirSync(join(root, 'logo'))) copyFileSync(join(root, 'logo', f), join(pr, f));

/* one zip with the whole press kit (Windows PowerShell) */
const zip = join(pr, 'fjordlys-press-kit.zip');
const fwd = (p) => p.replace(/[\\]/g, '/');
try { execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${fwd(pr)}/*.svg','${fwd(pr)}/*.png' -DestinationPath '${fwd(zip)}' -Force`], { stdio: 'ignore' }); console.log('✓ press-kit/fjordlys-press-kit.zip'); } catch { console.log('(skipped the zip: PowerShell not available)'); }

rmSync(tmp, { recursive: true, force: true });
console.log('done');
