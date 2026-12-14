/* Builds the public site into ./dist: only what visitors need, nothing from the working folders.
   Used by the host (Cloudflare Pages): build command "node build.mjs", output folder "dist".
   Locally:  node build.mjs  then  node _brand/tools/serve.mjs dist 5174  to look at it. */
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const PUBLIC = [
  'index.html', '404.html', 'press.html', 'privacy.html', 'favicon.svg', 'robots.txt', 'sitemap.xml',
  'assets', 'css', 'fonts', 'js', 'games',
  /* the press page links to these, and only these, from the brand folder */
  '_brand/press-kit', '_brand/social', '_brand/splash/fjordlys-splash.mp4',
];
for (const p of PUBLIC) {
  const from = join(root, p);
  if (!existsSync(from)) { console.error('missing: ' + p); process.exit(1); }
  const to = join(out, p);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
}
console.log('built dist/ (' + PUBLIC.length + ' entries)');
