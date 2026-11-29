// Fjordlys Games — boot sound for the splash (synthesised, no samples, no licences).   Run:  node tools/make-sting.mjs
// Timeline matches the video (6 s): a low pad under the aurora, glassy notes while the name is written (0.9–3.0 s),
// a ting when the spark appears, a bloom when the rays rise out of the fjord (~2.5 s), a last shimmer with the glint (4.2 s), soft tail.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000, DUR = 7.2, N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const TAU = Math.PI * 2;
const env = (t, a, d) => (t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d));
const smooth = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
let seed = 5; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

/** add a sound: fn(t) → sample, starting at t0, pan -1..1 */
function add(t0, len, pan, fn) {
  const i0 = Math.floor(t0 * SR), i1 = Math.min(N, Math.floor((t0 + len) * SR)), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = i0; i < i1; i++) { const s = fn((i - i0) / SR); L[i] += s * gl; R[i] += s * gr; }
}
const bell = (f, amp, dec) => (t) => amp * env(t, 0.004, dec) * (Math.sin(TAU * f * t) + 0.32 * Math.sin(TAU * f * 2.01 * t) * Math.exp(-t * 5) + 0.14 * Math.sin(TAU * f * 3.97 * t) * Math.exp(-t * 9));

/* 1 — pad: D major colour, slow attack, slow release */
for (const [f, a, p] of [[146.83, 0.07, -0.3], [220, 0.05, 0.3], [293.66, 0.045, -0.5], [369.99, 0.03, 0.5], [440, 0.026, 0], [587.33, 0.014, 0.2]]) {
  for (const dt of [-1.4, 1.4]) add(0, DUR, p, (t) => a * smooth(0.2, 1.8, t) * (1 - smooth(5.0, 6.8, t)) * (0.85 + 0.15 * Math.sin(TAU * 0.23 * t + f)) * Math.sin(TAU * (f + dt) * t));
}
/* 2 — sub: a soft D2 under everything */
add(0, DUR, 0, (t) => 0.2 * smooth(0.3, 1.6, t) * (1 - smooth(4.9, 6.3, t)) * Math.sin(TAU * 73.42 * t));
/* 3 — the pen: rising glassy notes while the name is written */
const pent = [587.33, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 1975.53, 2349.32];
pent.forEach((f, i) => add(0.95 + i * 0.205, 2.4, ((i % 5) - 2) * 0.22, bell(f, 0.085, 0.55)));
/* 4 — the spark over the j */
add(1.42, 1.6, 0.35, bell(2637.02, 0.07, 0.35));
/* 5 — rays rise out of the fjord: bloom chord + upward glissando */
for (const [f, p] of [[587.33, -0.4], [739.99, 0.4], [880, -0.2], [1174.66, 0.2]]) add(2.35, 4, p, (t) => 0.06 * smooth(0, 0.5, t) * Math.exp(-t / 1.9) * (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 2 * t)));
add(2.3, 1.6, 0, (t) => { const f = 300 * Math.pow(4, t / 1.4); return 0.05 * Math.sin(Math.PI * Math.min(1, t / 1.4)) * (Math.sin(TAU * f * t * 0.5 + t * 40) * 0.6 + rnd() * 0.1); });
/* 6 — the glint */
[1760, 2349.32, 2959.96].forEach((f, i) => add(4.22 + i * 0.085, 1.8, -0.5 + i * 0.5, bell(f, 0.05, 0.5)));

/* reverb: four combs + two all-passes per channel, mixed in at ~38 % */
function reverb(x, k) {
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => Math.floor(d * SR * k)), ap = [0.005, 0.0017].map((d) => Math.floor(d * SR * k));
  const y = new Float32Array(N);
  for (const d of combs) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < N; i++) { const o = buf[p]; buf[p] = x[i] + o * 0.8; p = (p + 1) % d; y[i] += o * 0.25; } }
  for (const d of ap) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < N; i++) { const b = buf[p], v = y[i] + b * 0.5; buf[p] = v; p = (p + 1) % d; y[i] = b - v * 0.5; } }
  return y;
}
const wl = reverb(L, 1), wr = reverb(R, 1.07);
let peak = 0;
for (let i = 0; i < N; i++) {
  const fade = 1 - smooth(5.3, 7.0, i / SR);
  L[i] = (L[i] * 0.78 + wl[i] * 1.5) * fade; R[i] = (R[i] * 0.78 + wr[i] * 1.5) * fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const g = 0.82 / peak, buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4); }
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'splash', 'fjordlys-splash-sting.wav');
writeFileSync(out, buf); console.log('✓', out, (buf.length / 1048576).toFixed(1) + ' MB,', DUR + ' s');
