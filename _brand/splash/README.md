# Boot splash — Fjordlys Games

Animazione di 6 secondi: il nome viene scritto da una penna di luce sopra un fiordo con l'aurora, la tenda d'aurora sale dietro le lettere e la "o" si accende come una finestra sul fiordo, riflesso sull'acqua, poi sfuma al nero.

| File | Cos'è |
|---|---|
| `fjordlys-splash.mp4` | 1920×1080, 60 fps, H.264 + audio AAC, **in pixel art**. Da usare in Unity. Si rigenera con `tools/pixel-kit.html?video=1`. |
| `fjordlys-splash-sting.wav` | Solo il suono (48 kHz stereo, 7 s), se preferisci gestirlo a parte. |
| `unity/FjordlysBoot.cs` | Script per la scena di avvio. |
| `index.html` | La vecchia animazione in stile classic, in tempo reale nel browser (`?t=3.5` ne ferma un istante). |

## Metterla all'avvio di un gioco Unity

1. Copia `fjordlys-splash.mp4` in `Assets/` (o `Assets/StreamingAssets/`) e `FjordlysBoot.cs` in `Assets/Scripts/`.
2. Crea una scena **Boot** e mettila **per prima** in *File → Build Profiles → Scene List*.
3. Nella scena: una **Camera** con *Clear Flags = Solid Color* nero; un GameObject vuoto con il componente **Video Player** (Source = Video Clip, trascina l'mp4) e **FjordlysBoot**.
4. In *Project Settings → Player → Splash Image* puoi lasciare disattivato lo splash di Unity se la tua licenza lo permette (da Unity 6 la versione Personal non lo impone più). La nostra animazione parte subito dopo.
5. Qualsiasi tasto/click salta l'intro dopo 0,8 s (utile dalla seconda volta in poi).

Se il video non parte su una piattaforma: in Unity seleziona l'mp4 e usa *Transcode* nell'Inspector, oppure converti in WebM VP8 con ffmpeg (`ffmpeg -i fjordlys-splash.mp4 -c:v libvpx -b:v 12M -c:a libvorbis fjordlys-splash.webm`).

## Rigenerarla

```powershell
node _brand/tools/make-sting.mjs      # rifà il suono
node _brand/tools/serve.mjs . 5175    # server locale (dalla radice del repo)
# poi il render dei fotogrammi: vedi _brand/tools/record-splash.md
```
