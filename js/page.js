/* Shared bits for the inner pages (games, press kit, privacy): contact email, year, optional legal line, optional sections, chosen look. */
import { CONFIG } from './config.js';
import './analytics.js';
document.querySelectorAll('[data-email]').forEach((a) => { a.textContent = CONFIG.email; a.href = 'mailto:' + CONFIG.email; });
document.querySelectorAll('[data-year]').forEach((s) => { s.textContent = new Date().getFullYear(); });
document.querySelectorAll('[data-legal]').forEach((s) => { s.textContent = CONFIG.legal ? ' ' + CONFIG.legal : ''; });
document.querySelectorAll('[data-if-analytics]').forEach((el) => { el.hidden = !CONFIG.goatcounter; });
document.querySelectorAll('[data-if-provider]').forEach((el) => { el.hidden = !CONFIG.newsletterProvider; });
document.querySelectorAll('[data-if-manual]').forEach((el) => { el.hidden = !!CONFIG.newsletterProvider; });
document.querySelectorAll('[data-provider]').forEach((s) => { s.textContent = CONFIG.newsletterProvider || 'a third-party newsletter service'; });
const steam = CONFIG.steamUrl || (CONFIG.social.find((s) => s.name === 'Steam') || {}).url;
document.querySelectorAll('[data-steam]').forEach((a) => { if (steam) a.href = steam; });
document.querySelectorAll('[data-steam-row]').forEach((el) => { el.hidden = !steam; });

/* the inner pages ship in the site's look (pixel); only with the preview switch on can another one be asked for */
if (CONFIG.styleSwitch) {
  let style = new URLSearchParams(location.search).get('style');
  if (!style) { try { style = localStorage.getItem('fj-style'); } catch { /* storage blocked: fine */ } }
  if (style === 'classic') {
    delete document.documentElement.dataset.style;
    const root = new URL('../assets/logo/', import.meta.url);
    const swap = (sel, file) => document.querySelectorAll(sel).forEach((img) => { img.src = new URL(file, root).href; img.classList.remove('px'); });
    swap('.brand img', 'wordmark-plain-light.svg'); swap('.foot-brand img', 'mark.svg');
  }
}
