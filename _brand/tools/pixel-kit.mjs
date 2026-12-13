// Puts the files made by pixel-kit.html where they belong, zips the press kit and (if the frames are there) encodes the splash video.
//   node _brand/tools/pixel-kit.mjs
import { readdirSync, renameSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const brand = resolve(dirname(fileURLToPath(import.meta.url)), '..'), site = resolve(brand, '..'), frames = join(brand, 'splash', '_frames');
if (!existsSync(frames)) throw new Error('nothing to place: open pixel-kit.html first');
const DEST = { press: join(brand, 'press-kit'), social: join(brand, 'social'), steam: join(brand, 'steam'), assets: join(site, 'assets', 'pixel'), home: join(brand, 'steam', 'creator-home') };
const files = readdirSync(frames), stills = files.filter((f) => f.includes('__')), video = files.filter((f) => /^f\d{4}\.jpg$/.test(f));

if (stills.length) {
  if (stills.some((f) => f.startsWith('press__'))) for (const f of readdirSync(DEST.press)) rmSync(join(DEST.press, f));   // the press kit is rebuilt from scratch
  for (const f of stills) { const [to, name] = f.split('__'); mkdirSync(DEST[to], { recursive: true }); renameSync(join(frames, f), join(DEST[to], name)); }
  if (stills.some((f) => f.startsWith('press__'))) {
  const fwd = (p) => p.replace(/\\/g, '/'), pr = fwd(DEST.press);
  execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${pr}/*.svg','${pr}/*.png' -DestinationPath '${pr}/fjordlys-press-kit.zip' -Force`], { stdio: 'inherit' });
  }
  console.log(`✓ ${stills.length} files placed`);
}
if (video.length) {
  if (video.length < 360) throw new Error(`only ${video.length} of 360 video frames: wait for "done" in the page`);
  const splash = join(brand, 'splash');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '60', '-i', join(frames, 'f%04d.jpg'), '-i', join(splash, 'fjordlys-splash-sting.wav'), '-t', '6',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-af', 'afade=t=out:st=5.0:d=1.0', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', join(splash, 'fjordlys-splash.mp4')], { stdio: 'inherit' });
  console.log('✓ splash/fjordlys-splash.mp4');
}
rmSync(frames, { recursive: true, force: true });
