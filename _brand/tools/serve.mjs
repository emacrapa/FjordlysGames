// Tiny zero-dependency static server for local preview.  node tools/serve.mjs [dir] [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, basename } from 'node:path';
import { writeFile, mkdir } from 'node:fs/promises';
const dir = resolve(process.argv[2] || '.');
const port = Number(process.argv[3] || 5173);
const types = { '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.xml':'application/xml' };
createServer(async (req, res) => {
  // dev-only: tools/record-splash uploads rendered frames here (only into _brand/splash/_frames)
  if (req.method === 'POST' && req.url.startsWith('/__save?')) {
    const name = basename(new URL(req.url, 'http://x').searchParams.get('f') || 'x'); const chunks = [];
    for await (const c of req) chunks.push(c);
    const d = join(dir, '_brand', 'splash', '_frames'); await mkdir(d, { recursive: true }); await writeFile(join(d, name), Buffer.concat(chunks)); res.writeHead(204).end(); return;
  }
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = normalize(join(dir, p));
  if (!f.startsWith(dir)) { res.writeHead(403).end(); return; }
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); const b = await readFile(f); res.writeHead(200, { 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(b); }
  catch {
    // like GitHub Pages: serve /404.html with a 404 status when it exists
    try { const b = await readFile(join(dir, '404.html')); res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(b); }
    catch { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); }
  }
}).listen(port, () => console.log(`serving ${dir} on http://localhost:${port}`));
