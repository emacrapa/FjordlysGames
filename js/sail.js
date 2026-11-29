/* Sail — a longship that follows your light along fjords that are made up as you go.
   No goal, no score. Move the light (mouse, finger, or ← → on the keyboard) and the boat goes where it points; leave it alone and the light drifts ahead on its own. */
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
const noise = (seed) => (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i * 374761393 + seed), hash((i + 1) * 374761393 + seed), u); };

/* kinds of shore the generator mixes: rounded fells, flat-topped plateaus, jagged alps, low hills */
const KINDS = [
  { base: 0.2, amp: 0.2, plat: 1.0, ridge: 0.0, snow: 0.12 },
  { base: 0.26, amp: 0.22, plat: 0.45, ridge: 0.0, snow: 0.0 },
  { base: 0.22, amp: 0.3, plat: 1.25, ridge: 0.85, snow: 0.6 },
  { base: 0.1, amp: 0.12, plat: 1.0, ridge: 0.0, snow: 0.04 },
];
const PRE = ['Vest', 'Aust', 'Nord', 'Sør', 'Troll', 'Hav', 'Storm', 'Ljos', 'Skjer', 'Fjell', 'Brat', 'Rau', 'Sunn', 'Hjor', 'Mørk', 'Ulv'];
const SUF = ['fjord', 'fjord', 'sund', 'vik'];
const SEC = 2600;   // pixels per stretch of fjord

export function initSail({ canvas, nameEl, hintEl }) {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seed = (Math.random() * 1e9) | 0;
  const nz = [0, 1, 2].map((l) => noise(seed + l * 7919));
  const sh = window.FJ && window.FJ.window && window.FJ.window.ship;
  const SHIP = sh ? { hull: new Path2D(sh.hull), mast: new Path2D(sh.mast), yard: new Path2D(sh.yard), sail: new Path2D(sh.sail), rig: new Path2D(sh.rig) } : null;
  const SPARK = (() => { const r = 1, a = 0.2; return new Path2D(`M0 ${-r}L${a} ${-a}L${r} 0L${a} ${a}L0 ${r}L${-a} ${a}L${-r} 0L${-a} ${-a}Z`); })();

  let W = 0, H = 0, yH = 0, dpr = 1, S = 1, topC, topX, stars = [];
  let cam = 0, v = 0, face = 1, faceAnim = 1, t = 0, last = performance.now(), visible = false, idle = 4, lx = 0, ly = 0, secIx = -99, wakeT = 0;
  const wake = [];
  const kindAt = (i) => KINDS[(hash(i * 31 + seed) * KINDS.length) | 0];
  const nameAt = (i) => PRE[(hash(i * 17 + seed + 5) * PRE.length) | 0] + SUF[(hash(i * 13 + seed + 9) * SUF.length) | 0];
  const mixAt = (wx) => { const s = wx / SEC, i = Math.floor(s), f = s - i, a = kindAt(i), b = kindAt(i + 1), k = smooth(0.78, 1, f); const o = {}; for (const key in a) o[key] = lerp(a[key], b[key], k); return o; };
  const fbm = (n, x) => { let s = 0, a = 1, nn = 0, f = 1; for (let o = 0; o < 4; o++) { s += a * n(x * f + o * 5.7); nn += a; a *= 0.5; f *= 2.1; } return s / nn; };
  const height = (layer, wx) => {
    const m = mixAt(wx), fr = [0.0016, 0.0028, 0.0046][layer], sc = [0.72, 1, 1.12][layer];
    const s = fbm(nz[layer], wx * fr + layer * 40), rg = 1 - Math.abs(2 * s - 1), s2 = lerp(s, rg, m.ridge);
    return H * (m.base + m.amp * Math.pow(clamp((s2 - 0.28) * 1.7), m.plat)) * sc * [0.9, 1, 1][layer];
  };

  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = Math.max(320, Math.round(r.width)); H = Math.max(240, Math.round(r.height)); S = H / 480;
    canvas.width = W * dpr; canvas.height = H * dpr; yH = H * 0.7;
    topC = document.createElement('canvas'); topC.width = W; topC.height = Math.ceil(yH); topX = topC.getContext('2d');
    stars = Array.from({ length: 70 }, (_, i) => ({ x: hash(i + seed) * W, y: hash(i * 3 + seed) * yH * 0.8, r: 0.5 + hash(i * 7 + seed) * 1.1, p: hash(i * 5 + seed) * TAU, s: 0.5 + hash(i * 11) * 1.5 }));
    lx = W * 0.7; ly = H * 0.42;
  }

  /* sky: stars and a soft aurora that leans toward the light; then three shores; all in the top canvas so the water can mirror it */
  function drawTop() {
    const g = topX; g.setTransform(1, 0, 0, 1, 0, 0);
    const sk = g.createLinearGradient(0, 0, 0, yH); sk.addColorStop(0, '#020409'); sk.addColorStop(0.55, '#060d1c'); sk.addColorStop(1, '#0e2340'); g.fillStyle = sk; g.fillRect(0, 0, W, yH);
    g.fillStyle = '#e8f1ff'; for (const s of stars) { g.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * s.s + s.p)); g.fillRect(((s.x - cam * 0.01) % W + W) % W, s.y, s.r, s.r); } g.globalAlpha = 1;
    // aurora: a drape and fine stripes, brighter near the light
    const ph = t * 0.12 + cam * 0.0004, pts = [];
    for (let x = -10; x <= W + 10; x += 6) {
      const by = yH * 0.52 + 26 * S * Math.sin(x * 0.006 + 1 + ph) + 12 * S * Math.sin(x * 0.014 + 2 + ph * 1.3);
      const boost = 1 + 0.7 * Math.exp(-Math.pow((x - lx) / (W * 0.2), 2)) * Math.exp(-Math.pow((ly - by) / (H * 0.45), 2));
      const h = (70 + 80 * (0.5 + 0.5 * Math.sin(x * 0.004 + 0.4 + ph * 0.8)) * (0.72 + 0.28 * Math.sin(x * 0.011 + 2 + ph))) * S * boost;
      pts.push([x, by, h, boost]);
    }
    const gr = g.createLinearGradient(0, yH * 0.6, 0, yH * 0.05); gr.addColorStop(0, '#9dffd8'); gr.addColorStop(0.45, '#46e0b8'); gr.addColorStop(0.8, '#8d7bff'); gr.addColorStop(1, 'rgba(141,123,255,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${12 * S}px)`; g.globalAlpha = 0.55; g.fillStyle = gr; g.beginPath(); pts.forEach(([x, by, h], i) => (i ? g.lineTo(x, by - h) : g.moveTo(x, by - h))); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${S}px)`; g.fillStyle = gr; for (let x = 0; x < W; x += 4) { const i = Math.min(pts.length - 1, Math.round((x + 10) / 6)), [, by, h, b] = pts[i]; g.globalAlpha = (0.04 + 0.1 * Math.abs(Math.sin(x * 0.9) * Math.cos(x * 0.21))) * 2.4 * b * 0.6; g.fillRect(x, by - h, 1.5, h); } g.restore();
    // shores: far, middle, near (parallax)
    const L = [{ k: 0.25, top: '#1b3b5e', bot: '#0d2038', mist: 0.5 }, { k: 0.5, top: '#102743', bot: '#08121f', mist: 0.3 }, { k: 0.85, top: '#060d19', bot: '#03060d', mist: 0.1 }];
    L.forEach((d, li) => {
      const ox = cam * d.k, ys = []; let minY = yH;
      for (let x = 0; x <= W + 4; x += 3) { const y = yH - height(li, x + ox); ys.push(y); if (y < minY) minY = y; }
      g.beginPath(); g.moveTo(0, yH + 2); ys.forEach((y, i) => g.lineTo(i * 3, y)); g.lineTo(W + 4, yH + 2); g.closePath();
      const f = g.createLinearGradient(0, minY, 0, yH); f.addColorStop(0, d.top); f.addColorStop(1, d.bot); g.fillStyle = f; g.fill();
      g.save(); g.clip(); const ms = g.createLinearGradient(0, yH - H * 0.16, 0, yH); ms.addColorStop(0, 'rgba(24,58,92,0)'); ms.addColorStop(1, `rgba(28,70,104,${d.mist})`); g.fillStyle = ms; g.fillRect(0, yH - H * 0.16, W, H * 0.16);
      const lit = g.createLinearGradient(0, minY, 0, minY + (yH - minY) * 0.5); lit.addColorStop(0, `rgba(150,235,225,${0.16 - li * 0.04})`); lit.addColorStop(1, 'rgba(150,235,225,0)'); g.fillStyle = lit; g.fillRect(0, 0, W, yH);
      // snow where the generator says so
      const sn = mixAt(ox + W / 2).snow;
      if (sn > 0.03 && li < 2) { g.beginPath(); ys.forEach((y, i) => (i ? g.lineTo(i * 3, y) : g.moveTo(0, y))); for (let i = ys.length - 1; i >= 0; i--) { const hg = yH - ys[i], dep = Math.max(0, hg - H * 0.14) * sn * (0.12 + 0.2 * nz[li](i * 0.12)); g.lineTo(i * 3, ys[i] + dep); } g.closePath(); g.fillStyle = `rgba(214,232,246,${0.12 + 0.22 * sn})`; g.fill(); }
      g.restore();
      g.beginPath(); ys.forEach((y, i) => (i ? g.lineTo(i * 3, y) : g.moveTo(0, y))); g.lineWidth = Math.max(1, S * 1.2); g.strokeStyle = `rgba(140,225,225,${0.14 + (2 - li) * 0.05})`; g.stroke();
    });
  }

  function drawBoat(g, a) {
    if (!SHIP) return;
    g.globalAlpha = a; g.fillStyle = '#03060b'; g.fill(SHIP.hull); g.fill(SHIP.mast); g.fill(SHIP.yard);
    g.fillStyle = '#12203a'; g.fill(SHIP.sail); g.strokeStyle = '#0a1424'; g.lineWidth = 0.011; g.stroke(SHIP.rig);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    t += dt; idle += dt;
    const bx = W * 0.42, sz = H * 0.26;
    if (idle > 4.5 && !reduce) { lx = lerp(lx, bx + face * W * 0.3 + Math.sin(t * 0.3) * W * 0.04, dt * 0.8); ly = lerp(ly, H * 0.42 + Math.sin(t * 0.5) * H * 0.06, dt * 0.8); }
    const dx = lx - bx, vt = Math.abs(dx) < 34 ? 0 : clamp(dx * 0.6, -170, 170) * (reduce ? 0.5 : 1);
    v += (vt - v) * Math.min(1, dt * 1.3); cam += v * dt;
    if (Math.abs(dx) > 34) face = Math.sign(dx); faceAnim += (face - faceAnim) * Math.min(1, dt * 3);
    const ix = Math.floor((cam + bx) / SEC); if (ix !== secIx) { secIx = ix; nameEl.textContent = nameAt(ix); nameEl.classList.remove('show'); void nameEl.offsetWidth; nameEl.classList.add('show'); }
    wakeT -= dt; if (Math.abs(v) > 10 && wakeT <= 0) { wakeT = 0.07; wake.push({ x: bx - faceAnim * sz * 0.55, life: 1 }); }
    for (const w of wake) { w.x -= v * dt; w.life -= dt * 0.35; } while (wake.length && wake[0].life <= 0) wake.shift();

    drawTop();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(topC, 0, 0);
    const wg = ctx.createLinearGradient(0, yH, 0, H); wg.addColorStop(0, '#0b2036'); wg.addColorStop(1, '#03060d'); ctx.fillStyle = wg; ctx.fillRect(0, yH, W, H - yH);
    // the water mirrors the sky and the shores, with lively ripples
    const rh = H - yH, strip = Math.max(2, Math.round(3 * S));
    for (let y = 0; y < rh; y += strip) { const dp = y / rh, off = Math.sin(y * 0.09 / S + t * 1.2) * (1.5 + dp * 8) * S + Math.sin(y * 0.031 / S - t * 0.7) * 3 * S; ctx.globalAlpha = 0.5 * Math.pow(1 - dp, 1.15); ctx.save(); ctx.translate(0, yH + y + strip); ctx.scale(1, -1); ctx.drawImage(topC, 0, yH - y - strip, W, strip, off, 0, W, strip); ctx.restore(); }
    ctx.globalAlpha = 1;
    // the light's path on the water
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let y = 0; y < rh; y += 4 * S) { const dp = y / rh, jit = Math.sin(y * 0.4 + t * 2.4) * 10 * S * (0.3 + dp), w = (18 + 70 * dp) * S * (0.6 + 0.4 * Math.sin(y * 0.7 + t * 3)); ctx.globalAlpha = 0.22 * (1 - dp * 0.75); ctx.fillStyle = '#bfffee'; ctx.fillRect(lx + jit - w / 2, yH + y, w, Math.max(1, 1.4 * S)); }
    ctx.restore(); ctx.globalAlpha = 1;
    // wake
    for (const w of wake) { ctx.globalAlpha = 0.28 * w.life; ctx.fillStyle = '#c4ffe9'; ctx.beginPath(); ctx.ellipse(w.x, yH + H * 0.072, (6 + (1 - w.life) * 40) * S, 1.1 * S, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    // the boat: a glow of reflected aurora behind it so the dark shape reads, then the hull, then its mirror
    const by = yH + H * 0.07, bob = Math.sin(t * 1.1) * 0.012 + v * 0.00005;
    ctx.save(); ctx.translate(bx, by); ctx.globalAlpha = 0.5; const gl = ctx.createRadialGradient(0, -sz * 0.22, 0, 0, -sz * 0.22, sz * 1.15); gl.addColorStop(0, 'rgba(110,235,215,0.3)'); gl.addColorStop(1, 'rgba(110,200,225,0)'); ctx.fillStyle = gl; ctx.fillRect(-sz * 1.3, -sz * 1.4, sz * 2.6, sz * 1.9);
    ctx.save(); ctx.scale(sz * faceAnim, -sz); ctx.rotate(-bob); drawBoat(ctx, 0.3); ctx.restore();
    ctx.save(); ctx.scale(sz * faceAnim, sz); ctx.rotate(bob * faceAnim); drawBoat(ctx, 1); ctx.restore(); ctx.restore(); ctx.globalAlpha = 1;
    // the light: a glow and a cross star, like the spark on the j
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 150 * S); lg.addColorStop(0, 'rgba(190,255,235,0.55)'); lg.addColorStop(0.25, 'rgba(120,230,215,0.18)'); lg.addColorStop(1, 'rgba(120,230,215,0)'); ctx.fillStyle = lg; ctx.fillRect(lx - 160 * S, ly - 160 * S, 320 * S, 320 * S); ctx.restore();
    ctx.save(); ctx.translate(lx, ly); const k = 14 * S * (1 + 0.1 * Math.sin(t * 3)); ctx.scale(k, k); ctx.rotate(Math.sin(t * 0.7) * 0.05); ctx.shadowColor = 'rgba(200,255,240,0.95)'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.fill(SPARK); ctx.restore();
  }

  const set = (e) => { const r = canvas.getBoundingClientRect(); lx = clamp(e.clientX - r.left, 0, W); ly = clamp(e.clientY - r.top, 0, yH); idle = 0; hintEl.classList.add('gone'); };
  canvas.addEventListener('pointermove', set); canvas.addEventListener('pointerdown', set);
  canvas.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); lx = clamp(lx + (e.key === 'ArrowLeft' ? -90 : 90) * S, 0, W); idle = 0; hintEl.classList.add('gone'); } });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; last = performance.now(); }, { threshold: 0.1 }).observe(canvas);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 150); });
  resize(); requestAnimationFrame(frame);
}
