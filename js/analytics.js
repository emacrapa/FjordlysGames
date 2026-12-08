/* Visit counting with GoatCounter (no cookies). Loaded by every page; does nothing until a site code is set in config.js. */
import { CONFIG } from './config.js';

if (CONFIG.goatcounter) {
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${CONFIG.goatcounter}.goatcounter.com/count`;
  document.head.append(s);
}
