/* Aurora Dodge — a small dodging game for the Fjordlys Games site.
   Mouse / touch / arrows / WASD. The glowing dot is the hitbox. Best time is kept in localStorage. */
export function initGame({ canvas, overlay, title, msg, startBtn, hud, timeEl, bestEl }) {
  const GW = 160, GH = 208, K = canvas.width / GW;           // game units → canvas pixels
  const ctx = canvas.getContext('2d');
  const C = { pink: '#FF5C93', amber: '#FFB454', cyan: '#7fe0ff', green: '#58F2B2', violet: '#8B6CFF', snow: '#F4F7FA' };
  const rnd = (a, b) => a + Math.random() * (b - a);

  let state = 'idle', T = 0, best = 0, visible = true, last = performance.now(), shake = 0, deadAt = 0;
  try { best = parseFloat(localStorage.getItem('fjordlys-best')) || 0; } catch { /* storage blocked: fine */ }
  const showBest = () => { bestEl.textContent = best ? `Best: ${best.toFixed(1)} s` : 'Best: --'; };
  showBest();

  const player = { x: GW / 2, y: GH - 36, tx: GW / 2, ty: GH - 36 };
  let bullets = [], parts = [], timers = { ring: 0, fan: 0, spiral: 0, wall: 0, rain: 0 }, spin = 0;
  const keys = new Set(), boss = { x: GW / 2, y: 28 };
  const stars = Array.from({ length: 50 }, () => ({ x: rnd(0, GW), y: rnd(0, GH), s: rnd(5, 18), r: rnd(0.25, 0.6) }));

  /* pre-rendered glowing bullets */
  const sprite = (color, core) => { const s = 40, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, core); r.addColorStop(0.22, core); r.addColorStop(0.3, color); r.addColorStop(0.55, color + '55'); r.addColorStop(1, color + '00'); g.fillStyle = r; g.fillRect(0, 0, s, s); return c; };
  const SPR = { pink: sprite(C.pink, '#ffffff'), amber: sprite(C.amber, '#fffbe8'), cyan: sprite(C.cyan, '#ffffff') };

  const shoot = (x, y, ang, sp, big = false) => bullets.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, big, kind: big ? 'amber' : (Math.random() < 0.25 ? 'cyan' : 'pink') });

  function spawn(dt) {
    const lvl = 1 + T / 40, phase = Math.floor(T / 6) % 4;
    boss.x = GW / 2 + Math.sin(T * 0.6) * 44;
    for (const k in timers) timers[k] -= dt;
    if (phase === 0 && timers.ring <= 0) { timers.ring = 1.25 / lvl; const n = 10 + Math.floor(lvl * 2), o = rnd(0, 6.28); for (let i = 0; i < n; i++) shoot(boss.x, boss.y + 6, o + (i / n) * 6.283, 32 * Math.sqrt(lvl), i % 5 === 0); }
    if (phase === 1 && timers.fan <= 0) { timers.fan = 0.75 / lvl; const a = Math.atan2(player.y - boss.y, player.x - boss.x); for (let i = -2; i <= 2; i++) shoot(boss.x, boss.y + 6, a + i * 0.22, 54 * Math.sqrt(lvl), i === 0); }
    if (phase === 2 && timers.spiral <= 0) { timers.spiral = 0.075 / Math.sqrt(lvl); spin += 0.46; shoot(boss.x, boss.y + 6, spin, 42); shoot(boss.x, boss.y + 6, spin + Math.PI, 42); }
    if (phase === 3 && timers.wall <= 0) { timers.wall = 1.15 / Math.sqrt(lvl); const gap = Math.floor(rnd(1, 12)); for (let i = 0; i < 14; i++) if (Math.abs(i - gap) > 1) shoot(6 + i * 11.5, -3, Math.PI / 2, 36 * Math.sqrt(lvl)); }
    if (timers.rain <= 0) { timers.rain = 0.55 / Math.sqrt(lvl); shoot(Math.max(4, Math.min(GW - 4, player.x + rnd(-40, 40))), -3, Math.PI / 2, rnd(26, 40)); }
  }

  const burst = (x, y) => { for (let i = 0; i < 34; i++) { const a = rnd(0, 6.28), s = rnd(20, 100); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.4, 0.9), max: 0.9, c: [C.green, C.snow, C.pink, C.violet][i % 4] }); } };

  function step(dt) {
    for (const s of stars) { s.y += s.s * dt; if (s.y > GH) { s.y = 0; s.x = rnd(0, GW); } }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } parts = parts.filter((p) => p.life > 0);
    if (state === 'dead' && performance.now() - deadAt > 650 && overlay.hidden) { overlay.hidden = false; hud.hidden = true; }
    if (state !== 'play') { boss.x = GW / 2 + Math.sin(performance.now() / 1600) * 44; return; }
    T += dt; timeEl.textContent = T.toFixed(1);
    let kx = 0, ky = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) kx -= 1; if (keys.has('ArrowRight') || keys.has('d')) kx += 1;
    if (keys.has('ArrowUp') || keys.has('w')) ky -= 1; if (keys.has('ArrowDown') || keys.has('s')) ky += 1;
    if (kx || ky) { player.tx = player.x + kx * 40; player.ty = player.y + ky * 40; }
    const dx = player.tx - player.x, dy = player.ty - player.y, d = Math.hypot(dx, dy), sp = Math.min(d, 150 * dt);
    if (d > 0.01) { player.x += (dx / d) * sp; player.y += (dy / d) * sp; }
    player.x = Math.max(4, Math.min(GW - 4, player.x)); player.y = Math.max(GH * 0.3, Math.min(GH - 8, player.y));
    spawn(dt);
    for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
    bullets = bullets.filter((b) => b.x > -8 && b.x < GW + 8 && b.y > -8 && b.y < GH + 8);
    for (const b of bullets) { const r = (b.big ? 2.6 : 1.6) + 1.0; if ((b.x - player.x) ** 2 + (b.y - player.y) ** 2 < r * r) { die(); break; } }
  }

  function die() {
    state = 'dead'; deadAt = performance.now(); shake = 0.3; burst(player.x, player.y);
    const t = T, isBest = t > best; if (isBest) { best = t; try { localStorage.setItem('fjordlys-best', String(t)); } catch { /* ignore */ } showBest(); }
    title.textContent = isBest && t > 3 ? 'New best' : 'Hit';
    msg.innerHTML = `<b>${t.toFixed(1)}</b> seconds`;
    startBtn.textContent = 'Try again'; canvas.style.touchAction = '';
  }

  function start() {
    state = 'play'; T = 0; bullets = []; parts = []; spin = 0; for (const k in timers) timers[k] = 0.6;
    Object.assign(player, { x: GW / 2, y: GH - 36, tx: GW / 2, ty: GH - 36 });
    overlay.hidden = true; hud.hidden = false; timeEl.textContent = '0.0'; canvas.style.touchAction = 'none'; canvas.focus({ preventScroll: true });
  }

  /* ───── drawing (smooth, in game units) ───── */
  function ribbon(t, base, amp, w1, w2, h, c0, c1, alpha) {
    ctx.beginPath(); const pts = [];
    for (let x = 0; x <= GW; x += 4) pts.push([x, base + Math.sin(x * w1 + t * 0.7) * amp + Math.sin(x * w2 - t * 0.5) * amp * 0.4]);
    ctx.moveTo(0, pts[0][1] - h * 0.4); pts.forEach(([x, y]) => ctx.lineTo(x, y - h * (0.7 + 0.3 * Math.sin(x * 0.2 + t)))); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + 2);
    ctx.closePath(); const g = ctx.createLinearGradient(0, base - h, 0, base + 6); g.addColorStop(0, c1 + '00'); g.addColorStop(0.55, c1 + '66'); g.addColorStop(1, c0 + 'cc'); ctx.fillStyle = g; ctx.globalAlpha = alpha; ctx.fill(); ctx.globalAlpha = 1;
  }
  function draw() {
    const t = performance.now() / 1000;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    if (shake > 0) ctx.translate(rnd(-1.2, 1.2), rnd(-1.2, 1.2));
    const bg = ctx.createLinearGradient(0, 0, 0, GH); bg.addColorStop(0, '#04070f'); bg.addColorStop(0.6, '#08122a'); bg.addColorStop(1, '#0c2140'); ctx.fillStyle = bg; ctx.fillRect(-4, -4, GW + 8, GH + 8);
    ctx.fillStyle = '#e8f1ff'; for (const s of stars) { ctx.globalAlpha = 0.35 + s.r; ctx.fillRect(s.x, s.y, s.r * 1.6, s.r * 1.6); } ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    ribbon(t, 44, 8, 0.045, 0.11, 38, '#7dffc9', '#5a6cff', 0.8); ribbon(t + 2, 28, 6, 0.06, 0.13, 26, '#9a8cff', '#6a4ede', 0.55);
    ctx.globalCompositeOperation = 'source-over';
    // mountains
    ctx.beginPath(); ctx.moveTo(0, GH); for (let x = 0; x <= GW; x += 4) ctx.lineTo(x, GH - 10 - Math.abs(Math.sin(x * 0.045 + 0.6)) * 22 - Math.abs(Math.sin(x * 0.017)) * 16); ctx.lineTo(GW, GH); ctx.closePath(); ctx.fillStyle = '#060c1c'; ctx.fill();
    // the aurora orb that shoots
    const pulse = 1 + 0.08 * Math.sin(t * 5), og = ctx.createRadialGradient(boss.x, boss.y, 0, boss.x, boss.y, 16 * pulse); og.addColorStop(0, '#ffffff'); og.addColorStop(0.25, '#9dffd9'); og.addColorStop(0.6, 'rgba(120,150,255,.45)'); og.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = og; ctx.fillRect(boss.x - 18, boss.y - 18, 36, 36);
    // bullets
    ctx.globalCompositeOperation = 'lighter'; for (const b of bullets) { const s = b.big ? 11 : 7.5; ctx.drawImage(SPR[b.kind], b.x - s / 2, b.y - s / 2, s, s); } ctx.globalCompositeOperation = 'source-over';
    // particles
    for (const p of parts) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 1.1, 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1;
    // player
    if (state !== 'dead') {
      const px = player.x, py = player.y;
      const pg = ctx.createRadialGradient(px, py, 0, px, py, 12); pg.addColorStop(0, 'rgba(120,255,215,.35)'); pg.addColorStop(1, 'rgba(120,255,215,0)'); ctx.fillStyle = pg; ctx.fillRect(px - 12, py - 12, 24, 24);
      ctx.beginPath(); ctx.moveTo(px, py - 7); ctx.lineTo(px + 5, py + 5); ctx.lineTo(px, py + 2.6); ctx.lineTo(px - 5, py + 5); ctx.closePath(); ctx.fillStyle = C.snow; ctx.lineJoin = 'round'; ctx.strokeStyle = C.snow; ctx.lineWidth = 1; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 1.4, 0, 6.283); ctx.fillStyle = C.pink; ctx.fill(); ctx.lineWidth = 0.6; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (shake > 0) shake -= dt;
    step(dt); draw();
  }

  /* ───── input ───── */
  const toGame = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * GW, ((e.clientY - r.top) / r.height) * GH]; };
  const aim = (e) => { if (state !== 'play') return; const [x, y] = toGame(e); player.tx = x; player.ty = y - (e.pointerType === 'touch' ? 26 : 0); };
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (e) => { aim(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
  addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (state === 'play' && (e.key.startsWith('Arrow') || k === ' ')) e.preventDefault();
    keys.add(k);
    if (document.activeElement === canvas && state !== 'play' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  addEventListener('blur', () => keys.clear());
  startBtn.addEventListener('click', start);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (!visible && state === 'play') { state = 'idle'; title.textContent = 'Paused'; msg.textContent = 'Ready when you are.'; startBtn.textContent = 'Start'; overlay.hidden = false; hud.hidden = true; canvas.style.touchAction = ''; } }, { threshold: 0.2 }).observe(canvas);
  requestAnimationFrame(loop);
}
