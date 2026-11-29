/* Shared bits for privacy.html and press.html: contact email, year, optional legal line, optional sections. */
import { CONFIG } from './config.js';
document.querySelectorAll('[data-email]').forEach((a) => { a.textContent = CONFIG.email; a.href = 'mailto:' + CONFIG.email; });
document.querySelectorAll('[data-year]').forEach((s) => { s.textContent = new Date().getFullYear(); });
document.querySelectorAll('[data-legal]').forEach((s) => { s.textContent = CONFIG.legal ? ' ' + CONFIG.legal : ''; });
document.querySelectorAll('[data-if-analytics]').forEach((el) => { el.hidden = !CONFIG.goatcounter; });
document.querySelectorAll('[data-provider]').forEach((s) => { s.textContent = CONFIG.newsletterProvider || 'a third-party newsletter service'; });
const steam = CONFIG.steamUrl || (CONFIG.social.find((s) => s.name === 'Steam') || {}).url;
document.querySelectorAll('[data-steam]').forEach((a) => { if (steam) a.href = steam; });
document.querySelectorAll('[data-steam-row]').forEach((el) => { el.hidden = !steam; });
