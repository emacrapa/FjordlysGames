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

/* ── hero: the boot animation, over a different Norwegian fjord each visit, in one of three looks (classic, pixel, pastel; see styles.js) ──
   Performance: the picture renders at a reduced resolution (capped at ~1920 px wide, a bit lower on touch devices) and is stretched by the browser; in the classic look the logo
   letters live on a second, crisp canvas. If frames keep coming slowly the page lowers the resolution a little by itself, and it stops drawing whenever the hero is off screen or the tab is hidden. */
(() => {
  const hero = $('.hero'), fg = $('#scene-fg'), NAMES = window.FjordlysStyles && FjordlysStyles.NAMES;
  if (!window.FjordlysArt || !NAMES) return;
  const store = { get: () => { try { return localStorage.getItem('fj-style'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('fj-style', v); } catch { /* storage blocked: fine */ } } };
  let ix = Math.floor(Math.random() * FjordlysArt.FJORD_COUNT);
  try { const prev = +sessionStorage.getItem('fjord'); if (ix === prev) ix = (ix + 1) % FjordlysArt.FJORD_COUNT; sessionStorage.setItem('fjord', ix); } catch { /* storage blocked: fine */ }
  const SWITCH = !!CONFIG.styleSwitch;                                                           // off: only the classic look is offered
  let style = SWITCH ? (new URLSearchParams(location.search).get('style') || store.get()) : 'classic';
  if (!NAMES.includes(style)) style = 'classic';
  const touch = matchMedia('(pointer: coarse)').matches;                                       // phones and tablets start a little lower; desktops at full quality
  let cv = $('#scene'), inst = null, quality = touch ? 0.85 : 1, cw = 0, ch = 0, t0 = performance.now(), lowered = 0;

  /* the small logos in the page follow the look: hard pixels for pixel art, a shaky edge for pastel (css) */
  const brandImg = $('.brand img'), footImg = $('.foot-brand img'), icon = $('link[rel="icon"][type="image/svg+xml"]');
  const origSrc = new Map([[brandImg, brandImg && brandImg.getAttribute('src')], [footImg, footImg && footImg.getAttribute('src')]]), origIcon = icon && icon.getAttribute('href');
  const pixelise = (img, src, h, done) => {
    const im = new Image();
    im.onload = () => {
      const ratio = (img && img.naturalHeight) ? img.naturalWidth / img.naturalHeight : 1, w = Math.max(1, Math.round(ratio * h));
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h), p = d.data;
      for (let i = 0; i < p.length; i += 4) { p[i + 3] = p[i + 3] > 110 ? 255 : 0; p[i] = (p[i] >> 5 << 5) + 16; p[i + 1] = (p[i + 1] >> 5 << 5) + 16; p[i + 2] = (p[i + 2] >> 5 << 5) + 16; }
      x.putImageData(d, 0, 0); done(c.toDataURL());
    };
    im.src = src;
  };
  const restyleLogos = (name) => {
    const pix = name === 'pixel';
    for (const [img, h] of [[brandImg, 17], [footImg, 28]]) {
      if (!img) continue;
      if (pix) pixelise(img, origSrc.get(img), h, (u) => { if (style === 'pixel') { img.src = u; img.classList.add('px'); } });
      else { img.src = origSrc.get(img); img.classList.remove('px'); }
    }
    if (icon) { if (pix && footImg) pixelise(footImg, origSrc.get(footImg), 16, (u) => { if (style === 'pixel') icon.href = u; }); else icon.setAttribute('href', origIcon); }
  };

  const mount = () => { const c = document.createElement('canvas'); c.id = 'scene'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', cv.getAttribute('aria-label') || ''); cv.replaceWith(c); cv = c; };
  const fit = () => { cw = hero.clientWidth; ch = hero.clientHeight; inst.fit(cw, ch, quality, devicePixelRatio || 1); };
  const use = (name) => {
    if (inst) { inst.destroy(); mount(); }                                                      // a canvas can only ever hold one kind of context
    inst = FjordlysStyles.create(name, { cv, fg, fjord: ix });
    if (!inst) { mount(); name = 'classic'; inst = FjordlysStyles.create('classic', { cv, fg, fjord: ix }); }
    style = name; document.documentElement.dataset.style = name;
    $$('.styles button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === name)));
    $('#fjord-name').textContent = inst.fjordName + ', Norway';
    restyleLogos(name); fit(); t0 = performance.now(); if (reduce) inst.render(20, {});
  };
  if (SWITCH) $('.styles').hidden = false;
  $$('.styles button').forEach((b) => b.addEventListener('click', () => { if (b.dataset.style !== style) { use(b.dataset.style); store.set(b.dataset.style); } }));
  use(style);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); if (reduce) inst.render(20, {}); }, 200); });
  if (reduce) return;
  let lastMove = -1e5, px = 0.5, py = 0.5, mx = 0.5, my = 0.5, running = true, last = 0, rect = hero.getBoundingClientRect(), slow = 0, cool = 0;
  const upd = () => { rect = hero.getBoundingClientRect(); };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
  hero.addEventListener('pointermove', (e) => { lastMove = performance.now(); px = (e.clientX - rect.left) / rect.width; py = (e.clientY - rect.top) / (rect.height * 0.78); }, { passive: true });
  new IntersectionObserver(([en]) => { running = en.isIntersecting; last = 0; }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => { last = 0; });
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!running || document.hidden) return;
    const dt = now - last; if (dt < (now - lastMove < 900 ? 14 : 31)) return;                // 30 fps at rest, up to display rate while the pointer is moving the mountains
    const T0 = (now - t0) / 1000;
    if (T0 > 3 && last && dt > 70) slow++; else if (slow > 0 && dt < 45) slow--;               // only judged after start-up: a long run of really slow frames lowers the resolution a little (twice at most)
    last = now;
    if (slow > 25 && lowered < 2 && now - cool > 4000) { slow = 0; lowered++; quality = Math.max(0.7, quality * 0.85); cool = now; fit(); }
    const ease = 1 - Math.exp(-Math.min(dt, 100) / 130); mx += (clamp01(px) - mx) * ease; my += (clamp01(py) - my) * ease;                         // smoothed pointer, both axes for the aurora
    const T = (now - t0) / 1000, k = inst.size[1] / 1080;
    inst.render(T + 20, { intro: T < 5.4 ? T : null, boats: T > 6, fast: true, mx, my, parallax: [(mx - 0.5) * -10 * k, (mx - 0.5) * -22 * k, (mx - 0.5) * -40 * k] });   // the mountains only drift sideways
  };
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  requestAnimationFrame(frame);
})();
