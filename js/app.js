/* Fjordlys Games — site behaviour. Settings live in config.js. */
import { CONFIG } from './config.js';
import { initSail } from './sail.js';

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

/* ── hero: the boot animation, over a different Norwegian fjord each visit ── */
(() => {
  const hero = $('.hero'), cv = $('#scene');
  if (!window.FjordlysArt) return;
  let ix = Math.floor(Math.random() * FjordlysArt.FJORD_COUNT);
  try { const last = +sessionStorage.getItem('fjord'); if (ix === last) ix = (ix + 1) % FjordlysArt.FJORD_COUNT; sessionStorage.setItem('fjord', ix); } catch { /* storage blocked: fine */ }
  const art = FjordlysArt.create(cv, { layout: 'hero', fjord: ix });
  $('#fjord-name').textContent = art.fjordName + ', Norway';
  let mx = 0.5, my = 0.5, running = true, last = 0; const t0 = performance.now();
  const fit = () => { const k = Math.min(devicePixelRatio || 1, 1.25); art.resize(hero.clientWidth * k, hero.clientHeight * k); };
  fit(); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); if (reduce) art.render(20, {}); }, 150); });
  if (reduce) { art.render(20, {}); return; }
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    mx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));            // aurora follows the pointer on both axes…
    my = Math.min(1, Math.max(0, (e.clientY - r.top) / (r.height * 0.78)));   // (the sky ends at the waterline)
  }, { passive: true });
  new IntersectionObserver(([en]) => { running = en.isIntersecting; }, { threshold: 0 }).observe(hero);
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!running || now - last < 33) return; last = now;
    const T = (now - t0) / 1000, k = art.size[1] / 1080;
    art.render(T + 20, { intro: T < 5.4 ? T : null, boats: T > 6, mx, my, parallax: [(mx - 0.5) * -10 * k, (mx - 0.5) * -22 * k, (mx - 0.5) * -40 * k] });   // …the mountains only drift sideways
  };
  requestAnimationFrame(frame);
})();

/* ── the boat that follows your light ── */
initSail({ canvas: $('#sail-canvas'), nameEl: $('#sail-name'), hintEl: $('#sail-hint') });
