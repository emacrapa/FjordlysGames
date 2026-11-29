/* Fjordlys Games — site behaviour. Edit CONFIG below; nothing else needs touching. */
import { initGame } from './play.js';

const CONFIG = {
  email: 'fjordlysgames@gmail.com',        // ← shown on the page; swap for hello@fjordlysgames.com once a forwarder exists
  newsletterEndpoint: '',                  // ← e.g. a Buttondown / MailerLite / Formspree form URL (POST, field "email")
  steamUrl: '',                            // ← paste your Steam page URL when it exists; the button appears automatically
  goatcounter: '',                         // ← your GoatCounter code, e.g. 'fjordlys' → https://fjordlys.goatcounter.com (cookie-less)
  social: [                                // ← fill in the ones you open; empty url = hidden
    { name: 'Bluesky',   url: '' },
    { name: 'X',         url: '' },
    { name: 'Instagram', url: '' },
    { name: 'YouTube',   url: '' },
    { name: 'Discord',   url: '' },
    { name: 'itch.io',   url: '' },
  ],
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── analytics (GoatCounter, no cookies) ── */
if (CONFIG.goatcounter) {
  const s = document.createElement('script');
  s.async = true; s.src = '//gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${CONFIG.goatcounter}.goatcounter.com/count`;
  document.head.append(s);
}

/* ── config-driven bits ── */
const mail = $('#mail'); mail.textContent = CONFIG.email; mail.href = 'mailto:' + CONFIG.email;
if (CONFIG.steamUrl) { const b = $('#steam-btn'); b.href = CONFIG.steamUrl; b.hidden = false; }
const social = $('#social');
CONFIG.social.filter((s) => s.url).forEach((s) => {
  const li = document.createElement('li'); const a = document.createElement('a');
  a.href = s.url; a.textContent = s.name; a.rel = 'noopener me'; a.target = '_blank'; li.append(a); social.append(li);
});
if (!social.children.length) social.remove();
$('#year').textContent = new Date().getFullYear();

/* ── newsletter ── */
$('#signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#email').value.trim(); const msg = $('#signup-msg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = 'Please enter a valid email address.'; msg.className = 'fine err'; return; }
  if (!CONFIG.newsletterEndpoint) {       // no provider yet → graceful fallback
    location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Newsletter')}&body=${encodeURIComponent('Please add me to the list: ' + email)}`;
    return;
  }
  try {
    const r = await fetch(CONFIG.newsletterEndpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams({ email }) });
    if (!r.ok) throw 0;
    msg.textContent = 'Thank you, you are on the list.'; msg.className = 'fine ok'; e.target.reset();
  } catch { msg.textContent = 'Something went wrong. Please try again in a moment.'; msg.className = 'fine err'; }
});

/* ── nav state + reveal ── */
const nav = $('#nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
$$('.reveal').forEach((el) => io.observe(el));

/* ── hero: the boot animation (logo drawn by a pen of light over the aurora), then it keeps breathing ── */
(() => {
  const hero = $('.hero'), cv = $('#scene');
  if (!window.FjordlysArt) return;
  const art = FjordlysArt.create(cv, { layout: 'hero' });
  let mx = 0.5, running = true, last = 0, t0 = performance.now();
  const fit = () => { const k = Math.min(devicePixelRatio || 1, 1.25); art.resize(hero.clientWidth * k, hero.clientHeight * k); };
  fit(); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); if (reduce) art.render(20, {}); }, 150); });
  if (reduce) { art.render(20, {}); return; }
  hero.addEventListener('pointermove', (e) => { mx = Math.min(1, Math.max(0, (e.clientX - hero.getBoundingClientRect().left) / hero.clientWidth)); }, { passive: true });
  new IntersectionObserver(([en]) => { running = en.isIntersecting; }, { threshold: 0 }).observe(hero);
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!running || now - last < 33) return; last = now;
    const T = (now - t0) / 1000, k = art.size[1] / 1080;
    art.render(T + 20, { intro: T < 5.4 ? T : null, boats: T > 6, mx, parallax: [(mx - 0.5) * -10 * k, (mx - 0.5) * -22 * k, (mx - 0.5) * -40 * k] });
  };
  requestAnimationFrame(frame);
})();

/* ── the dodging game ── */
initGame({ canvas: $('#game'), overlay: $('#overlay'), title: $('#ov-title'), msg: $('#ov-msg'), startBtn: $('#start'), hud: $('#hud'), timeEl: $('#time'), bestEl: $('#best') });
