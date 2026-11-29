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
    { name: 'Geirangerfjord', c: 0.045, crag: 0.010, L: [[0, 0.50], [0.05, 0.52], [0.09, 0.44], [0.13, 0.30], [0.17, 0.15], [0.21, 0.06], [0.26, 0.03]], R: [[0.74, 0.03], [0.8, 0.1], [0.86, 0.24], [0.91, 0.4], [0.95, 0.47], [1, 0.46]] },
    { name: 'Lysefjord', c: 0.04, crag: 0.004, L: [[0, 0.46], [0.11, 0.47], [0.142, 0.46], [0.15, 0.3], [0.154, 0.11], [0.2, 0.04], [0.26, 0.03]], R: [[0.74, 0.03], [0.8, 0.05], [0.835, 0.07], [0.842, 0.36], [0.9, 0.38], [0.96, 0.37], [1, 0.4]] },
    { name: 'Nærøyfjord', c: 0.04, crag: 0.008, L: [[0, 0.62], [0.08, 0.6], [0.13, 0.52], [0.17, 0.34], [0.2, 0.16], [0.235, 0.05], [0.28, 0.03]], R: [[0.72, 0.03], [0.765, 0.05], [0.8, 0.16], [0.83, 0.34], [0.87, 0.52], [0.92, 0.6], [1, 0.62]] },
    { name: 'Sognefjord', c: 0.05, crag: 0.006, L: [[0, 0.3], [0.08, 0.32], [0.15, 0.24], [0.22, 0.12], [0.28, 0.05]], R: [[0.72, 0.05], [0.8, 0.13], [0.88, 0.26], [0.95, 0.31], [1, 0.3]] },
    { name: 'Hardangerfjord', c: 0.05, crag: 0.005, farBoost: 0.9, L: [[0, 0.26], [0.1, 0.27], [0.18, 0.2], [0.25, 0.1], [0.3, 0.05]], R: [[0.7, 0.05], [0.78, 0.12], [0.86, 0.2], [0.93, 0.24], [1, 0.22]] },
    { name: 'Romsdalsfjord', c: 0.04, crag: 0.010, L: [[0, 0.4], [0.04, 0.44], [0.08, 0.36], [0.112, 0.58], [0.128, 0.6], [0.15, 0.34], [0.19, 0.16], [0.24, 0.06], [0.28, 0.03]], R: [[0.74, 0.03], [0.8, 0.12], [0.86, 0.26], [0.9, 0.3], [0.94, 0.44], [1, 0.42]] },
    { name: 'Lyngenfjord', c: 0.05, crag: 0.012, L: [[0, 0.38], [0.03, 0.46], [0.06, 0.34], [0.1, 0.56], [0.13, 0.38], [0.17, 0.44], [0.21, 0.2], [0.26, 0.06]], R: [[0.74, 0.06], [0.8, 0.28], [0.84, 0.5], [0.88, 0.36], [0.92, 0.58], [0.96, 0.4], [1, 0.48]] },
  ];

  /* 1-D value noise, ridged octaves → natural mountain silhouettes */
  const noise1 = (seed) => { const r = rng(seed), t = new Float32Array(512); for (let i = 0; i < 512; i++) t[i] = r(); return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = t[i & 511], b = t[(i + 1) & 511]; return a + (b - a) * u; }; };

  function create(canvas, { layout = 'hero', seed = 11, fjord = 0 } = {}) {
    const fjordIx = ((fjord % FJORDS.length) + FJORDS.length) % FJORDS.length;
    const ctx = canvas.getContext('2d', { alpha: false });
    let W = 0, H = 0, yH = 0, S = 1, wordX = 0, wordBase = 0, wordScale = 1;
    let aur, aurCtx, aurImg, AW = 0, AH = 0, stars = [], mount = [], top, topCtx, refl, reflCtx, reflOut, reflOutCtx, wordC, wordCtx, glowC, glowCtx;
    let cYc, cInvL, cRay, cBoost;

    /* mountains: the skyline is a stylised profile of a real Norwegian fjord (picked at random), repeated in three layers for depth.
       The middle stays low so the name has room. Profiles are drawn from memory of each fjord's character, not surveyed. */
    function mountains() {
      const out = [], M = 100, F = FJORDS[fjordIx];
      const layers = [
        { hs: F.farBoost || 0.46, dx: 0.075, top: '#1b3b5e', bot: '#0d2038', glow: 0.5, mist: 0.5 },
        { hs: 0.72, dx: 0.035, top: '#102743', bot: '#08121f', glow: 0.3, mist: 0.32 },
        { hs: 1, dx: 0, top: '#060d19', bot: '#03060d', glow: 0.12, mist: 0.1 },
      ];
      layers.forEach((d, li) => {
        const n = noise1(seed * 31 + li * 977), c = document.createElement('canvas'); c.width = W + M * 2; c.height = Math.ceil(yH) + 2;
        const g = c.getContext('2d'), ridge = new Float32Array(c.width); let minY = yH;
        const wob = (h) => h * (1 + (n(h * 7.7 + li) - 0.5) * 0.12);
        const side = (arr, dir) => arr.map(([x, h]) => [dir < 0 ? Math.min(0.47, x + d.dx) : Math.max(0.53, x - d.dx), wob(h * d.hs)]);
        const L = side(F.L, -1), R = side(F.R, 1);
        const pts = [[0, L[0][1]], ...L.filter((p) => p[0] > 0.003), [0.5, F.c * d.hs], ...R.filter((p) => p[0] < 0.997), [1, R[R.length - 1][1]]];
        for (let i = 1; i < pts.length; i++) if (pts[i][0] <= pts[i - 1][0]) pts[i][0] = pts[i - 1][0] + 0.002;
        const f = pchip(pts);
        for (let x = 0; x < c.width; x++) {
          const u = Math.min(1, Math.max(0, (x - M) / W));
          const h = H * Math.max(0.004, f(u) + F.crag * (n(u * 38 + li * 3.1) - 0.5) * 2 + (n(u * 5 + li * 2.3) - 0.5) * 0.03 * d.hs);
          ridge[x] = yH - h; if (ridge[x] < minY) minY = ridge[x];
        }
        g.beginPath(); g.moveTo(0, yH + 2); for (let x = 0; x < c.width; x += 2) g.lineTo(x, ridge[x]); g.lineTo(c.width, yH + 2); g.closePath();
        const gr = g.createLinearGradient(0, minY, 0, yH); gr.addColorStop(0, d.top); gr.addColorStop(1, d.bot); g.fillStyle = gr; g.fill();
        g.save(); g.clip();
        const lit = g.createLinearGradient(0, minY, 0, minY + (yH - minY) * 0.55); lit.addColorStop(0, `rgba(150,235,225,${d.glow * 0.45})`); lit.addColorStop(1, 'rgba(150,235,225,0)'); g.fillStyle = lit; g.fillRect(0, 0, c.width, yH);
        const ms = g.createLinearGradient(0, yH - H * 0.16, 0, yH); ms.addColorStop(0, 'rgba(24,58,92,0)'); ms.addColorStop(1, `rgba(28,70,104,${d.mist})`); g.fillStyle = ms; g.fillRect(0, yH - H * 0.16, c.width, H * 0.16);
        g.restore();
        g.beginPath(); for (let x = 0; x < c.width; x += 2) (x ? g.lineTo(x, ridge[x]) : g.moveTo(x, ridge[x])); g.lineWidth = Math.max(1, S * 1.3); g.strokeStyle = `rgba(140,225,225,${0.16 + d.glow * 0.3})`; g.stroke();
        out.push(c);
      });
      return out;
    }

    function resize(w, h) {
      W = canvas.width = Math.round(w); H = canvas.height = Math.round(h); S = H / 1080;
      yH = H * (layout === 'splash' ? 0.79 : 0.78);
      const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return [c, c.getContext('2d')]; };
      AW = Math.ceil(W / 3); AH = Math.ceil(yH / 3); [aur, aurCtx] = mk(AW, AH); aurImg = aurCtx.createImageData(AW, AH);
      cYc = [0, 1, 2].map(() => new Float32Array(AW)); cInvL = [0, 1, 2].map(() => new Float32Array(AW)); cRay = [0, 1, 2].map(() => new Float32Array(AW)); cBoost = new Float32Array(AW);
      [top, topCtx] = mk(W, Math.ceil(yH)); [refl, reflCtx] = mk(W, Math.ceil(H - yH)); [reflOut, reflOutCtx] = mk(W, Math.ceil(H - yH)); [wordC, wordCtx] = mk(W, H); [glowC, glowCtx] = mk(Math.ceil(W / 4), Math.ceil(H / 4));
      const r = rng(seed); stars = Array.from({ length: Math.round((W * yH) / 5200) }, () => ({ x: r() * W, y: r() * yH * 0.85, r: (0.4 + r() * 1.1) * Math.max(0.8, S), p: r() * TAU, s: 0.4 + r() * 1.6 }));
      mount = mountains();
      const ww = layout === 'splash' ? W * 0.5 : Math.min(W * (W < 700 ? 0.84 : 0.56), 900, H * 1.2);
      wordScale = ww / FJ.width; wordX = (W - ww) / 2; wordBase = yH - 6 * S;
    }

    /* aurora sky: three curtains evaluated on a 1/3-resolution grid (per-column terms computed once), then smoothed by blur when drawn */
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
          cRay[k][i] = 0.3 + 0.7 * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(x * 95 + 2.4 * Math.sin(x * 6.5 + t * 0.35 + c.ph) + t * 0.45)));
        }
      }
      for (let j = 0; j < AH; j++) {
        const y = j / AH, rowE = my == null ? 0 : Math.exp(-Math.pow((y - my) / 0.3, 2));
        for (let i = 0; i < AW; i++) {
          let r = 0, g = 0, b = 0, a = 0; const pb = 1 + 0.5 * cBoost[i] * rowE;
          for (let k = 0; k < 3; k++) {
            const yc = cYc[k][i]; let v = 0, s = 0;
            if (y <= yc) { s = (yc - y) * cInvL[k][i]; if (s < 1) { const q = 1 - s; v = q * Math.sqrt(q) * cRay[k][i]; } } else { const q = (y - yc) * 14; if (q < 5) v = Math.exp(-q * 1.1) * 0.45; }
            if (v > 0.004) { v *= CURT[k].v * amp * pb; const L = CURT[k].G, li = ((s * 1.05 > 1 ? 1 : s * 1.05) * 255 | 0) * 3; r += L[li] * v; g += L[li + 1] * v; b += L[li + 2] * v; a += v; }
          }
          const o = (j * AW + i) * 4, m = a > 0 ? 1 / (a > 1 ? a : 1) : 0, al = a * 0.62;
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
        g.globalAlpha = 0.16 * fade; const wk = g.createLinearGradient(-1.3 * sz, 0, -0.1 * sz, 0); wk.addColorStop(0, 'rgba(150,230,225,0)'); wk.addColorStop(1, 'rgba(150,230,225,1)'); g.fillStyle = wk; g.fillRect(-1.3 * sz, -0.008 * sz, 1.2 * sz, 0.016 * sz);
        g.save(); g.scale(sz, -sz); g.rotate(-bob); drawBoat(g, BOATS[type], 0.28 * fade, 0); g.restore();
        g.save(); g.scale(sz, sz); g.rotate(bob); drawBoat(g, BOATS[type], fade, 0.5); g.restore();
        g.restore();
      }
      g.globalAlpha = 1;
    }

    function sky(t, amp, mx, par, my) {
      const g = topCtx; g.save();
      const gr = g.createLinearGradient(0, 0, 0, yH); gr.addColorStop(0, '#020409'); gr.addColorStop(0.55, '#060d1c'); gr.addColorStop(1, '#0e2340');
      g.fillStyle = gr; g.fillRect(0, 0, W, yH);
      for (const s of stars) { const v = 0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p)); g.globalAlpha = v * 0.9 * clamp(amp * 1.4); g.fillStyle = '#e8f1ff'; g.fillRect(s.x, s.y, s.r, s.r); }
      g.globalAlpha = 1;
      paintAurora(t, amp, mx, my);
      g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.filter = `blur(${Math.round(4 * S + 3)}px)`; g.globalAlpha = 0.66; g.drawImage(aur, 0, 0, W, yH);
      g.filter = `blur(${Math.round(18 * S + 8)}px)`; g.globalAlpha = 0.3; g.drawImage(aur, 0, 0, W, yH);
      g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const hg = g.createLinearGradient(0, yH - 140 * S, 0, yH); hg.addColorStop(0, 'rgba(60,180,190,0)'); hg.addColorStop(1, `rgba(60,170,190,${0.16 * amp})`); g.fillStyle = hg; g.fillRect(0, yH - 140 * S, W, 140 * S);
      mount.forEach((m, i) => { g.drawImage(m, -100 + (par ? par[i] : 0), 0); });
      g.restore();
    }

    /* the aurora curtain behind the name: soft vertical rays hanging from a wavy edge that grows in and sways */
    function curtain(g, t, grow) {
      if (grow <= 0) return;
      const sc = wordScale, rays = FJ.curtain, N = rays.length;
      const pass = (blur, alpha) => {
        g.save(); g.filter = `blur(${blur}px)`;
        rays.forEach((r, i) => {
          const gk = smooth(0, 1, grow * 1.6 - (i / N) * 0.6); if (gk <= 0) return;
          const h = r.h * gk * (1 + 0.14 * Math.sin(t * 1.1 + i * 0.7)), by = r.by + Math.sin(t * 0.6 + i * 0.3) * 2.5;
          const gr = g.createLinearGradient(0, by, 0, by - h); gr.addColorStop(0, '#9dffd8'); gr.addColorStop(0.45, '#46e0b8'); gr.addColorStop(0.8, '#8d7bff'); gr.addColorStop(1, 'rgba(141,123,255,0)');
          g.globalAlpha = alpha * r.o; g.fillStyle = gr; g.fillRect(r.x, by - h, 5.4, h);
        });
        g.restore();
      };
      pass(5 * sc, 1); pass(1.6 * sc, 0.8);
      g.save(); g.filter = `blur(${1.6 * sc}px)`; g.globalAlpha = 0.75 * grow; g.strokeStyle = '#c4ffe9'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
      rays.forEach((r, i) => { const by = r.by + Math.sin(t * 0.6 + i * 0.3) * 2.5; if (i) g.lineTo(r.x + 2.7, by); else g.moveTo(r.x + 2.7, by); }); g.stroke(); g.restore();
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
    function drawBoat(g, B, alpha, rim) {
      g.globalAlpha = alpha; g.lineJoin = 'round';
      g.fillStyle = '#04080f'; g.strokeStyle = 'rgba(143,233,240,' + rim + ')'; g.lineWidth = 0.014;
      for (const p of B.solid) { g.fill(p); if (rim) g.stroke(p); }
      g.fillStyle = '#0a1424'; for (const p of B.sail) { g.fill(p); if (rim) g.stroke(p); }
      g.strokeStyle = '#0a1424'; g.lineWidth = 0.011; g.stroke(B.rig);
    }
    function windowScene(g, t, alpha) {
      if (alpha <= 0) return;
      const w = FJ.window, bl = 0.045 * w.r * wordScale;
      g.save(); g.globalAlpha = alpha; g.translate(w.cx, w.cy); g.scale(w.r, w.r); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.clip();
      const sk = g.createLinearGradient(0, -1, 0, 1); sk.addColorStop(0, '#2a2a86'); sk.addColorStop(0.5, '#1a5594'); sk.addColorStop(1, '#0f3a5c'); g.fillStyle = sk; g.fillRect(-1, -1, 2, 2);
      g.fillStyle = '#eaf3ff'; [[-.55, -.7], [.1, -.84], [.62, -.55], [-.2, -.5], [.85, -.2]].forEach(([x, y], i) => { g.globalAlpha = alpha * (0.5 + 0.4 * Math.sin(t * 1.5 + i * 2)); g.beginPath(); g.arc(x, y, 0.028, 0, TAU); g.fill(); }); g.globalAlpha = alpha;
      g.save(); g.filter = `blur(${bl}px)`;
      for (let i = 0; i < 11; i++) {
        const x = -0.9 + i * 0.18, h = (0.38 + 0.26 * Math.abs(Math.sin(i * 1.7))) * (1 + 0.18 * Math.sin(t * 1.3 + i)), by = -0.1 + 0.08 * Math.sin(i * 0.9 + t * 0.5);
        const gr = g.createLinearGradient(0, by, 0, by - h); gr.addColorStop(0, '#9dffd8'); gr.addColorStop(0.45, '#46e0b8'); gr.addColorStop(0.8, '#8d7bff'); gr.addColorStop(1, 'rgba(141,123,255,0)');
        g.globalAlpha = alpha * 0.92; g.fillStyle = gr; g.fillRect(x - 0.05, by - h, 0.1, h);
      }
      g.restore(); g.globalAlpha = alpha;
      const wt = g.createLinearGradient(0, 0.3, 0, 1.1); wt.addColorStop(0, '#1f6a86'); wt.addColorStop(1, '#06182a'); g.fillStyle = wt; g.fillRect(-1, 0.3, 2, 0.8);
      g.save(); g.translate(0, 0.6); g.scale(1, -1); g.globalAlpha = alpha * 0.5; g.fillStyle = '#16466a'; g.fill(WIN.ridge); g.fillStyle = '#050a16'; g.fill(WIN.l); g.fill(WIN.r); g.restore();
      g.save(); g.filter = `blur(${bl * 1.4}px)`; g.globalAlpha = alpha * 0.55; g.fillStyle = '#46e0b8'; g.beginPath(); g.ellipse(0, 0.52 + 0.015 * Math.sin(t * 2), 0.4, 0.07, 0, 0, TAU); g.fill(); g.restore();
      g.globalAlpha = alpha; g.fillStyle = '#16466a'; g.fill(WIN.ridge); g.fillStyle = '#050a16'; g.fill(WIN.l); g.fill(WIN.r);
      const bob = 0.008 * Math.sin(t * 1.6), sx = 0.03 + 0.02 * Math.sin(t * 0.4);
      g.save(); g.translate(sx, 0.3 - bob); g.scale(0.62, -0.62); drawBoat(g, BOATS[0], alpha * 0.3, 0); g.restore();
      g.save(); g.translate(sx, 0.3 + bob); g.scale(0.62, 0.62); drawBoat(g, BOATS[0], alpha, 0.7); g.restore();
      g.lineJoin = 'round'; g.lineWidth = 0.025; g.strokeStyle = 'rgba(111,198,214,.75)'; g.stroke(WIN.l); g.stroke(WIN.r);
      g.fillStyle = 'rgba(125,255,201,.5)'; g.fillRect(-1, 0.298, 2, 0.012);
      g.restore();
    }

    /** the name, drawn by a pen of light, plus the filaments, the spark and an optional glint */
    function drawWord(g, t, T, shine) {
      const sc = wordScale, live = T < 50;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      g.translate(wordX, wordBase - FJ.baseline * sc); g.scale(sc, sc);
      curtain(g, t, live ? smooth(T_Y - 0.2, T_Y + 1.6, T) : 1);
      const lg = g.createLinearGradient(0, 0, 0, 142); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.55, '#e3edff'); lg.addColorStop(1, '#9ff0d6');
      g.lineWidth = FJ.sw; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = lg;
      let pen = null;
      for (const s of STR) {
        const prog = live ? clamp((T - s.t0) / (s.t1 - s.t0)) : 1; if (prog <= 0) continue;
        const e = live ? easeIO(prog) * 0.35 + prog * 0.65 : 1;
        if (e >= 0.999) { g.setLineDash([]); g.stroke(s.p); } else { g.setLineDash([s.len, s.len + 2]); g.lineDashOffset = s.len * (1 - e); g.stroke(s.p); pen = s.el.getPointAtLength(s.len * e); }
      }
      g.setLineDash([]);
      windowScene(g, t, live ? smooth(STR.find((s) => s.ch === 'o').t1 - 0.05, STR.find((s) => s.ch === 'o').t1 + 0.5, T) : 1);
      if (pen) { const pg = g.createRadialGradient(pen.x, pen.y, 0, pen.x, pen.y, 22); pg.addColorStop(0, 'rgba(255,255,255,1)'); pg.addColorStop(0.25, 'rgba(170,255,226,0.75)'); pg.addColorStop(1, 'rgba(120,255,210,0)'); g.fillStyle = pg; g.fillRect(pen.x - 24, pen.y - 24, 48, 48); }
      if (shine > 0 && shine < 1) {
        g.globalCompositeOperation = 'source-atop'; const gx = lerp(-60, FJ.width + 60, shine); g.save(); g.translate(gx, 0); g.rotate(0.3);
        const gl = g.createLinearGradient(-30, 0, 30, 0); gl.addColorStop(0, 'rgba(120,255,215,0)'); gl.addColorStop(0.5, 'rgba(150,255,225,0.8)'); gl.addColorStop(1, 'rgba(120,255,215,0)');
        g.fillStyle = gl; g.fillRect(-30, -160, 60, 440); g.restore(); g.globalCompositeOperation = 'source-over';
      }
      const sk = live ? (T < T_J ? 0 : Math.min(1, (T - T_J) / 0.35) + 0.22 * Math.sin((T - T_J) * 10) * Math.exp(-(T - T_J) * 3)) : 1;
      if (sk > 0) {
        const sp = FJ.spark, br = 1 + 0.1 * Math.sin(t * 2.4);
        g.save(); g.translate(sp.cx, sp.cy); g.scale(sk * br, sk * br); g.shadowColor = 'rgba(160,255,225,0.9)'; g.shadowBlur = 14; g.fillStyle = '#e9fff8'; g.fill(SPARK); g.restore();
      }
      g.restore();
    }

    function render(t, o = {}) {
      const intro = o.intro, fade = o.fade == null ? 1 : o.fade, mx = o.mx;
      const T = intro == null ? 99 : intro;
      const amp = intro == null ? 1 : smooth(0.2, 2.2, T);
      sky(t, amp, mx, o.parallax || null, o.my);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#04070f'; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(top, 0, 0);
      const wg = ctx.createLinearGradient(0, yH, 0, H); wg.addColorStop(0, '#0b2036'); wg.addColorStop(1, '#03060d'); ctx.fillStyle = wg; ctx.fillRect(0, yH, W, H - yH);
      if (o.boats) boats(ctx, t);
      const shine = intro == null ? ((t * 0.12) % 4 < 1 ? (t * 0.12) % 4 : -1) : (T > 4.4 && T < 5.4 ? (T - 4.4) / 1.0 : -1);
      drawWord(wordCtx, t, T, shine);
      /* water: the sky and the name are mirrored row by row (1 px rows, smooth wave offsets), then softened once */
      const rh = H - yH; reflCtx.save(); reflCtx.clearRect(0, 0, W, rh); reflCtx.scale(1, -1); reflCtx.drawImage(top, 0, yH - rh, W, rh, 0, -rh, W, rh); reflCtx.restore();
      const reflAmt = intro == null ? 1 : smooth(1.8, 3.4, T), strip = Math.max(2, Math.round(3 * S)), wr = Math.min(rh, 118 * wordScale);
      for (let y = 0; y < rh; y += strip) {
        const dp = y / rh, off = Math.sin(y * 0.09 / S + t * 1.2) * (1.5 + dp * 9) * S + Math.sin(y * 0.031 / S - t * 0.7) * 3 * S + Math.sin(y * 0.27 / S + t * 2.3) * dp * 3 * S;
        ctx.globalAlpha = 0.5 * Math.pow(1 - dp, 1.15) * reflAmt; ctx.drawImage(refl, 0, y, W, strip, off, yH + y, W, strip);
      }
      for (let y = 0; y < wr; y += strip) {
        const dp = y / wr, off = Math.sin(y * 0.11 / S + t * 1.5) * (1 + dp * 10) * S + Math.sin(y * 0.37 / S - t * 2.1) * dp * 3 * S;
        ctx.globalAlpha = 0.4 * Math.pow(1 - dp, 1.25) * reflAmt; ctx.drawImage(wordC, 0, yH - y - strip, W, strip, off, yH + y, W, strip);
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.fillStyle = '#bfffee';
      for (let i = 0; i < 18; i++) { const ph = i * 2.399, yy = yH + (((i * 47) % 100) / 100) * rh * 0.55 + 5 * S, cx = W * (0.5 + 0.34 * Math.sin(ph * 3.1 + t * 0.06)), w = (50 + 90 * (((i * 13) % 7) / 7)) * S; ctx.globalAlpha = (0.04 + 0.07 * (0.5 + 0.5 * Math.sin(t * 0.8 + ph))) * reflAmt * (1 - (yy - yH) / rh); ctx.fillRect(cx - w / 2, yy, w, Math.max(1, 1.2 * S)); }
      ctx.restore();
      const hl = ctx.createLinearGradient(0, 0, W, 0); hl.addColorStop(0, 'rgba(90,220,200,0)'); hl.addColorStop(0.5, `rgba(120,230,215,${0.3 * amp})`); hl.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = hl; ctx.fillRect(0, yH - 0.5, W, Math.max(1, S * 1.2));
      glowCtx.clearRect(0, 0, glowC.width, glowC.height); glowCtx.drawImage(wordC, 0, 0, glowC.width, glowC.height);
      ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${Math.round(10 * S + 4)}px)`; ctx.globalAlpha = 0.36 * smooth(0.9, 2.0, T); ctx.drawImage(glowC, 0, 0, W, H); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(wordC, 0, 0);
      const gk = intro == null ? 1 : smooth(3.2, 4.0, T);
      if (gk > 0 && o.games !== false) {
        const ww = FJ.width * wordScale, gs = (ww * 0.3) / FJ.games.width, gw = FJ.games.width * gs, gx = wordX + (ww - gw) / 2, gy = layout === 'splash' ? yH + H * 0.125 : yH + H * 0.115;
        ctx.save(); ctx.translate(gx, gy + (1 - gk) * 10 * S); ctx.scale(gs, gs); ctx.globalAlpha = gk * 0.92; ctx.lineWidth = FJ.games.stroke; ctx.strokeStyle = '#b9c8dc'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(GAMES); ctx.restore();
      }
      const vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }

    return { resize, render, fjordName: FJORDS[fjordIx].name, get size() { return [W, H]; }, get yH() { return yH; }, get word() { return { x: wordX, base: wordBase, scale: wordScale }; } };
  }

  window.FjordlysArt = { create, DURATION: 6, FJORD_COUNT: FJORDS.length, FJORD_NAMES: FJORDS.map((f) => f.name) };
})();
