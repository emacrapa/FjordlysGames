/* Fjordlys Games — site behaviour. Settings live in config.js. */
import { CONFIG } from './config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── analytics: GoatCounter is cookie-free; only loaded when a code is set ── */
if (CONFIG.goatcounter) {
  const s = document.createElement('script');
  s.async = true; s.src = '//gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${CONFIG.goatcounter}.goatcounter.com/count`;
  document.head.append(s);
}

/* ── contact, social links, footer ── */
const mail = $('#mail'); mail.textContent = CONFIG.email; mail.href = 'mailto:' + CONFIG.email;
const links = CONFIG.social.map((s) => (s.name === 'Steam' && CONFIG.steamUrl ? { ...s, url: CONFIG.steamUrl } : s));
const social = $('#social');
for (const s of links) {
  const li = document.createElement('li');
  if (s.url) { const a = document.createElement('a'); a.href = s.url; a.textContent = s.name; a.rel = 'noopener me'; a.target = '_blank'; li.append(a); }
  else { const sp = document.createElement('span'); sp.textContent = s.name; sp.className = 'soon'; sp.title = 'Coming soon'; li.append(sp); }
  social.append(li);
}
if (CONFIG.steamUrl) { const b = $('#steam-btn'); b.href = CONFIG.steamUrl; b.hidden = false; }
$('#year').textContent = new Date().getFullYear();
if (CONFIG.legal) $('#legal').textContent = ' ' + CONFIG.legal;

/* ── newsletter: consent is explicit, a hidden field catches bots, nothing is stored in the browser ── */
$('#signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target, msg = $('#signup-msg'), email = $('#email').value.trim(), btn = $('button[type=submit]', form);
  const say = (t, cls) => { msg.textContent = t; msg.className = 'fine ' + (cls || ''); };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('Please enter a valid email address.', 'err');
  if (!$('#consent').checked) return say('Please tick the box to confirm you want to receive our emails.', 'err');
  if ($('input[name=website]', form).value) return say('Thank you, you are on the list.', 'ok');   // a bot filled the hidden field: pretend it worked
  if (!CONFIG.newsletterEndpoint) {                                                                   // no provider yet → a plain email, which also proves consent
    location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Newsletter')}&body=${encodeURIComponent('Please add me to the Fjordlys Games newsletter: ' + email + '\nI agree to receive emails about your games.')}`;
    return say('Your email app should open. Send the message to join the list.', '');
  }
  btn.disabled = true; say('Sending…', '');
  try {
    const r = await fetch(CONFIG.newsletterEndpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams({ email, consent: 'yes' }) });
    if (!r.ok) throw new Error(r.status);
    say('Thank you. Check your inbox: you may need to confirm your address.', 'ok'); form.reset();
  } catch { say('Something went wrong. Please try again in a moment.', 'err'); }
  btn.disabled = false;
});

/* ── nav state + reveal ── */
const nav = $('#nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
$$('.reveal').forEach((el) => io.observe(el));

/* ── hero: the boot animation, over a different Norwegian fjord each visit ──
   Performance: the picture renders at a reduced resolution (capped at ~1920 px wide, a bit lower on touch devices) and is stretched by the browser; the logo
   letters live on a second, crisp canvas. If frames still come slowly the page lowers the resolution further by itself, and it stops drawing whenever
   the hero is off screen or the tab is hidden. */
(() => {
  const hero = $('.hero'), cv = $('#scene'), fg = $('#scene-fg');
  if (!window.FjordlysArt) return;
  let ix = Math.floor(Math.random() * FjordlysArt.FJORD_COUNT);
  try { const prev = +sessionStorage.getItem('fjord'); if (ix === prev) ix = (ix + 1) % FjordlysArt.FJORD_COUNT; sessionStorage.setItem('fjord', ix); } catch { /* storage blocked: fine */ }
  const art = FjordlysArt.create(cv, { layout: 'hero', fjord: ix, fg });
  $('#fjord-name').textContent = art.fjordName + ', Norway';
  const touch = matchMedia('(pointer: coarse)').matches;                                       // phones and tablets start a little lower; desktops at full quality
  let quality = touch ? 0.85 : 1, cw = 0, ch = 0;
  const fit = () => {
    cw = hero.clientWidth; ch = hero.clientHeight;
    const k = Math.min(quality * Math.min(devicePixelRatio || 1, 1.5), 1920 / cw);   // up to 1.5x on dense screens, never wider than ~1920 px
    art.resize(cw * k, ch * k, { css: { w: cw, h: ch }, dpr: devicePixelRatio || 1 });
  };
  fit(); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); if (reduce) art.render(20, {}); }, 200); });
  if (reduce) { art.render(20, {}); return; }
  let px = 0.5, py = 0.5, mx = 0.5, my = 0.5, running = true, last = 0, rect = hero.getBoundingClientRect(), slow = 0, cool = 0;
  const t0 = performance.now(); let lowered = 0;
  const upd = () => { rect = hero.getBoundingClientRect(); };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
  hero.addEventListener('pointermove', (e) => { px = (e.clientX - rect.left) / rect.width; py = (e.clientY - rect.top) / (rect.height * 0.78); }, { passive: true });
  new IntersectionObserver(([en]) => { running = en.isIntersecting; last = 0; }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => { last = 0; });
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!running || document.hidden) return;
    const dt = now - last; if (dt < 31) return;
    const T0 = (now - t0) / 1000;
    if (T0 > 3 && last && dt > 70) slow++; else if (slow > 0 && dt < 45) slow--;               // only judged after start-up: a long run of really slow frames lowers the resolution a little (twice at most)
    last = now;
    if (slow > 25 && lowered < 2 && now - cool > 4000) { slow = 0; lowered++; quality = Math.max(0.7, quality * 0.85); cool = now; fit(); }
    mx += (clamp01(px) - mx) * 0.2; my += (clamp01(py) - my) * 0.2;                         // smoothed pointer, both axes for the aurora
    const T = (now - t0) / 1000, k = art.size[1] / 1080;
    art.render(T + 20, { intro: T < 5.4 ? T : null, boats: T > 6, fast: true, mx, my, parallax: [(mx - 0.5) * -10 * k, (mx - 0.5) * -22 * k, (mx - 0.5) * -40 * k] });   // the mountains only drift sideways
  };
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  requestAnimationFrame(frame);
})();
