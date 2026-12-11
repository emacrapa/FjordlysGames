/* Fjordlys Games — brand renderer (canvas 2D, no dependencies).
   One source for: the website hero, the animated boot splash (video), and the still images (OG, banners).
   Needs lettering.js (window.FJ) loaded first.   Usage:
     const art = FjordlysArt.create(canvas, { layout: 'splash' | 'hero' });
     art.resize(w, h);  art.render(t, { intro: seconds-since-start | null, mx: 0..1, fade: 0..1 });
   Intro timeline (seconds): sky + aurora fade in 0–2.2, the light pen writes the name 0.9–3.0, the filaments of light flow out of the
   valley of the "y" ~2.5–4.0, reflection 1.8–3.4, GAMES 3.2–4.0, one glint 4.4–5.4. */
(function () {
  'use strict';
  const FJ = window.FJ, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const easeIO = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const RAMP = [[226, 255, 244], [125, 255, 201], [70, 230, 166], [35, 191, 149], [35, 151, 160], [63, 116, 196], [106, 88, 226], [139, 108, 255]];
  const VIOL = [[210, 194, 255], [171, 143, 255], [139, 108, 255], [106, 78, 222], [75, 56, 170]];
  const lut = (R) => { const o = new Uint8Array(256 * 3); for (let i = 0; i < 256; i++) { const f = (i / 255) * (R.length - 1), k = Math.min(R.length - 2, f | 0), u = f - k, a = R[k], b = R[k + 1]; for (let c = 0; c < 3; c++) o[i * 3 + c] = a[c] + (b[c] - a[c]) * u; } return o; };
  const LUT_G = lut(RAMP), LUT_V = lut(VIOL);

  /* the strokes of the name, in writing order, with their lengths and the moment each one is drawn */
  const svgNS = 'http://www.w3.org/2000/svg';
  const STR = FJ.strokes.map((s) => { const el = document.createElementNS(svgNS, 'path'); el.setAttribute('d', s.d); return { ...s, p: new Path2D(s.d), el, len: el.getTotalLength() }; });
  const SPARK = new Path2D(FJ.sparkD), GAMES = new Path2D(FJ.games.d);
  const WRITE0 = 0.9, WRITE1 = 3.0;
  (function schedule() {
    const total = STR.reduce((a, s) => a + s.len, 0), pause = 0.045, avail = (WRITE1 - WRITE0) - pause * (STR.length - 1);
    let t = WRITE0; STR.forEach((s) => { s.t0 = t; s.t1 = t + (s.len / total) * avail; t = s.t1 + pause; });
  })();
  const T_J = STR.find((s) => s.ch === 'j').t1, T_Y = STR.filter((s) => s.ch === 'y').pop().t1;

  /* monotone cubic (PCHIP) through [x, h] points: smooth, never overshoots, still allows sheer walls */
  function pchip(P) {
    const n = P.length, x = P.map((p) => p[0]), y = P.map((p) => p[1]), h = [], s = [], d = new Array(n);
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; s[i] = (y[i + 1] - y[i]) / h[i]; }
    d[0] = s[0]; d[n - 1] = s[n - 2];
    for (let i = 1; i < n - 1; i++) { if (s[i - 1] * s[i] <= 0) d[i] = 0; else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; d[i] = (w1 + w2) / (w1 / s[i - 1] + w2 / s[i]); } }
    return (X) => { let i = 0; while (i < n - 2 && X > x[i + 1]) i++; const t = (X - x[i]) / h[i], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h[i] * d[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h[i] * d[i + 1]; };
  }
  /* near-wall profiles: x 0..1 across the picture, height as a fraction of the picture height above the waterline.
     L = left wall (x < .5), R = right wall, c = height of the open middle, crag = roughness. */
  const FJORDS = [
    { name: 'Geirangerfjord', snow: 0.2, falls: [0.105, 0.12, 0.135, 0.15, 0.165, 0.18, 0.195],   // steep, rounded walls; the Seven Sisters fall down the left one
      L: [[0, 0.5], [0.05, 0.52], [0.09, 0.5], [0.12, 0.43], [0.15, 0.33], [0.18, 0.22], [0.215, 0.12], [0.25, 0.055], [0.29, 0.02], [0.32, 0.005]],
      R: [[0.68, 0.005], [0.72, 0.03], [0.76, 0.09], [0.8, 0.19], [0.84, 0.3], [0.88, 0.38], [0.92, 0.43], [0.96, 0.46], [1, 0.46]] },
    { name: 'Lysefjord', snow: 0,                                                                  // the flat table of Preikestolen on the left, the sheer wall of Kjerag on the right
      L: [[0, 0.46], [0.06, 0.47], [0.1, 0.48], [0.125, 0.485], [0.14, 0.46], [0.15, 0.34], [0.162, 0.22], [0.18, 0.14], [0.21, 0.08], [0.25, 0.035], [0.3, 0.005]],
      R: [[0.7, 0.005], [0.74, 0.03], [0.78, 0.07], [0.81, 0.13], [0.825, 0.26], [0.835, 0.4], [0.85, 0.45], [0.9, 0.47], [0.95, 0.46], [1, 0.48]] },
    { name: 'Nærøyfjord', snow: 0.8, falls: [0.17, 0.2, 0.225],                                  // very tall, very narrow, snow on the tops
      L: [[0, 0.6], [0.05, 0.62], [0.09, 0.6], [0.12, 0.54], [0.145, 0.45], [0.165, 0.36], [0.19, 0.25], [0.215, 0.15], [0.24, 0.08], [0.275, 0.025], [0.31, 0.005]],
      R: [[0.69, 0.005], [0.725, 0.03], [0.76, 0.08], [0.79, 0.17], [0.815, 0.28], [0.84, 0.39], [0.87, 0.48], [0.91, 0.55], [0.95, 0.6], [1, 0.58]] },
    { name: 'Sognefjord', snow: 0.35, dome: { x: 0.34, w: 0.14, h: 0.13 },                           // wide, long, with the Jostedalsbreen ice far away
      L: [[0, 0.34], [0.06, 0.36], [0.12, 0.33], [0.18, 0.26], [0.24, 0.17], [0.3, 0.09], [0.36, 0.035], [0.41, 0.005]],
      R: [[0.59, 0.005], [0.65, 0.04], [0.71, 0.1], [0.77, 0.16], [0.83, 0.22], [0.89, 0.29], [0.95, 0.33], [1, 0.32]] },
    { name: 'Hardangerfjord', snow: 0.3, dome: { x: 0.68, w: 0.16, h: 0.2 },            // soft hills and the Folgefonna glacier behind
      L: [[0, 0.28], [0.06, 0.29], [0.12, 0.26], [0.18, 0.2], [0.24, 0.13], [0.3, 0.07], [0.36, 0.025], [0.42, 0.005]],
      R: [[0.58, 0.005], [0.64, 0.02], [0.7, 0.06], [0.78, 0.13], [0.86, 0.2], [0.93, 0.24], [1, 0.22]] },
    { name: 'Romsdalsfjord', snow: 0.5,                                                        // steep walls; the pyramid of Romsdalshorn on the left skyline
      L: [[0, 0.42], [0.05, 0.45], [0.09, 0.48], [0.11, 0.505], [0.125, 0.545], [0.14, 0.515], [0.165, 0.44], [0.2, 0.33], [0.235, 0.22], [0.27, 0.12], [0.31, 0.05], [0.34, 0.005]],
      R: [[0.66, 0.005], [0.7, 0.04], [0.74, 0.1], [0.78, 0.18], [0.82, 0.27], [0.86, 0.36], [0.9, 0.43], [0.95, 0.47], [1, 0.49]] },
    { name: 'Lyngenfjord', snow: 0.8,                                                            // the Lyngen Alps: glaciated massifs with a few pointed summits
      L: [[0, 0.5], [0.04, 0.55], [0.075, 0.6], [0.1, 0.56], [0.13, 0.5], [0.17, 0.41], [0.21, 0.3], [0.25, 0.19], [0.29, 0.09], [0.33, 0.03], [0.36, 0.005]],
      R: [[0.64, 0.005], [0.69, 0.04], [0.74, 0.13], [0.78, 0.25], [0.82, 0.37], [0.86, 0.46], [0.9, 0.53], [0.93, 0.56], [0.96, 0.54], [1, 0.5]] },
    { name: 'Trollfjord', snow: 0.3,                                                              // a narrow gorge between two steep, domed walls (Lofoten and Vesterålen)
      L: [[0, 0.44], [0.05, 0.46], [0.09, 0.47], [0.12, 0.43], [0.14, 0.36], [0.165, 0.27], [0.2, 0.16], [0.24, 0.08], [0.28, 0.03], [0.32, 0.005]],
      R: [[0.68, 0.005], [0.7, 0.04], [0.73, 0.12], [0.76, 0.24], [0.79, 0.34], [0.83, 0.4], [0.88, 0.43], [0.93, 0.45], [1, 0.44]] },
    { name: 'Tysfjord', snow: 0.35,                                                                // Stetind, the blunt granite tower, standing on a long mountain wall
      L: [[0, 0.32], [0.06, 0.34], [0.12, 0.32], [0.18, 0.25], [0.23, 0.15], [0.27, 0.07], [0.31, 0.02], [0.34, 0.005]],
      R: [[0.67, 0.005], [0.71, 0.035], [0.745, 0.09], [0.77, 0.17], [0.79, 0.26], [0.805, 0.33], [0.82, 0.375], [0.845, 0.385], [0.865, 0.37], [0.88, 0.32], [0.9, 0.25], [0.93, 0.21], [1, 0.2]] },
    { name: 'Hjørundfjord', snow: 0.5,                                                             // the Sunnmøre Alps: sharp, jagged summits, Slogen on the left
      L: [[0, 0.44], [0.03, 0.5], [0.06, 0.52], [0.085, 0.49], [0.11, 0.57], [0.135, 0.5], [0.16, 0.42], [0.2, 0.31], [0.24, 0.2], [0.28, 0.1], [0.32, 0.04], [0.36, 0.005]],
      R: [[0.64, 0.005], [0.69, 0.05], [0.74, 0.14], [0.78, 0.26], [0.82, 0.38], [0.86, 0.46], [0.9, 0.5], [0.93, 0.47], [0.96, 0.52], [1, 0.5]] },
    { name: 'Reinefjord', snow: 0.15,                                                              // Lofoten: small, steep, pointed mountains straight out of the sea
      L: [[0, 0.3], [0.05, 0.34], [0.1, 0.4], [0.14, 0.5], [0.165, 0.42], [0.2, 0.38], [0.24, 0.26], [0.28, 0.14], [0.32, 0.06], [0.36, 0.005]],
      R: [[0.62, 0.005], [0.66, 0.03], [0.7, 0.1], [0.74, 0.2], [0.77, 0.34], [0.79, 0.44], [0.815, 0.5], [0.84, 0.4], [0.88, 0.3], [0.93, 0.26], [1, 0.24]] },
    { name: 'Nordfjord', snow: 0.1,                                                                // Hornelen: a vast wedge of rock with a high flat top, on the right
      L: [[0, 0.36], [0.06, 0.4], [0.12, 0.38], [0.18, 0.3], [0.24, 0.19], [0.3, 0.09], [0.35, 0.03], [0.38, 0.005]],
      R: [[0.66, 0.005], [0.7, 0.04], [0.74, 0.12], [0.78, 0.26], [0.81, 0.4], [0.835, 0.5], [0.87, 0.52], [0.92, 0.5], [1, 0.48]] },
    { name: 'Aurlandsfjord', snow: 0.35,                                                           // narrow, deep, with high rounded plateaus above the walls
      L: [[0, 0.5], [0.06, 0.52], [0.11, 0.5], [0.15, 0.42], [0.18, 0.3], [0.21, 0.2], [0.25, 0.11], [0.29, 0.045], [0.33, 0.005]],
      R: [[0.67, 0.005], [0.71, 0.045], [0.75, 0.12], [0.79, 0.22], [0.82, 0.33], [0.85, 0.42], [0.89, 0.47], [0.94, 0.5], [1, 0.48]] },
    { name: 'Ofotfjord', snow: 0.75,                                                                // Narvik: big arctic peaks with ice, a pyramid on the left
      L: [[0, 0.46], [0.04, 0.5], [0.075, 0.56], [0.1, 0.52], [0.13, 0.45], [0.17, 0.36], [0.21, 0.25], [0.26, 0.14], [0.3, 0.07], [0.34, 0.02], [0.37, 0.005]],
      R: [[0.63, 0.005], [0.68, 0.05], [0.73, 0.14], [0.77, 0.26], [0.81, 0.37], [0.84, 0.42], [0.87, 0.4], [0.9, 0.46], [0.94, 0.5], [1, 0.47]] },
    { name: 'Altafjord', snow: 0.1,                                                                 // the far north: low, wide, rounded plateau mountains
      L: [[0, 0.2], [0.08, 0.22], [0.16, 0.2], [0.24, 0.14], [0.3, 0.08], [0.36, 0.03], [0.4, 0.005]],
      R: [[0.6, 0.005], [0.66, 0.03], [0.72, 0.08], [0.8, 0.15], [0.9, 0.2], [1, 0.21]] },
  ];

  /* 1-D value noise, ridged octaves → natural mountain silhouettes */
  const noise1 = (seed) => { const r = rng(seed), t = new Float32Array(512); for (let i = 0; i < 512; i++) t[i] = r(); return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = t[i & 511], b = t[(i + 1) & 511]; return a + (b - a) * u; }; };

  /* Performance notes (this runs at 30 fps on phones too):
     - no ctx.filter / shadowBlur anywhere: softness comes from drawing small canvases scaled up (bilinear) — the GPU does it for free;
     - the aurora sky is a fragment shader (full resolution, GPU); without WebGL a coarse CPU grid is used. The drape's soft body is painted small and lifted in two steps, the glow is a halving chain;
     - the mirror image of the sky is refreshed every third frame, the ripples move every frame;
     - the logo letters, the spark and GAMES are drawn a second time on a small crisp overlay canvas (native resolution), so the rest can render at lower resolution;
     - the page lowers the render resolution by itself when frames get slow (see app.js). */
  /* steepest wall slope per fjord, as rise over run on screen (1.2 is about 50 degrees) */
  const CAP = { Geirangerfjord: 1.38, Lysefjord: 2.2, 'Nærøyfjord': 1.6, Sognefjord: 0.84, Hardangerfjord: 0.84, Romsdalsfjord: 1.48, Lyngenfjord: 1.28, Trollfjord: 1.6, Tysfjord: 1.25, 'Hjørundfjord': 1.5, Reinefjord: 1.7, Nordfjord: 1.9, Aurlandsfjord: 1.45, Ofotfjord: 1.3, Altafjord: 0.75 };
  /* the skyline of a fjord, shared by every look: for each of the four layers (far end, two headlands, near wall) the y of the ridge at every column.
     W, H = picture size, yH = waterline, M = extra margin on both sides (for parallax). */
  const AR_EXP = 0.65;
  function fjordRidges(fjordIx, seed, W, H, yH, M) {
    const F = FJORDS[fjordIx], S = H / 1080, K = [1, 0.5, 0.75, 1], HS = [1, 0.5, 0.75, 1];
    /* the profiles are drawn for a 16:9 picture. On a narrower one (a phone held upright) the width shrinks but the height does not, so every wall would get
       much steeper and hit the slope cap (long straight faces). Heights follow the width instead, so the slopes stay close to what they are in 16:9. */
    const hk = Math.min(1, Math.pow((W / H) / (16 / 9), AR_EXP));
    const prof = pchip([...F.L, [0.5, 0], ...F.R].map((p) => [p[0], p[1]]));
    const N = 512, base = new Float32Array(N + 1); for (let i = 0; i <= N; i++) base[i] = prof(i / N);
    const blur = (r) => { const o = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { let s = 0; for (let j = i - r; j <= i + r; j++) s += base[Math.min(N, Math.max(0, j))]; o[i] = s / (2 * r + 1); } return o; };
    const soft = [null, blur(34), blur(18), base];
    const summits = (li) => { const r = rng(seed * 131 + li * 7919 + fjordIx * 31 + 5), o = []; for (let s = 0; s < 2; s++) { const cnt = 1 + (r() < 0.55 ? 1 : 0); for (let q = 0; q < cnt; q++) o.push({ c: s ? 0.6 + r() * 0.36 : 0.04 + r() * 0.36, w: 0.022 + r() * 0.04, a: 0.06 + r() * 0.1 }); } return o; };
    const sm = [null, summits(1), summits(2), null];
    /* the far headland reaches further into the water than the walls in front of it, on BOTH sides (a one-way shift would hide one of them) */
    const shift = (li, u) => (li === 1 ? (u < 0.5 ? -0.042 : 0.036) : 0);
    return [0, 1, 2, 3].map((li) => {
      const n = noise1(seed * 31 + li * 977), width = W + M * 2, ridge = new Float32Array(width); let minY = yH;
      for (let x = 0; x < width; x++) {
        const u = (x - M) / W; let h;
        if (li === 0) {                                  // the far end of the fjord: low pale mountains, plus a glacier dome if there is one
          h = 0.012 + 0.03 * (0.5 * n(u * 7 + 3) + 0.5 * n(u * 19 + 1)) + (F.dome ? F.dome.h * Math.exp(-Math.pow((u - F.dome.x) / F.dome.w, 2)) * (0.85 + 0.15 * n(u * 30)) : 0);
        } else {
          const src = Math.min(1, Math.max(0, 0.5 + (u - 0.5 + shift(li, u)) / K[li]));
          if (li === 3) h = prof(src);
          else {
            const fi = src * N, i0 = Math.min(N - 1, fi | 0), e = soft[li][i0] + (soft[li][i0 + 1] - soft[li][i0]) * (fi - i0);
            h = e * (1 + 0.32 * (n(u * 4.4 + li * 7.7) - 0.5));
            for (const b of sm[li]) h += b.a * Math.exp(-Math.pow(Math.abs(u - b.c) / b.w, 1.4)) * smooth(0.05, 0.16, e);
          }
          h *= HS[li]; if (h > 0.012) h += (n(u * 41 + li * 3.1) - 0.5) * 0.005 * HS[li] + (n(u * 9 + li * 2.3) - 0.5) * 0.012 * HS[li];
          h = Math.max(0.002, h * hk);
        }
        ridge[x] = yH - H * h; if (ridge[x] < minY) minY = ridge[x];
      }
      if (li > 0) {                                      // no wall is steeper than rock can stand: cap the slope (in screen pixels), then round the shoulders a little
        const hh = new Float32Array(width), cap = CAP[F.name] || 1.2;
        for (let q = 0; q < width; q++) hh[q] = yH - ridge[q];
        for (let q = 1; q < width; q++) hh[q] = Math.min(hh[q], hh[q - 1] + cap);
        for (let q = width - 2; q >= 0; q--) hh[q] = Math.min(hh[q], hh[q + 1] + cap);
        const rad = Math.max(2, Math.round(5 * S + 2)), tmp = new Float32Array(width);
        for (let pass = 0; pass < 2; pass++) { let acc = 0; for (let q = -rad; q <= rad; q++) acc += hh[Math.min(width - 1, Math.max(0, q))]; for (let q = 0; q < width; q++) { tmp[q] = acc / (2 * rad + 1); acc += hh[Math.min(width - 1, q + rad + 1)] - hh[Math.max(0, q - rad)]; } hh.set(tmp); }
        minY = yH; for (let q = 0; q < width; q++) { const rg = Math.min(1, hh[q] / (40 * S + 10)); ridge[q] = yH - Math.max(2, hh[q] + rg * ((n(q * 0.045 + li * 3) - 0.5) * 10 * S + (n(q * 0.19 + li) - 0.5) * 3.6 * S)); if (ridge[q] < minY) minY = ridge[q]; }
      }
      return { n, ridge, minY };
    });
  }

  function create(canvas, { layout = 'hero', seed = 11, fjord = 0, fg = null, pixel = false } = {}) {
    let dead = false;
    const fjordIx = ((fjord % FJORDS.length) + FJORDS.length) % FJORDS.length;
    const ctx = canvas.getContext('2d', { alpha: false });
    const fgx = fg ? fg.getContext('2d') : null;
    let W = 0, H = 0, yH = 0, S = 1, wordX = 0, wordBase = 0, wordScale = 1, frameN = 0, reflDirty = true;
    let aur, aurCtx, aurImg, AW = 0, AH = 0, stars = [], mount = [], mcomp, mcCtx, mcKey = "", skyGrad, refl, reflCtx, wordC, wordCtx, glowA, glowACtx, glowB, glowBCtx, glowC, glowCtx, curC, curCtx, hlfC, hlfCtx, vig = null;
    let gl = null, glc = null, glU = null, dgl = null, dgc = null, dU = null;
    const FILT = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(1px)'; return c.filter === 'blur(1px)'; } catch (e) { return false; } })();
    let cYc, cInvL, cRay, cBoost, wb = { x: 0, y: 0, w: 1, h: 1 }, games = { gs: 1, x: 0, y: 0 }, fr = null, fgScale = 1, offline = true;
    const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = Math.max(1, cw); c.height = Math.max(1, ch); return [c, c.getContext('2d')]; };

    /* mountains: a cross-section of a real Norwegian fjord, seen from the water. Walls stand at the sides, the middle is open water that goes on
       into the distance: each layer further back is the same fjord, narrower and lower (perspective), and a pale far ridge closes the view.
       Profiles are stylised from the character of each fjord (landmarks, snow, falls), not surveyed. */
    function mountains() {
      const out = [], M = 100, F = FJORDS[fjordIx];
      const layers = [
        { role: 'dist' },
        { role: 'wall', k: 0.5, hs: 0.5, top: '#1b3b5e', bot: '#0d2038', glow: 0.5, mist: 0.5, snowK: 0.9 },
        { role: 'wall', k: 0.75, hs: 0.75, top: '#102743', bot: '#08121f', glow: 0.3, mist: 0.32, snowK: 1 },
        { role: 'wall', k: 1, hs: 1, top: '#060d19', bot: '#03060d', glow: 0.14, mist: 0.1, snowK: 1 },
      ];
      if (pixel) { layers[1].top = '#315f90'; layers[1].bot = '#173d66'; layers[2].top = '#1c4272'; layers[2].bot = '#0e2c4e'; layers[3].top = '#0b2040'; layers[3].bot = '#061426'; }
      const R = fjordRidges(fjordIx, seed, W, H, yH, M);
      layers.forEach((d, li) => {
        const { n, ridge } = R[li]; let minY = R[li].minY;
        const c = document.createElement('canvas'); c.width = W + M * 2; c.height = Math.ceil(yH) + 2;
        const g = c.getContext('2d');
        g.beginPath(); g.moveTo(0, yH + 2); for (let x = 0; x < c.width; x += 2) g.lineTo(x, ridge[x]); g.lineTo(c.width, yH + 2); g.closePath();
        const gr = g.createLinearGradient(0, minY, 0, yH);
        if (d.role === 'dist') { if (pixel) { gr.addColorStop(0, '#4a80b0'); gr.addColorStop(1, '#24507c'); } else { gr.addColorStop(0, '#355f84'); gr.addColorStop(1, '#16344f'); } } else { gr.addColorStop(0, d.top); gr.addColorStop(1, d.bot); }
        g.fillStyle = gr; g.fill();
        g.save(); g.clip();
        if (d.role === 'wall') {
          // gullies and rock faces
          g.lineWidth = Math.max(1, 2 * S);
          for (let x = 4; !pixel && x < c.width; x += 5) {
            const hg = yH - ridge[x]; if (hg < H * 0.05 || n(x * 0.37 + li * 5) < 0.58) continue;
            const len = hg * (0.22 + 0.5 * n(x * 0.11 + li)), y0 = ridge[x] + hg * 0.08;
            g.strokeStyle = `rgba(0,0,0,${0.1 + 0.12 * n(x * 0.7)})`; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (n(x * 0.3) - 0.5) * 6 * S, y0 + len); g.stroke();
          }
          // snow lying on the high ground, with a ragged lower edge
          const sn = (F.snow || 0) * d.snowK;
          if (sn > 0.02) {
            g.beginPath(); g.moveTo(0, ridge[0]);
            for (let x = 0; x < c.width; x += 2) g.lineTo(x, ridge[x]);
            for (let x = c.width - 1; x >= 0; x -= 2) { const hg = yH - ridge[x], dep = Math.max(0, hg - H * 0.14 * d.hs) * sn * (0.1 + 0.2 * n(x * 0.02 + li * 4)); g.lineTo(x, ridge[x] + dep); }
            g.closePath(); g.fillStyle = `rgba(214,232,246,${0.14 + 0.24 * sn})`; g.fill();
          }
        }
        const lit = g.createLinearGradient(0, minY, 0, minY + (yH - minY) * 0.55); lit.addColorStop(0, `rgba(150,235,225,${(d.glow || 0.5) * 0.2})`); lit.addColorStop(1, 'rgba(150,235,225,0)'); g.fillStyle = lit; g.fillRect(0, 0, c.width, yH);
        const ms = g.createLinearGradient(0, yH - H * 0.16, 0, yH); ms.addColorStop(0, 'rgba(24,58,92,0)'); ms.addColorStop(1, `rgba(28,70,104,${d.mist || 0.5})`); g.fillStyle = ms; g.fillRect(0, yH - H * 0.16, c.width, H * 0.16);
        g.restore();
        // waterfalls on the near wall
        if (li === 3 && F.falls) for (const fx of F.falls) {
          const x = M + fx * W, y0 = ridge[Math.round(x)] + (yH - ridge[Math.round(x)]) * 0.1, fg = g.createLinearGradient(0, y0, 0, yH);
          fg.addColorStop(0, 'rgba(235,248,255,0.55)'); fg.addColorStop(1, 'rgba(235,248,255,0.06)'); g.strokeStyle = fg; g.lineWidth = Math.max(1, 1.5 * S);
          g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (n(fx * 90) - 0.5) * 4 * S, yH); g.stroke();
        }
        // the Hardanger Bridge, in the middle distance
        if (li === 2 && F.bridge) {
          const dY = yH - 0.05 * H, tY = yH - 0.125 * H, x0 = M + 0.27 * W, x1 = M + 0.33 * W, x2 = M + 0.67 * W, x3 = M + 0.73 * W, k = Math.max(1, S * 1.4);
          g.fillStyle = '#23466a'; g.strokeStyle = '#23466a'; g.lineCap = 'butt';
          g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(x0, dY); g.lineTo(x3, dY); g.stroke();
          g.fillRect(x1 - 1.6 * k, tY, 3.2 * k, dY - tY + 4 * k); g.fillRect(x2 - 1.6 * k, tY, 3.2 * k, dY - tY + 4 * k);
          g.lineWidth = 1.1 * k; g.beginPath(); g.moveTo(x0, dY - 0.02 * H); g.lineTo(x1, tY); g.quadraticCurveTo((x1 + x2) / 2, dY - 0.006 * H, x2, tY); g.lineTo(x3, dY - 0.02 * H); g.stroke();
          g.lineWidth = 0.6 * k; for (let hx = x1 + 10 * k; hx < x2; hx += 11 * k) { const tt = (hx - x1) / (x2 - x1), cy = (1 - tt) * (1 - tt) * tY + 2 * tt * (1 - tt) * (dY - 0.006 * H) + tt * tt * tY; g.beginPath(); g.moveTo(hx, cy); g.lineTo(hx, dY); g.stroke(); }
        }
        g.beginPath(); for (let x = 0; x < c.width; x += 2) (x ? g.lineTo(x, ridge[x]) : g.moveTo(x, ridge[x])); g.lineWidth = Math.max(1, S * 1.3); g.strokeStyle = `rgba(150,235,230,${(pixel ? 2 : 1) * (d.role === 'dist' ? 0.08 : 0.12 + (d.glow || 0.3) * 0.22)})`; g.stroke();
        out.push(c);
      });
      return out;
    }


    /* o = { css: {w, h}, dpr }: with a crisp overlay canvas, w/h can be smaller than the CSS size (render scale). Without it (video, stills) the canvas is the picture. */
    function resize(w, h, o = {}) {
      W = canvas.width = Math.max(2, Math.round(w)); H = canvas.height = Math.max(2, Math.round(h)); S = H / 1080; offline = !fg;
      yH = H * (layout === 'splash' ? 0.79 : 0.78);
      if (!glc) initGL();
      if (!dgc) initDrape();
      if (gl) { glc.width = W; glc.height = Math.ceil(yH); } else buildGrid();
      [mcomp, mcCtx] = mk(W, Math.ceil(yH)); mcKey = ""; [refl, reflCtx] = mk(W, Math.ceil(H - yH));
      skyGrad = ctx.createLinearGradient(0, 0, 0, yH); skyGrad.addColorStop(0, "#020409"); skyGrad.addColorStop(0.55, "#060d1c"); skyGrad.addColorStop(1, "#0e2340");
      const r = rng(seed); stars = Array.from({ length: Math.round((W * yH) / 5200) }, () => ({ x: r() * W, y: r() * yH * 0.85, r: (0.4 + r() * 1.1) * Math.max(0.8, S), p: r() * TAU, s: 0.4 + r() * 1.6 }));
      mount = mountains();
      const ww = layout === 'splash' ? W * 0.5 : Math.min(W * (W < 700 ? 0.84 : 0.56), 900 * (W / (o.css ? o.css.w : W)), H * 1.2);
      wordScale = ww / FJ.width; wordX = (W - ww) / 2; wordBase = yH - 6 * S;
      const sc = wordScale;
      wb.x = Math.max(0, Math.floor(wordX - 0.12 * ww)); wb.y = Math.max(0, Math.floor(wordBase - 165 * sc));
      wb.w = Math.min(W - wb.x, Math.ceil(ww * 1.24)); wb.h = Math.min(H - wb.y, Math.ceil(220 * sc));
      [wordC, wordCtx] = mk(wb.w, wb.h); [glowA, glowACtx] = mk(Math.ceil(wb.w / 2), Math.ceil(wb.h / 2)); [glowB, glowBCtx] = mk(Math.ceil(wb.w / 4), Math.ceil(wb.h / 4)); [glowC, glowCtx] = mk(Math.ceil(wb.w / 8), Math.ceil(wb.h / 8));
      [curC, curCtx] = mk(Math.ceil(wb.w / 3), Math.ceil(wb.h / 3)); [hlfC, hlfCtx] = mk(Math.ceil(wb.w / 1.5), Math.ceil(wb.h / 1.5));
      const gsc = (ww * 0.3) / FJ.games.width; games = { gs: gsc, x: wordX + (ww - FJ.games.width * gsc) / 2, y: layout === 'splash' ? yH + H * 0.125 : yH + H * 0.115 };
      if (offline) { const [vc, vx] = mk(W, H); const vg = vx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); vx.fillStyle = vg; vx.fillRect(0, 0, W, H); vig = vc; } else vig = null;
      if (fgx) {                                                    // crisp overlay: the word and GAMES at native resolution
        const css = o.css || { w: W, h: H }, kx = css.w / W, ky = css.h / H, dp = Math.min(o.dpr || 1, 2);
        fr = { x: wb.x, y: wb.y, w: wb.w, h: Math.min(H - wb.y, Math.ceil(games.y + (FJ.games.h + 8) * gsc - wb.y)) };
        fg.style.left = (fr.x * kx).toFixed(2) + 'px'; fg.style.top = (fr.y * ky).toFixed(2) + 'px'; fg.style.width = (fr.w * kx).toFixed(2) + 'px'; fg.style.height = (fr.h * ky).toFixed(2) + 'px';
        fg.width = Math.max(1, Math.round(fr.w * kx * dp)); fg.height = Math.max(1, Math.round(fr.h * ky * dp)); fgScale = fg.width / fr.w;
      }
      reflDirty = true;
    }

    /* aurora sky, on the GPU: one fragment shader at the full render resolution (same curtains as the CPU version below, which is the fallback when WebGL is missing) */
    const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uR; uniform float uT, uAmp, uMx, uMy; uniform sampler2D uLut;
vec4 cur(float x, float y, float y0, float a, float w1, float w2, float L, float v, float ph, float row, float pb) {
  float yc = y0 + a * sin(x * w1 + uT * 0.21 + ph) * 0.5 + a * 0.35 * sin(x * w2 - uT * 0.33 + ph * 2.0);
  float invL = 1.0 / (L * (0.8 + 0.3 * sin(x * 7.0 + uT * 0.25 + ph)));
  float ray = (0.25 + 0.75 * (0.3 + 0.7 * (0.5 + 0.5 * sin(x * 95.0 + 2.4 * sin(x * 6.5 + uT * 0.35 + ph) + uT * 0.45)))) * (0.88 + 0.12 * sin(x * 310.0 + 3.0 * sin(x * 21.0 + uT * 0.2 + ph)));
  float vv = 0.0, s = 0.0;
  if (y <= yc) { s = (yc - y) * invL; if (s < 1.0) { float q = 1.0 - s; vv = 1.45 * q * sqrt(q) * ray * (1.0 - exp(-s * 8.0)); } }
  if (vv > 0.004) { vv *= v * uAmp * pb; vec3 c = texture2D(uLut, vec2((min(1.0, s * 1.05) * 255.0 + 0.5) / 256.0, (row + 0.5) / 2.0)).rgb; return vec4(c * vv, vv); }
  return vec4(0.0);
}
void main() {
  float x = gl_FragCoord.x / uR.x, y = 1.0 - gl_FragCoord.y / uR.y;
  float dx = (x - uMx) / 0.2, dy = (y - uMy) / 0.3;
  float pb = 1.0 + 0.5 * exp(-dx * dx) * exp(-dy * dy);
  vec4 s = cur(x, y, 0.40, 0.22, 5.3, 11.7, 0.52, 1.0, 0.0, 0.0, pb) + cur(x, y, 0.27, 0.20, 4.1, 9.3, 0.40, 0.9, 2.3, 1.0, pb) + cur(x, y, 0.52, 0.18, 6.2, 13.1, 0.36, 0.7, 4.1, 0.0, pb);
  float m = s.a > 0.0 ? 1.0 / max(s.a, 1.0) : 0.0, al = min(s.a * 0.7, 1.0);
  gl_FragColor = vec4(s.rgb * m * al, al);
}`;
    function initGL() {
      try {
        glc = document.createElement('canvas');
        const g = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
        if (!g) return;
        const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error('shader'); return s; };
        const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
        if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error('link');
        g.useProgram(pr);
        const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        const loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
        const tex = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
        const data = new Uint8Array(256 * 2 * 3); data.set(LUT_G, 0); data.set(LUT_V, 256 * 3);
        g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 256, 2, 0, g.RGB, g.UNSIGNED_BYTE, data);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        glU = { R: g.getUniformLocation(pr, 'uR'), T: g.getUniformLocation(pr, 'uT'), A: g.getUniformLocation(pr, 'uAmp'), X: g.getUniformLocation(pr, 'uMx'), Y: g.getUniformLocation(pr, 'uMy') };
        g.uniform1i(g.getUniformLocation(pr, 'uLut'), 0);
        glc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; if (!dead) buildGrid(); });
        gl = g;
      } catch (e) { gl = null; }
    }
    function glAurora(t, amp, mx, my) {
      gl.viewport(0, 0, glc.width, glc.height);
      gl.uniform2f(glU.R, glc.width, glc.height); gl.uniform1f(glU.T, t); gl.uniform1f(glU.A, amp); gl.uniform1f(glU.X, mx == null ? -10 : mx); gl.uniform1f(glU.Y, my == null ? -10 : my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* CPU fallback: the same curtains on a coarse grid, drawn scaled up (finer for stills and the video) */
    function buildGrid() {
      AW = Math.ceil(W / (offline ? 2 : 3)); AH = Math.max(24, Math.ceil(yH / (offline ? 2 : 5))); [aur, aurCtx] = mk(AW, AH); aurImg = aurCtx.createImageData(AW, AH);
      cYc = [0, 1, 2].map(() => new Float32Array(AW)); cInvL = [0, 1, 2].map(() => new Float32Array(AW)); cRay = [0, 1, 2].map(() => new Float32Array(AW)); cBoost = new Float32Array(AW);
    }
    /* aurora sky, CPU version: three curtains on a grid (per-column terms computed once) */
    const CURT = [
      { y0: 0.40, a: 0.22, w1: 5.3, w2: 11.7, L: 0.52, v: 1, G: LUT_G, ph: 0 },
      { y0: 0.27, a: 0.2, w1: 4.1, w2: 9.3, L: 0.40, v: 0.9, G: LUT_V, ph: 2.3 },
      { y0: 0.52, a: 0.18, w1: 6.2, w2: 13.1, L: 0.36, v: 0.7, G: LUT_G, ph: 4.1 },
    ];
    function paintAurora(t, amp, mx, my) {
      const d = aurImg.data;
      for (let i = 0; i < AW; i++) {
        const x = i / AW;
        cBoost[i] = mx == null ? 0 : Math.exp(-Math.pow((x - mx) / 0.2, 2));
        for (let k = 0; k < 3; k++) {
          const c = CURT[k];
          cYc[k][i] = c.y0 + c.a * Math.sin(x * c.w1 + t * 0.21 + c.ph) * 0.5 + c.a * 0.35 * Math.sin(x * c.w2 - t * 0.33 + c.ph * 2);
          cInvL[k][i] = 1 / (c.L * (0.8 + 0.3 * Math.sin(x * 7 + t * 0.25 + c.ph)));
          cRay[k][i] = 0.25 + 0.75 * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(x * 95 + 2.4 * Math.sin(x * 6.5 + t * 0.35 + c.ph) + t * 0.45)));
        }
      }
      for (let j = 0; j < AH; j++) {
        const y = j / AH, rowE = my == null ? 0 : Math.exp(-Math.pow((y - my) / 0.3, 2));
        for (let i = 0; i < AW; i++) {
          let r = 0, g = 0, b = 0, a = 0; const pb = 1 + 0.5 * cBoost[i] * rowE;
          for (let k = 0; k < 3; k++) {
            const yc = cYc[k][i]; let v = 0, s = 0;
            if (y <= yc) { s = (yc - y) * cInvL[k][i]; if (s < 1) { const q = 1 - s; v = 1.45 * q * Math.sqrt(q) * cRay[k][i] * (1 - Math.exp(-s * 8)); } }
            if (v > 0.004) { v *= CURT[k].v * amp * pb; const L = CURT[k].G, li = ((s * 1.05 > 1 ? 1 : s * 1.05) * 255 | 0) * 3; r += L[li] * v; g += L[li + 1] * v; b += L[li + 2] * v; a += v; }
          }
          const o = (j * AW + i) * 4, m = a > 0 ? 1 / (a > 1 ? a : 1) : 0, al = a * 0.7;
          d[o] = r * m; d[o + 1] = g * m; d[o + 2] = b * m; d[o + 3] = (al > 1 ? 1 : al) * 255;
        }
      }
      aurCtx.putImageData(aurImg, 0, 0);
    }

    /* boats that cross the fjord now and then, below the name (deterministic from t, so no state). Dark silhouettes, mirrored in the water. */
    function boats(g, t) {
      const SLOT = 24;
      for (let k = Math.floor(t / SLOT) - 3; k <= Math.floor(t / SLOT); k++) {
        const r = rng(k * 977 + 13), spawn = k * SLOT + r() * 16, type = (r() * 3) | 0, dir = r() < 0.5 ? 1 : -1, dur = 52 + r() * 34, y0 = r(), ok = r() < 0.8;
        const u = (t - spawn) / dur; if (!ok || u < 0 || u > 1) continue;
        const x = (dir > 0 ? lerp(-0.08, 1.08, u) : lerp(1.08, -0.08, u)) * W, y = yH + H * (0.15 + 0.035 * y0), sz = S * (84 + 40 * y0);
        const bob = Math.sin(t * 0.9 + k) * 0.012, fade = Math.min(1, u * 16, (1 - u) * 16);
        g.save(); g.translate(x, y); g.scale(dir, 1);
        // a patch of reflected aurora behind the boat so the dark shape reads clearly
        g.globalAlpha = 0.5 * fade; const gl = g.createRadialGradient(0, -0.22 * sz, 0, 0, -0.22 * sz, 1.15 * sz); gl.addColorStop(0, 'rgba(110,235,215,0.34)'); gl.addColorStop(0.5, 'rgba(110,200,225,0.14)'); gl.addColorStop(1, 'rgba(110,200,225,0)'); g.fillStyle = gl; g.fillRect(-1.2 * sz, -1.4 * sz, 2.4 * sz, 1.9 * sz);
        g.globalAlpha = 0.16 * fade; const wk = g.createLinearGradient(-1.3 * sz, 0, -0.1 * sz, 0); wk.addColorStop(0, 'rgba(150,230,225,0)'); wk.addColorStop(1, 'rgba(150,230,225,1)'); g.fillStyle = wk; g.fillRect(-1.3 * sz, -0.008 * sz, 1.2 * sz, 0.016 * sz);
        g.save(); g.scale(sz, -sz); g.rotate(-bob); drawBoat(g, BOATS[type], 0.3 * fade); g.restore();
        g.save(); g.scale(sz, sz); g.rotate(bob); drawBoat(g, BOATS[type], fade); g.restore();
        g.restore();
      }
      g.globalAlpha = 1;
    }


    function sky(t, amp, mx, par, my, fast) {
      const g = ctx;
      g.fillStyle = skyGrad; g.fillRect(0, 0, W, yH);
      g.fillStyle = '#e8f1ff'; const sa = 0.9 * clamp(amp * 1.4);
      for (const s of stars) { g.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p))) * sa; g.fillRect(s.x, s.y, s.r, s.r); }
      let src;
      if (gl) { glAurora(t, amp, mx, my); src = glc; } else { paintAurora(t, amp, mx, my); src = aur; }
      g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
      g.globalAlpha = 0.9; g.drawImage(src, 0, 0, W, yH);
      if (!fast) { g.globalAlpha = 0.3; g.drawImage(src, -W * 0.03, -yH * 0.05, W * 1.06, yH * 1.1); }                 // a wider, fainter copy: the haze (skipped when the page is in fast mode)
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const hg = g.createLinearGradient(0, yH - 140 * S, 0, yH); hg.addColorStop(0, 'rgba(60,180,190,0)'); hg.addColorStop(1, `rgba(60,170,190,${0.16 * amp})`); g.fillStyle = hg; g.fillRect(0, yH - 140 * S, W, 140 * S);
      const key = par ? par.map((v) => Math.round(v * 20)).join(',') : '0';                      // sub-pixel steps: the layers glide instead of jumping a whole pixel
      if (key !== mcKey) { mcKey = key; mcCtx.clearRect(0, 0, W, yH); mount.forEach((m, i) => { mcCtx.drawImage(m, -100 + (par ? par[Math.max(0, i - 1)] * (i === 0 ? 0.4 : 1) : 0), 0); }); }
      g.drawImage(mcomp, 0, 0);
    }

    /* the aurora drape behind the name: one soft body with a wavy lower edge plus fine striations (same formulas as tools/lettering.mjs).
       The body is painted small and lifted in two bilinear steps (soft, no blur filter); striations are drawn crisp. It rises behind the pen: at every x it appears just as the letter there is being written. */
    function paintCurtainCPU(g, t, T, live) {
      const Wd = FJ.width, sc = wordScale, ph = t * 0.12, bot = [], tp = [], rv = [];
      let any = 0;
      for (let x = 6; x <= Wd - 6; x += 4) {
        const by = 34 + 9 * Math.sin(x * 0.03 + 1 + ph) + 4 * Math.sin(x * 0.071 + 2 + ph * 1.3), tpr = smooth(6, 90, x) * smooth(Wd - 6, Wd - 90, x);
        const r = live ? smooth(0, 1, (T - (WRITE0 + (x / Wd) * (WRITE1 - WRITE0)) + 0.1) / 0.8) : 1; any = Math.max(any, r);
        const h = (30 + 30 * (0.5 + 0.5 * Math.sin(x * 0.021 + 0.4 + ph * 0.8)) * (0.72 + 0.28 * Math.sin(x * 0.057 + 2 + ph))) * tpr * r;
        bot.push([x, by]); tp.push([x, by - h]); rv.push(r);
      }
      if (any <= 0) return;
      const ox = wordX - wb.x, oy = wordBase - 100 * sc - wb.y, grad = (c) => { const gr = c.createLinearGradient(0, 46, 0, -56); gr.addColorStop(0, '#9dffd8'); gr.addColorStop(0.45, '#46e0b8'); gr.addColorStop(0.8, '#8d7bff'); gr.addColorStop(1, 'rgba(141,123,255,0)'); return gr; };
      const b = curCtx, k4 = curC.width / wb.w; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, curC.width, curC.height); b.setTransform(sc * k4, 0, 0, sc * k4, ox * k4, oy * k4);
      b.globalAlpha = 0.85; b.fillStyle = grad(b); b.beginPath(); tp.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y))); for (let i = bot.length - 1; i >= 0; i--) b.lineTo(bot[i][0], bot[i][1]); b.closePath(); b.fill(); b.globalAlpha = 1;
      const h = hlfCtx, k2 = hlfC.width / wb.w; h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, hlfC.width, hlfC.height); h.imageSmoothingEnabled = true; h.drawImage(curC, 0, 0, hlfC.width, hlfC.height);
      h.setTransform(sc * k2, 0, 0, sc * k2, ox * k2, oy * k2); h.strokeStyle = '#c4ffe9'; h.lineWidth = 3; h.lineJoin = 'round'; h.lineCap = 'round';
      if (!live) { h.globalAlpha = 0.7; h.beginPath(); bot.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); h.stroke(); }
      else for (let i = 1; i < bot.length; i++) { h.globalAlpha = 0.7 * Math.min(rv[i], rv[i - 1]); if (h.globalAlpha > 0.01) { h.beginPath(); h.moveTo(bot[i - 1][0], bot[i - 1][1]); h.lineTo(bot[i][0], bot[i][1]); h.stroke(); } }
      h.globalAlpha = 1;
      g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(hlfC, 0, 0, wb.w, wb.h);
      g.setTransform(sc, 0, 0, sc, ox, oy); g.fillStyle = grad(g);
      for (let x = 10; x < Wd - 10; x += 3.1) { const i = Math.min(tp.length - 1, Math.round((x - 6) / 4)); g.globalAlpha = (0.05 + 0.14 * Math.abs(Math.sin(x * 1.7) * Math.cos(x * 0.37))) * 3.2 * rv[i]; g.fillRect(x, tp[i][1], 1.7, bot[i][1] - tp[i][1]); }
      g.globalAlpha = 1;
    }

    const DFS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uR, uO; uniform float uS, uT, uPh, uLive, uWd, uW0, uW1;
float sm(float a, float b, float x) { float u = clamp((x - a) / (b - a), 0.0, 1.0); return u * u * (3.0 - 2.0 * u); }
void main() {
  float x = (gl_FragCoord.x - uO.x) / uS, y = (uR.y - gl_FragCoord.y - uO.y) / uS;
  float by = 34.0 + 9.0 * sin(x * 0.03 + 1.0 + uPh) + 4.0 * sin(x * 0.071 + 2.0 + uPh * 1.3);
  float tpr = sm(6.0, 90.0, x) * sm(uWd - 6.0, uWd - 90.0, x);
  float r = uLive > 0.5 ? sm(0.0, 1.0, (uT - (uW0 + (x / uWd) * (uW1 - uW0)) + 0.1) / 0.8) : 1.0;
  float h = (30.0 + 30.0 * (0.5 + 0.5 * sin(x * 0.021 + 0.4 + uPh * 0.8)) * (0.72 + 0.28 * sin(x * 0.057 + 2.0 + uPh))) * tpr * r;
  float px = 1.0 / uS, d = by - y;
  vec3 c = vec3(0.0); float A = 0.0;
  if (h > 0.6 && d > 0.0) {
    float u = d / h;
    if (u < 1.0) {
      float t = clamp((46.0 - y) / 102.0, 0.0, 1.0);
      vec3 c0 = vec3(0.616, 1.0, 0.847), c1 = vec3(0.275, 0.878, 0.722), c2 = vec3(0.553, 0.482, 1.0);
      vec3 col = t < 0.45 ? mix(c0, c1, t / 0.45) : mix(c1, c2, clamp((t - 0.45) / 0.35, 0.0, 1.0));
      float ray = (0.7 + 0.3 * (0.5 + 0.5 * sin(x * 0.85 + 1.7 * sin(x * 0.13 + uPh * 0.6)))) * (0.9 + 0.1 * sin(x * 3.1 + uPh));
      float a = 0.9 * sm(0.0, px * 1.5, d) * (1.0 - sm(0.5, 1.0, u)) * mix(1.0, ray, sm(0.03, 0.55, u)) * sm(0.6, 7.0, h);
      c = col * a; A = a;
    }
  }
  float edge = r * sm(0.0, 95.0, x) * sm(uWd, uWd - 95.0, x);
  float la = 0.72 * edge * exp(-pow(d / 1.5, 2.0));
  c = c * (1.0 - la) + vec3(0.77, 1.0, 0.914) * la; A = A * (1.0 - la) + la;
  float lo = d < 0.0 ? 0.2 * edge * exp(d / 3.5) : 0.0;
  c = c * (1.0 - lo) + vec3(0.27, 0.88, 0.72) * lo; A = A * (1.0 - lo) + lo;
  gl_FragColor = vec4(c, A);
}`;
    function initDrape() {
      try {
        dgc = document.createElement('canvas');
        const g = dgc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
        if (!g) return;
        const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error('shader'); return s; };
        const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); g.attachShader(pr, sh(g.FRAGMENT_SHADER, DFS)); g.linkProgram(pr);
        if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error('link');
        g.useProgram(pr);
        const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        const loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
        dU = {}; for (const n of ['uR', 'uO', 'uS', 'uT', 'uPh', 'uLive', 'uWd', 'uW0', 'uW1']) dU[n] = g.getUniformLocation(pr, n);
        dgc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dgl = null; });
        dgl = g;
      } catch (e) { dgl = null; }
    }
    function paintCurtain(g, t, T, live) {
      if (!dgl) return paintCurtainCPU(g, t, T, live);
      if (live && T < WRITE0 - 0.2) return;
      if (dgc.width !== wb.w || dgc.height !== wb.h) { dgc.width = wb.w; dgc.height = wb.h; }
      const u = dU, q = dgl;
      q.viewport(0, 0, wb.w, wb.h);
      q.uniform2f(u.uR, wb.w, wb.h); q.uniform2f(u.uO, wordX - wb.x, wordBase - 100 * wordScale - wb.y); q.uniform1f(u.uS, wordScale);
      q.uniform1f(u.uT, T); q.uniform1f(u.uPh, t * 0.12); q.uniform1f(u.uLive, live ? 1 : 0); q.uniform1f(u.uWd, FJ.width); q.uniform1f(u.uW0, WRITE0); q.uniform1f(u.uW1, WRITE1);
      q.drawArrays(q.TRIANGLES, 0, 3);
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dgc, 0, 0);
    }

    /* the "o": a window onto the fjord — aurora in the sky, two cliffs, water that mirrors them */
    const WIN = { l: new Path2D(FJ.window.cliffL), r: new Path2D(FJ.window.cliffR), ridge: new Path2D(FJ.window.ridge) };
    const LS = { hull: new Path2D(FJ.window.ship.hull), mast: new Path2D(FJ.window.ship.mast), yard: new Path2D(FJ.window.ship.yard), sail: new Path2D(FJ.window.ship.sail), rig: new Path2D(FJ.window.ship.rig) };
    /* a boat is a set of dark silhouettes (unit coordinates, waterline y = 0) with a thin rim of aurora light */
    const P2 = (d) => new Path2D(d);
    const BOATS = [
      { solid: [LS.hull, LS.mast, LS.yard], sail: [LS.sail], rig: LS.rig },
      { solid: [P2('M-.55 -.13L.46 -.13Q.5 -.13 .6 -.24L.5 .04Q0 .1 -.45 .04Z'), P2('M-.32 -.13V-.32H-.1L-.04 -.13Z'), P2('M.2 -.13V-.55H.22V-.13Z')], sail: [P2('M.22 -.55L.34 -.52L.22 -.49Z')], rig: P2('M.21 -.5L.56 -.14') },
      { solid: [P2('M-.45 -.05H.5L.38 .07H-.33Z'), P2('M-.01 -.7H.01V-.05H-.01Z')], sail: [P2('M-.02 -.68Q-.34 -.36 -.38 -.09L-.02 -.09Z'), P2('M.03 -.64Q.36 -.34 .46 -.09L.03 -.09Z')], rig: P2('M0 -.7L.5 -.05') },
    ];
    function drawBoat(g, B, alpha) {
      g.globalAlpha = alpha; g.fillStyle = '#03060b';
      for (const p of B.solid) g.fill(p);
      g.fillStyle = '#12203a'; for (const p of B.sail) g.fill(p);
      g.strokeStyle = '#0a1424'; g.lineWidth = 0.011; g.stroke(B.rig);
    }

    /* the "o": a window onto the fjord — aurora in the sky, a cross star, two cliffs, water that mirrors them, a longship */
    function windowScene(g, t, alpha) {
      if (alpha <= 0) return;
      const w = FJ.window;
      g.save(); g.globalAlpha = alpha; g.translate(w.cx, w.cy); g.scale(w.r, w.r); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.clip();
      const sk = g.createLinearGradient(0, -1, 0, 1); sk.addColorStop(0, '#2a2a86'); sk.addColorStop(0.5, '#1a5594'); sk.addColorStop(1, '#0f3a5c'); g.fillStyle = sk; g.fillRect(-1, -1, 2, 2);
      g.fillStyle = '#eaf3ff'; [[-.62, -.72], [.55, -.74], [.78, -.35], [-.3, -.42], [-.85, -.3]].forEach(([x, y], i) => { g.globalAlpha = alpha * (0.5 + 0.4 * Math.sin(t * 1.5 + i * 2)); g.beginPath(); g.arc(x, y, 0.025, 0, TAU); g.fill(); }); g.globalAlpha = alpha;
      const bY = (x) => -0.1 + 0.07 * Math.sin(x * 2.1 + t * 0.5), hY = (x) => (0.38 + 0.26 * (0.5 + 0.5 * Math.sin(x * 3.2 + 0.5 + t * 0.6)));
      const wg = g.createLinearGradient(0, 0.05, 0, -0.85); wg.addColorStop(0, '#9dffd8'); wg.addColorStop(0.45, '#46e0b8'); wg.addColorStop(0.8, '#8d7bff'); wg.addColorStop(1, 'rgba(141,123,255,0)');
      g.fillStyle = wg; g.globalAlpha = alpha * 0.8; g.beginPath();
      for (let x = -1.05; x <= 1.05; x += 0.07) { const y = bY(x) - hY(x); if (x < -1) g.moveTo(x, y); else g.lineTo(x, y); }
      for (let x = 1.05; x >= -1.05; x -= 0.07) g.lineTo(x, bY(x)); g.closePath(); g.fill();
      g.globalAlpha = alpha * 0.45; g.beginPath(); for (let x = -1.05; x <= 1.05; x += 0.07) { const y = bY(x) - hY(x) * 0.7; if (x < -1) g.moveTo(x, y - 0.06); else g.lineTo(x, y - 0.06); } for (let x = 1.05; x >= -1.05; x -= 0.07) g.lineTo(x, bY(x)); g.closePath(); g.fill();
      g.globalAlpha = alpha; g.strokeStyle = 'rgba(196,255,233,0.8)'; g.lineWidth = 0.05; g.beginPath(); for (let x = -1.05; x <= 1.05; x += 0.07) (x < -1 ? g.moveTo(x, bY(x)) : g.lineTo(x, bY(x))); g.stroke();
      { const k = 1 + 0.06 * Math.sin(t * 2.2), gl = g.createRadialGradient(0, -0.55, 0, 0, -0.55, 0.5); gl.addColorStop(0, 'rgba(230,255,248,0.6)'); gl.addColorStop(1, 'rgba(230,255,248,0)'); g.fillStyle = gl; g.fillRect(-0.55, -1.05, 1.1, 1);
        g.save(); g.translate(0, -0.55); g.scale(0.2 * k / FJ.spark.r, 0.2 * k / FJ.spark.r); g.fillStyle = '#fff'; g.fill(SPARK); g.restore(); }
      const wt = g.createLinearGradient(0, 0.3, 0, 1.1); wt.addColorStop(0, '#1f6a86'); wt.addColorStop(1, '#06182a'); g.fillStyle = wt; g.fillRect(-1, 0.3, 2, 0.8);
      g.save(); g.translate(0, 0.6); g.scale(1, -1); g.globalAlpha = alpha * 0.5; g.fillStyle = '#16466a'; g.fill(WIN.ridge); g.fillStyle = '#050a16'; g.fill(WIN.l); g.fill(WIN.r); g.restore();
      g.globalAlpha = alpha * 0.4; g.fillStyle = '#46e0b8'; g.beginPath(); g.ellipse(0, 0.52 + 0.015 * Math.sin(t * 2), 0.4, 0.06, 0, 0, TAU); g.fill();
      g.globalAlpha = alpha; g.fillStyle = '#16466a'; g.fill(WIN.ridge); g.fillStyle = '#050a16'; g.fill(WIN.l); g.fill(WIN.r);
      const bob = 0.008 * Math.sin(t * 1.6), sx = 0;
      g.save(); g.translate(sx, 0.3 - bob); g.scale(0.62, -0.62); drawBoat(g, BOATS[0], alpha * 0.3); g.restore();
      g.save(); g.translate(sx, 0.3 + bob); g.scale(0.62, 0.62); drawBoat(g, BOATS[0], alpha); g.restore();
      g.lineJoin = 'round'; g.lineWidth = 0.025; g.strokeStyle = 'rgba(111,198,214,.75)'; g.stroke(WIN.l); g.stroke(WIN.r);
      g.fillStyle = 'rgba(125,255,201,.5)'; g.fillRect(-1, 0.298, 2, 0.012);
      g.restore();
    }

    /* the letters, written by a pen of light (used on both the soft layer and the crisp overlay); coordinates are the word's own */
    function drawLetters(g, T, live, shine, withPen) {
      const lg = g.createLinearGradient(0, 0, 0, 142); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.55, '#e3edff'); lg.addColorStop(1, '#9ff0d6');
      g.lineWidth = FJ.sw; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = lg;
      let pen = null;
      for (const s of STR) {
        const prog = live ? clamp((T - s.t0) / (s.t1 - s.t0)) : 1; if (prog <= 0) continue;
        const e = live ? easeIO(prog) * 0.35 + prog * 0.65 : 1;
        if (e >= 0.999) { g.setLineDash([]); g.stroke(s.p); } else { g.setLineDash([s.len, s.len + 2]); g.lineDashOffset = s.len * (1 - e); g.stroke(s.p); if (withPen) pen = s.el.getPointAtLength(s.len * e); }
      }
      g.setLineDash([]);
      return pen;
    }
    function drawGlint(g, shine) {
      if (!(shine > 0 && shine < 1)) return;
      g.save(); g.globalCompositeOperation = 'source-atop'; const gx = lerp(-60, FJ.width + 60, shine); g.translate(gx, 0); g.rotate(0.3);
      const gl = g.createLinearGradient(-30, 0, 30, 0); gl.addColorStop(0, 'rgba(120,255,215,0)'); gl.addColorStop(0.5, 'rgba(150,255,225,0.8)'); gl.addColorStop(1, 'rgba(120,255,215,0)');
      g.fillStyle = gl; g.fillRect(-30, -160, 60, 440); g.restore();
    }
    function drawSpark(g, t, T, live, glow) {
      const sk = live ? (T < T_J ? 0 : Math.min(1, (T - T_J) / 0.35) + 0.22 * Math.sin((T - T_J) * 10) * Math.exp(-(T - T_J) * 3)) : 1;
      if (sk <= 0) return;
      const sp = FJ.spark, br = 1 + 0.1 * Math.sin(t * 2.4);
      g.save(); g.translate(sp.cx, sp.cy); g.scale(sk * br, sk * br);
      if (glow) { const gl = g.createRadialGradient(0, 0, 0, 0, 0, 30); gl.addColorStop(0, 'rgba(180,255,235,0.5)'); gl.addColorStop(0.3, 'rgba(180,255,235,0.2)'); gl.addColorStop(0.6, 'rgba(180,255,235,0.05)'); gl.addColorStop(1, 'rgba(180,255,235,0)'); g.fillStyle = gl; g.fillRect(-30, -30, 60, 60); }
      g.fillStyle = '#e9fff8'; g.fill(SPARK); g.restore();
    }

    function render(t, o = {}) {
      const intro = o.intro, fade = o.fade == null ? 1 : o.fade, mx = o.mx, fast = !!o.fast;
      const T = intro == null ? 99 : intro, live = T < 50, amp = intro == null ? 1 : smooth(0.2, 2.2, T);
      frameN++;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#04070f'; ctx.fillRect(0, 0, W, H);
      sky(t, amp, mx, o.parallax || null, o.my, fast);
      const rh = H - yH;
      if (!fast || reflDirty || frameN % 3 === 0) { reflCtx.setTransform(1, 0, 0, -1, 0, rh); reflCtx.clearRect(0, 0, W, rh); reflCtx.drawImage(canvas, 0, yH - rh, W, rh, 0, 0, W, rh); reflDirty = false; }
      const wg = ctx.createLinearGradient(0, yH, 0, H); wg.addColorStop(0, '#0b2036'); wg.addColorStop(1, '#03060d'); ctx.fillStyle = wg; ctx.fillRect(0, yH, W, H - yH);
      const shine = intro == null ? ((t * 0.12) % 4 < 1 ? (t * 0.12) % 4 : -1) : (T > 4.4 && T < 5.4 ? (T - 4.4) / 1.0 : -1);

      /* the soft word layer: drape, letters, window, spark (also what the water mirrors and what glows) */
      const sc = wordScale, g = wordCtx;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, wb.w, wb.h);
      paintCurtain(g, t, T, live);
      g.setTransform(sc, 0, 0, sc, wordX - wb.x, wordBase - 100 * sc - wb.y);
      const pen = drawLetters(g, T, live, shine, true);
      windowScene(g, t, live ? smooth(STR.find((s) => s.ch === 'o').t1 - 0.05, STR.find((s) => s.ch === 'o').t1 + 0.5, T) : 1);
      if (pen) { const pg = g.createRadialGradient(pen.x, pen.y, 0, pen.x, pen.y, 22); pg.addColorStop(0, 'rgba(255,255,255,1)'); pg.addColorStop(0.25, 'rgba(170,255,226,0.75)'); pg.addColorStop(1, 'rgba(120,255,210,0)'); g.fillStyle = pg; g.fillRect(pen.x - 24, pen.y - 24, 48, 48); }
      drawGlint(g, shine); drawSpark(g, t, T, live, true);

      /* the water: the sky and the name mirrored in 3 px rows pushed sideways by chaotic waves */
      const reflAmt = intro == null ? 1 : smooth(1.8, 3.4, T), strip = pixel ? 1 : Math.max(3, Math.round(3 * S)), skyStrip = strip * 2, rs = pixel ? 2.4 * S : S, wr = Math.min(rh, 118 * sc), lim = rh * 0.85;
      for (let y = 0; y < lim; y += skyStrip) {
        const dp = y / rh, off = Math.sin(y * 0.09 / rs + t * 1.2) * (1.5 + dp * 9) * rs + Math.sin(y * 0.031 / rs - t * 0.7) * 3 * rs + Math.sin(y * 0.27 / rs + t * 2.3) * dp * 3 * rs;
        ctx.globalAlpha = 0.5 * Math.pow(1 - dp, 1.15) * reflAmt; ctx.drawImage(refl, 0, y, W, skyStrip, off, yH + y, W, skyStrip);
      }
      for (let y = 0; y < wr; y += strip) {
        const dp = y / wr, sy = yH - y - strip - wb.y; if (sy < 0) break;
        const off = Math.sin(y * 0.11 / rs + t * 1.5) * (1 + dp * 10) * rs + Math.sin(y * 0.37 / rs - t * 2.1) * dp * 3 * rs;
        ctx.globalAlpha = 0.4 * Math.pow(1 - dp, 1.25) * reflAmt; ctx.drawImage(wordC, 0, sy, wb.w, strip, wb.x + off, yH + y, wb.w, strip);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#bfffee';
      for (let i = 0; i < 18; i++) { const ph = i * 2.399, yy = yH + (((i * 47) % 100) / 100) * rh * 0.55 + 5 * S, cx = W * (0.5 + 0.34 * Math.sin(ph * 3.1 + t * 0.06)), w = (50 + 90 * (((i * 13) % 7) / 7)) * S; ctx.globalAlpha = (0.04 + 0.07 * (0.5 + 0.5 * Math.sin(t * 0.8 + ph))) * reflAmt * (1 - (yy - yH) / rh); ctx.fillRect(cx - w / 2, yy, w, Math.max(1, 1.2 * S)); }
      ctx.globalAlpha = 1;
      const hl = ctx.createLinearGradient(0, 0, W, 0); hl.addColorStop(0, 'rgba(90,220,200,0)'); hl.addColorStop(0.5, `rgba(120,230,215,${0.3 * amp})`); hl.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = hl; ctx.fillRect(0, yH - 0.5, W, Math.max(1, S * 1.2));
      if (o.boats) boats(ctx, t);                                   // the boats pass in front of the ripples

      /* glow around the name: the word canvas shrunk and stretched back (cheap blur), added on top */
      const bl = (c, x, from, px) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = true; if (FILT && px) x.filter = 'blur(' + px + 'px)'; x.drawImage(from, 0, 0, c.width, c.height); if (FILT && px) x.filter = 'none'; };   // each step halves the size (a box filter); the small canvases are then gaussian-blurred, which is cheap
      bl(glowA, glowACtx, wordC, 0); bl(glowB, glowBCtx, glowA, 1.4); bl(glowC, glowCtx, glowB, 2);
      const ga = smooth(0.9, 2.0, T); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 0.34 * ga; ctx.drawImage(glowC, wb.x - 10 * S, wb.y - 10 * S, wb.w + 20 * S, wb.h + 20 * S);
      ctx.globalAlpha = 0.3 * ga; ctx.drawImage(glowB, wb.x - 3 * S, wb.y - 3 * S, wb.w + 6 * S, wb.h + 6 * S);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(wordC, wb.x, wb.y);

      const gk = intro == null ? 1 : smooth(3.2, 4.0, T);
      if (fgx) {                                                    // crisp letters, spark and GAMES on the overlay (native resolution)
        if (!fast || live || frameN % 2 === 0) {
          fgx.setTransform(1, 0, 0, 1, 0, 0); fgx.clearRect(0, 0, fg.width, fg.height);
          fgx.setTransform(fgScale * sc, 0, 0, fgScale * sc, (wordX - fr.x) * fgScale, (wordBase - 100 * sc - fr.y) * fgScale);
          drawLetters(fgx, T, live, shine, false); drawGlint(fgx, shine); drawSpark(fgx, t, T, live, false);
          if (gk > 0 && o.games !== false) { fgx.setTransform(fgScale * games.gs, 0, 0, fgScale * games.gs, (games.x - fr.x) * fgScale, (games.y + (1 - gk) * 10 * S - fr.y) * fgScale); fgx.globalAlpha = gk * 0.92; fgx.lineWidth = FJ.games.stroke; fgx.strokeStyle = '#b9c8dc'; fgx.lineJoin = 'round'; fgx.lineCap = 'round'; fgx.stroke(GAMES); fgx.globalAlpha = 1; }
        }
      } else if (gk > 0 && o.games !== false) {
        ctx.save(); ctx.translate(games.x, games.y + (1 - gk) * 10 * S); ctx.scale(games.gs, games.gs); ctx.globalAlpha = gk * 0.92; ctx.lineWidth = FJ.games.stroke; ctx.strokeStyle = '#b9c8dc'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(GAMES); ctx.restore();
      }
      if (vig) ctx.drawImage(vig, 0, 0);
      if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
    }

    function destroy() {                                           // give the GPU contexts back (the page switches style by building a new renderer)
      dead = true; const l = (g) => { try { const e = g && g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (err) { /* already gone */ } };
      const g1 = gl, g2 = dgl; gl = null; dgl = null; l(g1); l(g2);
    }
    return { resize, render, destroy, fjordName: FJORDS[fjordIx].name, get size() { return [W, H]; }, get yH() { return yH; }, get word() { return { x: wordX, base: wordBase, scale: wordScale }; } };
  }

  window.FjordlysArt = { create, DURATION: 6, FJORD_COUNT: FJORDS.length, FJORD_NAMES: FJORDS.map((f) => f.name), FJORDS, fjordRidges, noise1, rng };
})();
