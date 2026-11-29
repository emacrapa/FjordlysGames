/* Fjordlys Games — brand renderer (canvas 2D, no dependencies).
   One source for: the website hero, the animated boot splash (video), and the still images (OG, banners).
   Needs lettering.js (window.FJ) loaded first.   Usage:
     const art = FjordlysArt.create(canvas, { layout: 'splash' | 'hero' });
     art.resize(w, h);  art.render(t, { intro: seconds-since-start | null, mx: 0..1, fade: 0..1 });
   Intro timeline (seconds): sky + aurora fade in 0–2.2, the light pen writes the name 0.9–3.0, rays rise out of the fjord (y) ~2.4–3.6,
   reflection 1.8–3.4, GAMES 3.2–4.0, one glint 4.2–5.2. */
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
  const ramp = (R, f, o) => { f = clamp(f) * (R.length - 1); const i = Math.min(R.length - 2, f | 0), u = f - i, a = R[i], b = R[i + 1]; o[0] = a[0] + (b[0] - a[0]) * u; o[1] = a[1] + (b[1] - a[1]) * u; o[2] = a[2] + (b[2] - a[2]) * u; };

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

  function create(canvas, { layout = 'hero', seed = 11 } = {}) {
    const ctx = canvas.getContext('2d', { alpha: false });
    let W = 0, H = 0, yH = 0, S = 1, wordX = 0, wordBase = 0, wordScale = 1;
    let aur, aurCtx, aurImg, AW = 0, AH = 0, stars = [], mount = [], top, topCtx, refl, reflCtx, wordC, wordCtx, glowC, glowCtx;
    const col = [0, 0, 0];

    /* faceted mountains: peaks are split into two lit/shaded faces with a few extra facets, plus a rim light and snow */
    function mountains() {
      const out = [];
      const defs = [
        { n: 12, hmin: 0.07, hmax: 0.32, faces: ['#132a49', '#0e213b'], rim: [60, 150, 170, 0.5], snow: 0.55, depth: 0 },
        { n: 8, hmin: 0.05, hmax: 0.38, faces: ['#0c1b33', '#091528'], rim: [50, 140, 160, 0.4], snow: 0.3, depth: 1 },
        { n: 5, hmin: -0.08, hmax: 0.44, faces: ['#060c19', '#04080f'], rim: [40, 120, 150, 0.35], snow: 0, depth: 2 },
      ];
      for (const d of defs) {
        const r = rng(seed * 7 + d.depth * 131), c = document.createElement('canvas'); c.width = W; c.height = Math.ceil(yH) + 2;
        const g = c.getContext('2d'); const pk = [];
        for (let i = 0; i < d.n; i++) {
          const px = ((i + 0.15 + r() * 0.7) / d.n) * W, u = Math.abs(px / W - 0.5) * 2;
          const env = 0.28 + 0.72 * Math.pow(u, 1.25);
          const h = H * (d.hmin + (d.hmax - d.hmin) * env) * (0.75 + 0.4 * r());
          if (h > 4) pk.push({ x: px, y: yH - h });
        }
        const pts = [{ x: -10, y: yH - (pk[0] ? yH - pk[0].y : 0) * 0.45, v: true }];
        pk.forEach((p, i) => { pts.push({ ...p, peak: true }); const nx = pk[i + 1]; pts.push({ x: nx ? (p.x + nx.x) / 2 + (r() - 0.5) * 20 : W + 10, y: nx ? yH - Math.min(yH - p.y, yH - nx.y) * (0.25 + 0.2 * r()) : yH - (yH - p.y) * 0.45, v: true }); });
        for (let i = 1; i < pts.length - 1; i++) {
          const P = pts[i]; if (!P.peak) continue;
          const A = pts[i - 1], B = pts[i + 1], cx = P.x + (r() - 0.5) * (B.x - A.x) * 0.25;
          const face = (poly, fill, k) => { g.beginPath(); poly.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); if (k) { g.fillStyle = `rgba(${k > 0 ? '120,200,210' : '0,0,0'},${Math.abs(k)})`; g.fill(); } };
          const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
          const faceSplit = (v0, v1, v2, v3, base) => { const m1 = mid(v0, v1, 0.5 + (r() - 0.5) * 0.3), m2 = mid(v3, v2, 0.5 + (r() - 0.5) * 0.3); face([v0, v1, m1], base, 0); face([v0, m1, m2, v3], base, (r() - 0.5) * 0.14); face([m1, v1, v2, m2], base, (r() - 0.5) * 0.16); };
          faceSplit([A.x, A.y], [P.x, P.y], [cx, yH], [A.x, yH], d.faces[1]);
          faceSplit([B.x, B.y], [P.x, P.y], [cx, yH], [B.x, yH], d.faces[0]);
          if (d.snow && (yH - P.y) > H * 0.12) {
            const sh = (yH - P.y) * (0.2 + 0.1 * r()), L = [P.x - sh * 0.55, P.y + sh], R = [P.x + sh * 0.6, P.y + sh * 0.95];
            g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(L[0], L[1]); g.lineTo(lerp(L[0], P.x, 0.45), P.y + sh * 0.55); g.lineTo(P.x - sh * 0.05, P.y + sh * 0.85); g.lineTo(lerp(R[0], P.x, 0.4), P.y + sh * 0.5); g.lineTo(R[0], R[1]); g.closePath();
            g.fillStyle = `rgba(214,244,238,${d.snow})`; g.fill();
          }
        }
        g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.lineWidth = Math.max(1, S * 1.4); g.strokeStyle = `rgba(${d.rim[0]},${d.rim[1]},${d.rim[2]},${d.rim[3]})`; g.stroke();
        out.push(c);
      }
      return out;
    }

    function resize(w, h) {
      W = canvas.width = Math.round(w); H = canvas.height = Math.round(h); S = H / 1080;
      yH = H * (layout === 'splash' ? 0.79 : 0.78);
      const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return [c, c.getContext('2d')]; };
      AW = Math.ceil(W / 6); AH = Math.ceil(yH / 6); [aur, aurCtx] = mk(AW, AH); aurImg = aurCtx.createImageData(AW, AH);
      [top, topCtx] = mk(W, Math.ceil(yH)); [refl, reflCtx] = mk(W, Math.ceil(H - yH)); [wordC, wordCtx] = mk(W, H); [glowC, glowCtx] = mk(Math.ceil(W / 4), Math.ceil(H / 4));
      const r = rng(seed); stars = Array.from({ length: Math.round((W * yH) / 5200) }, () => ({ x: r() * W, y: r() * yH * 0.85, r: (0.4 + r() * 1.1) * Math.max(0.8, S), p: r() * TAU, s: 0.4 + r() * 1.6 }));
      mount = mountains();
      const ww = layout === 'splash' ? W * 0.5 : Math.min(W * (W < 700 ? 0.84 : 0.56), 900, H * 1.2);
      wordScale = ww / FJ.width; wordX = (W - ww) / 2; wordBase = yH - 6 * S;
    }

    function paintAurora(t, amp, mx) {
      const d = aurImg.data, c = col;
      const curtains = [
        { y0: 0.40, a: 0.22, w1: 5.3, w2: 11.7, L: 0.52, v: 1, R: RAMP, ph: 0 },
        { y0: 0.27, a: 0.2, w1: 4.1, w2: 9.3, L: 0.40, v: 0.9, R: VIOL, ph: 2.3 },
        { y0: 0.52, a: 0.18, w1: 6.2, w2: 13.1, L: 0.36, v: 0.7, R: RAMP, ph: 4.1 },
      ];
      for (let j = 0; j < AH; j++) {
        const y = j / AH;
        for (let i = 0; i < AW; i++) {
          const x = i / AW; let r = 0, g = 0, b = 0, a = 0;
          for (const k of curtains) {
            const yc = k.y0 + k.a * Math.sin(x * k.w1 + t * 0.21 + k.ph) * 0.5 + k.a * 0.35 * Math.sin(x * k.w2 - t * 0.33 + k.ph * 2);
            const L = k.L * (0.8 + 0.3 * Math.sin(x * 7 + t * 0.25 + k.ph));
            const rays = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(x * 95 + 2.4 * Math.sin(x * 6.5 + t * 0.35 + k.ph) + t * 0.45));
            let v = 0, s = 0;
            if (y <= yc) { s = (yc - y) / L; if (s < 1) v = Math.pow(1 - s, 1.5) * (0.3 + 0.7 * rays); } else { const q = (y - yc) * 26; if (q < 4) v = Math.exp(-q * 1.5) * 0.5; }
            if (mx != null) v *= 1 + 0.55 * Math.exp(-Math.pow((x - mx) / 0.18, 2));
            v *= k.v * amp;
            if (v > 0.004) { ramp(k.R, s * 1.05, c); r += c[0] * v; g += c[1] * v; b += c[2] * v; a += v; }
          }
          const o = (j * AW + i) * 4, m = a > 0 ? 1 / Math.max(1, a) : 0;
          d[o] = Math.min(255, r * m); d[o + 1] = Math.min(255, g * m); d[o + 2] = Math.min(255, b * m); d[o + 3] = Math.min(255, clamp(a * 0.85) * 255);
        }
      }
      aurCtx.putImageData(aurImg, 0, 0);
    }

    function sky(t, amp, mx, par) {
      const g = topCtx; g.save();
      const gr = g.createLinearGradient(0, 0, 0, yH); gr.addColorStop(0, '#020409'); gr.addColorStop(0.55, '#060d1c'); gr.addColorStop(1, '#0e2340');
      g.fillStyle = gr; g.fillRect(0, 0, W, yH);
      for (const s of stars) { const v = 0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p)); g.globalAlpha = v * 0.9 * clamp(amp * 1.4); g.fillStyle = '#e8f1ff'; g.fillRect(s.x, s.y, s.r, s.r); }
      g.globalAlpha = 1;
      paintAurora(t, amp, mx);
      g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.filter = `blur(${Math.round(5 * S + 2)}px)`; g.globalAlpha = 0.85; g.drawImage(aur, 0, 0, W, yH);
      g.filter = 'none'; g.globalAlpha = 0.28; g.drawImage(aur, 0, 0, W, yH);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const hg = g.createLinearGradient(0, yH - 140 * S, 0, yH); hg.addColorStop(0, 'rgba(60,180,190,0)'); hg.addColorStop(1, `rgba(60,170,190,${0.16 * amp})`); g.fillStyle = hg; g.fillRect(0, yH - 140 * S, W, 140 * S);
      mount.forEach((m, i) => { g.drawImage(m, par ? par[i] : 0, 0); });
      g.restore();
    }

    /* aurora rays rising out of the fjord of the "y": same geometry as tools/lettering.mjs, animated */
    function rays(g, t, grow) {
      if (grow <= 0) return;
      const cx = FJ.cx, top = FJ.curtain.top, bot = FJ.curtain.bottom;
      const gr = g.createLinearGradient(0, bot, 0, top); gr.addColorStop(0, '#8dffd0'); gr.addColorStop(0.4, '#4fdcc4'); gr.addColorStop(0.75, '#7f86ff'); gr.addColorStop(1, 'rgba(169,139,255,0.2)');
      const glow = g.createRadialGradient(cx, bot, 0, cx, bot, 46); glow.addColorStop(0, `rgba(120,255,210,${0.55 * grow})`); glow.addColorStop(1, 'rgba(120,255,210,0)');
      g.fillStyle = glow; g.fillRect(cx - 50, bot - 50, 100, 100);
      g.save(); g.translate(cx, 20); g.scale(0.42, 1); const col2 = g.createRadialGradient(0, 0, 0, 0, 0, 90); col2.addColorStop(0, `rgba(125,255,215,${0.32 * grow})`); col2.addColorStop(0.6, `rgba(140,150,255,${0.12 * grow})`); col2.addColorStop(1, 'rgba(140,150,255,0)'); g.fillStyle = col2; g.fillRect(-100, -100, 200, 200); g.restore();
      FJ.rays.forEach(([deg, Hh, bw, ph], k) => {
        const gk = smooth(0, 1, grow * 1.5 - k * 0.1); if (gk <= 0) return;
        const a0 = (deg * Math.PI) / 180, N = 18, L = [], R = [], hh = Hh * gk * (1 + 0.04 * Math.sin(t * 1.7 + ph));
        for (let j = 0; j <= N; j++) {
          const u = j / N, sway = Math.sin(u * 2.2 + ph + t * 0.9) * 4.5 * u;
          const x = cx + Math.sin(a0) * hh * u * 0.55 + sway, y = 88 - Math.cos(a0) * hh * u, w = (bw / 2) * Math.pow(1 - u, 0.85) + 0.3;
          L.push([x - w, y]); R.push([x + w, y]);
        }
        g.beginPath(); L.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); R.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath();
        g.globalAlpha = 0.82; g.fillStyle = gr; g.fill();
      });
      g.globalAlpha = 1;
    }

    /** the name, drawn by a pen of light, plus rays, spark and an optional glint */
    function drawWord(g, t, T, shine) {
      const sc = wordScale, live = T < 50;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      g.translate(wordX, wordBase - FJ.baseline * sc); g.scale(sc, sc);
      rays(g, t, live ? smooth(T_Y - 0.25, T_Y + 1.1, T) : 1);
      g.lineWidth = FJ.sw; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#f4f7fa';
      let pen = null;
      for (const s of STR) {
        const prog = live ? clamp((T - s.t0) / (s.t1 - s.t0)) : 1; if (prog <= 0) continue;
        const e = live ? easeIO(prog) * 0.35 + prog * 0.65 : 1;
        if (e >= 0.999) { g.setLineDash([]); g.stroke(s.p); } else { g.setLineDash([s.len, s.len + 2]); g.lineDashOffset = s.len * (1 - e); g.stroke(s.p); pen = s.el.getPointAtLength(s.len * e); }
      }
      g.setLineDash([]);
      if (pen) { const pg = g.createRadialGradient(pen.x, pen.y, 0, pen.x, pen.y, 22); pg.addColorStop(0, 'rgba(255,255,255,1)'); pg.addColorStop(0.25, 'rgba(170,255,226,0.75)'); pg.addColorStop(1, 'rgba(120,255,210,0)'); g.fillStyle = pg; g.fillRect(pen.x - 24, pen.y - 24, 48, 48); }
      // glint: a soft band that crosses the letters once
      if (shine > 0 && shine < 1) {
        g.globalCompositeOperation = 'source-atop'; const gx = lerp(-60, FJ.width + 60, shine); g.save(); g.translate(gx, 0); g.rotate(0.3);
        const gl = g.createLinearGradient(-30, 0, 30, 0); gl.addColorStop(0, 'rgba(120,255,215,0)'); gl.addColorStop(0.5, 'rgba(150,255,225,0.85)'); gl.addColorStop(1, 'rgba(120,255,215,0)');
        g.fillStyle = gl; g.fillRect(-30, -160, 60, 440); g.restore(); g.globalCompositeOperation = 'source-over';
      }
      // spark over the j
      const sk = live ? (T < T_J ? 0 : Math.min(1, (T - T_J) / 0.35) + 0.22 * Math.sin((T - T_J) * 10) * Math.exp(-(T - T_J) * 3)) : 1;
      if (sk > 0) {
        const sp = FJ.spark, br = 1 + 0.12 * Math.sin(t * 2.4);
        g.save(); g.translate(sp.cx, sp.cy); g.scale(sk * br, sk * br); g.shadowColor = 'rgba(160,255,225,0.9)'; g.shadowBlur = 16; g.fillStyle = '#e9fff8'; g.fill(SPARK);
        g.shadowBlur = 0; g.fillStyle = 'rgba(180,255,235,0.55)'; g.fillRect(-sp.r * 2.3, -0.6, sp.r * 4.6, 1.2); g.restore();
      }
      g.restore();
    }

    function render(t, o = {}) {
      const intro = o.intro, fade = o.fade == null ? 1 : o.fade, mx = o.mx;
      const T = intro == null ? 99 : intro;
      const amp = intro == null ? 1 : smooth(0.2, 2.2, T);
      sky(t, amp, mx, o.parallax || null);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#04070f'; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(top, 0, 0);
      const wg = ctx.createLinearGradient(0, yH, 0, H); wg.addColorStop(0, '#0b2036'); wg.addColorStop(1, '#03060d'); ctx.fillStyle = wg; ctx.fillRect(0, yH, W, H - yH);
      const shine = intro == null ? ((t * 0.12) % 4 < 1 ? (t * 0.12) % 4 : -1) : (T > 4.2 && T < 5.2 ? (T - 4.2) / 1.0 : -1);
      drawWord(wordCtx, t, T, shine);
      // reflections with ripples
      const rh = H - yH; reflCtx.save(); reflCtx.clearRect(0, 0, W, rh); reflCtx.scale(1, -1); reflCtx.drawImage(top, 0, yH - rh, W, rh, 0, -rh, W, rh); reflCtx.restore();
      const reflAmt = intro == null ? 1 : smooth(1.8, 3.4, T), strip = Math.max(2, Math.round(3 * S));
      for (let y = 0; y < rh; y += strip) {
        const dp = y / rh, off = Math.sin(y * 0.09 / S + t * 1.2) * (1.5 + dp * 9) * S + Math.sin(y * 0.031 / S - t * 0.7) * 3 * S;
        ctx.globalAlpha = 0.5 * Math.pow(1 - dp, 1.15) * reflAmt; ctx.drawImage(refl, 0, y, W, strip, off, yH + y, W, strip);
      }
      const wr = Math.min(rh, 88 * wordScale);
      for (let y = 0; y < wr; y += strip) {
        const dp = y / wr, off = Math.sin(y * 0.11 / S + t * 1.5) * (1 + dp * 10) * S;
        ctx.globalAlpha = 0.34 * Math.pow(1 - dp, 1.3) * reflAmt; ctx.drawImage(wordC, 0, yH - y - strip, W, strip, off, yH + y, W, strip);
      }
      ctx.globalAlpha = 1;
      const hl = ctx.createLinearGradient(0, 0, W, 0); hl.addColorStop(0, 'rgba(90,220,200,0)'); hl.addColorStop(0.5, `rgba(120,230,215,${0.35 * amp})`); hl.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = hl; ctx.fillRect(0, yH - 0.5, W, Math.max(1, S * 1.2));
      glowCtx.clearRect(0, 0, glowC.width, glowC.height); glowCtx.drawImage(wordC, 0, 0, glowC.width, glowC.height);
      ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${Math.round(10 * S + 4)}px)`; ctx.globalAlpha = 0.55 * smooth(0.9, 2.0, T); ctx.drawImage(glowC, 0, 0, W, H); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(wordC, 0, 0);
      const gk = intro == null ? 1 : smooth(3.2, 4.0, T);
      if (gk > 0 && o.games !== false) {
        const ww = FJ.width * wordScale, gs = (ww * 0.3) / FJ.games.width, gw = FJ.games.width * gs, gx = wordX + (ww - gw) / 2, gy = layout === 'splash' ? yH + H * 0.125 : yH + H * 0.115;
        ctx.save(); ctx.translate(gx, gy + (1 - gk) * 10 * S); ctx.scale(gs, gs); ctx.globalAlpha = gk * 0.92; ctx.lineWidth = FJ.games.stroke; ctx.strokeStyle = '#b9c8dc'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(GAMES); ctx.restore();
      }
      const vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }

    return { resize, render, get size() { return [W, H]; }, get yH() { return yH; }, get word() { return { x: wordX, base: wordBase, scale: wordScale }; } };
  }

  window.FjordlysArt = { create, DURATION: 6 };
})();
