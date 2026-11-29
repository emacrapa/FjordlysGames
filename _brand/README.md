# Fjordlys Games — brand kit

Everything about the identity lives here, inside the website repo, so one repo holds it all. It is deployed with the site but not linked from it
(`robots.txt` asks search engines to skip `/_brand/`). The generators write straight into the site.

```
_brand/
  logo/            every logo as SVG (lockups, wordmarks, mark, icon, mono, animated)
  press-kit/       SVG + transparent PNG logos for press and partners
  splash/          boot splash for the games: mp4 + wav + Unity script (see its README)
  social/          avatar, X/Bluesky banner, YouTube banner, wallpaper
  steam/           STEAM-GUIDE.md (Italian) + avatars for the partner account
  fonts/           Chakra Petch (SIL OFL) for the brand guide
  tools/           generators
  brand-guide.html style guide (Italian) — open it in a browser
```

The logo idea: an aurora curtain hangs behind the name, and the **o is a window onto a fjord** (cliffs, water, aurora and a tiny longship, the only nod to games). On the website, boats cross the fjord now and then (`boats()` in `js/art.js`).
The lettering is drawn by hand as one-weight strokes (`tools/lettering.mjs`), never typed with a font.

## Rebuild (from the repo root)

```powershell
node _brand/tools/build-logo.mjs      # every SVG in _brand/logo + press-kit source, copies into assets/logo, favicon.svg, js/lettering.js
node _brand/tools/build-assets.mjs    # favicons, OG image, social, Steam, press-kit PNGs (uses Edge)
node _brand/tools/make-sting.mjs      # boot sound
```

The splash video is re-rendered as described in `tools/record-splash.md`. Local preview of the whole thing:

```powershell
node _brand/tools/serve.mjs . 5173    # site at http://localhost:5173/, kit at /_brand/, splash at /_brand/splash/
```

`js/art.js` (the renderer) is shared by the website hero, the splash and the still images.

## Site settings

Email, Steam and social links, newsletter endpoint and provider, analytics code and the legal line (company name, address, VAT) live in `js/config.js`. The privacy policy (`privacy.html`) and the press page (`press.html`) read from it. Add your legal details before launch if you are a registered business.
