/* Fjordlys Games — site behaviour. Edit CONFIG below; nothing else needs touching. */
const CONFIG = {
  email: 'hello@fjordlysgames.com',        // ← make sure this mailbox/forwarder exists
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
    msg.textContent = 'Thank you! You are on the list.'; msg.className = 'fine ok'; e.target.reset();
  } catch { msg.textContent = 'Something went wrong. Please try again in a moment.'; msg.className = 'fine err'; }
});

/* ── nav state + reveal ── */
const nav = $('#nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .15 });
$$('.reveal').forEach((el) => io.observe(el));

/* ── stars + shooting stars ── */
(() => {
  const cv = $('#stars'); const cx = cv.getContext('2d'); let W, H, stars = [], shoot = null;
  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: Math.round(W * H / 5200) }, () => ({ x: Math.random() * W, y: Math.random() * H * .62, r: Math.random() * 1.3 + .3, p: Math.random() * 6.28, s: Math.random() * 1.6 + .4 }));
  };
  const frame = (t) => {
    cx.clearRect(0, 0, W, H);
    for (const s of stars) { cx.globalAlpha = reduce ? .7 : .35 + .55 * Math.abs(Math.sin(t / 1000 * s.s + s.p)); cx.fillStyle = '#F4F7FA'; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill(); }
    if (!reduce) {
      if (!shoot && Math.random() < .0025) shoot = { x: Math.random() * W * .8, y: Math.random() * H * .25, l: 0 };
      if (shoot) { shoot.l += 9; shoot.x += 9; shoot.y += 4;
        const g = cx.createLinearGradient(shoot.x, shoot.y, shoot.x - 90, shoot.y - 40); g.addColorStop(0, 'rgba(244,247,250,.9)'); g.addColorStop(1, 'rgba(244,247,250,0)');
        cx.globalAlpha = 1; cx.strokeStyle = g; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(shoot.x, shoot.y); cx.lineTo(shoot.x - 90, shoot.y - 40); cx.stroke();
        if (shoot.l > 260) shoot = null; }
    }
    if (!reduce) requestAnimationFrame(frame);
  };
  resize(); addEventListener('resize', resize); requestAnimationFrame(frame); if (reduce) frame(0);
})();

/* ── gentle parallax on the fjord layers ── */
if (!reduce) {
  const far = $('.l-far'), mid = $('.l-mid'), near = $('.l-near');
  addEventListener('pointermove', (e) => {
    const x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5);
    far.style.transform = `translate(${x * -8}px,${y * -3}px)`;
    mid.style.transform = `translate(${x * -18}px,${y * -5}px)`;
    near.style.transform = `translate(${x * -34}px,${y * -8}px)`;
  }, { passive: true });
}
