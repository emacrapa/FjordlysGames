// Render any local HTML/SVG file to PNG using Edge headless. node tools/render.mjs <in> <out.png> <w> <h> [transparent]
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [inp, outp, w, h, transparent] = process.argv.slice(2);
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${w},${h}`,
  '--virtual-time-budget=6000', `--screenshot=${resolve(outp)}`];
if (transparent) args.push('--default-background-color=00000000');
args.push(pathToFileURL(resolve(inp)).href);
execFileSync(edge, args, { stdio: 'ignore' });
console.log('rendered', outp);
