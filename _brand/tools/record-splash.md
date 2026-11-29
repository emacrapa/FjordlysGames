# Re-render the boot splash video

The animation lives in `js/art.js` (renderer) and `__brand/splash/index.html` (6 s timeline). To make a new mp4 after changing it:

1. From the repo root: `node _brand/tools/serve.mjs . 5175` (the dev server accepts frame uploads into `__brand/splash/_frames/`).
2. Open `http://localhost:5175/__brand/splash/index.html?t=0` in a visible browser tab and run in the console:

```js
(async () => { const c = document.getElementById('c'); for (let i = 0; i < 360; i++) { renderAt(i / 60); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.95)); await fetch('/__save?f=f' + String(i).padStart(4, '0') + '.jpg', { method: 'POST', body: b }); } })()
```

3. `node _brand/tools/make-sting.mjs` for the sound, then:

```powershell
ffmpeg -y -framerate 60 -i _brand/splash/_frames/f%04d.jpg -i _brand/splash/fjordlys-splash-sting.wav -t 6 -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -af "afade=t=out:st=5.0:d=1.0" -c:a aac -b:a 192k -movflags +faststart _brand/splash/fjordlys-splash.mp4
```
