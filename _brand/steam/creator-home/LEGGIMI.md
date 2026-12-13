# Pagina dello studio su Steam (Creator Home) — kit e istruzioni

> Basato sulla documentazione di Steamworks letta il 13/12/2026
> ([Creator Home](https://partner.steamgames.com/doc/store/creator_homepage),
> [strumenti](https://partner.steamgames.com/doc/marketing/event_tools/creatorhome/tools),
> [esempio](https://partner.steamgames.com/doc/store/creator_homepage/example)).
> Le misure marcate **(doc)** sono scritte nella documentazione. Quelle marcate **(mia scelta)** no: Steam non le specifica, le ho scelte io e Steam le adatta.
> Prima di caricare, controlla che la pagina ufficiale non sia cambiata.

## I file di questa cartella

| File | Misura | Dove va | Misura |
|---|---|---|---|
| `logo-184.png` | 184 × 184 | logo quadrato a sinistra dell'intestazione e avatar del gruppo | (doc) |
| `logo-512.png` | 512 × 512 | copia grande dello stesso logo, per avatar social o per rifarlo | — |
| `header-1500x220.png` | 1500 × 220 | sfondo dell'intestazione, dietro logo e nome | (doc) |
| `background-1920x1080.png` | 1920 × 1080 | sfondo di tutta la pagina | (mia scelta) |
| `section-1920x400.png` | 1920 × 400 | sfondo di una singola sezione | (mia scelta) |
| `banner-1170x400.png` | 1170 × 400 | immagine grande con il logo, da mettere in un blocco "immagine" in alto | (mia scelta) |

Per il titolo di una sezione puoi usare anche le immagini del press kit (`_brand/press-kit/lockup-light-2000.png`, `wordmark-light.svg`): hanno il fondo trasparente.

Cosa dice la documentazione sull'intestazione:
- Il **nome accanto al logo non è un'immagine**: è il nome del gruppo Steam collegato ai tuoi giochi. Il gruppo deve quindi chiamarsi **Fjordlys Games**.
- Lo sfondo dell'intestazione ha **i bordi sinistro e destro sfumati in automatico**; deve essere scuro e senza forti contrasti, soprattutto dietro al testo. Per questo `header-1500x220.png` è scuro e con l'aurora debole, e le cime delle montagne sono agli angoli.

## Come si monta (ordine consigliato)

1. **Permessi.** L'account Steam deve avere il permesso *Edit App Marketing Data* e non essere "limitato". Per il primo collegamento devi essere proprietario o officer del gruppo.
2. **Gruppo.** Nella Community di Steam crea (o usa) il gruppo **Fjordlys Games**, con `logo-184.png` come avatar. Il suo nome apparirà accanto al logo.
3. **Creator Home.** In Steamworks, dalla scheda di amministrazione, scegli *Create New* per Creator Home. Collega il gruppo alle tue app: la pagina elenca i giochi collegati.
4. **Intestazione.** Carica `logo-184.png` come logo quadrato e `header-1500x220.png` come sfondo.
5. **Sfondo della pagina.** Carica `background-1920x1080.png` come immagine di sfondo di tutta la pagina.
6. **Sezioni.** Una scaletta semplice, dall'alto:
   1. blocco immagine con `banner-1170x400.png`;
   2. blocco testo con la presentazione (sotto);
   3. i tuoi giochi, come griglia o carosello (capsule verticali);
   4. notizie;
   5. un trailer quando ce n'è uno.
   Se vuoi staccare una sezione dalle altre, usa `section-1920x400.png` come sfondo di quella sezione.
7. **Pubblica** e guardala anche da telefono e da un monitor largo: l'intestazione si sfuma ai lati.

Non ho verificato se Creator Home si possa creare prima che esista almeno un'app collegata: se Steamworks non te lo lascia fare, resta tutto pronto per quando ci sarà il primo gioco.

## Testi (inglese, perché lo legge il mondo)

**Nome del gruppo:** `Fjordlys Games`

**Presentazione** (per il blocco testo, ripresa dal sito):

> We're a small indie studio with a soft spot for Norway, and we're making our first game.
>
> We fell for it the way you fall for a place: mountains dropping straight into the sea, villages that look too small for the landscape around them, and, on the right night, a green sky over all of it. Our name comes from that light.
>
> What we make are small games: little experiences to enjoy in an evening, on your own or with friends. Some will take you north and some won't, but each one is made by people who still stop to look at the sky.

**Il significato del nome** (blocco corto, adatto a una colonna stretta):

> **fjord** — deep water, steep mountains, and a lot of quiet.
> **lys** — the light that shows up when you least expect it.

**Titoli di sezione:** `Our games` · `Latest news` · `Watch the trailer`

## Per un'identità riconoscibile

- Usa solo questi elementi e non mescolarli con screenshot casuali: lo studio si riconosce da **fiordo, aurora e lettering "fjordlys"**.
- Colori: notte `#070b20`, aurora verde e viola come nel sito. Una sola luce calda (ambra) come punto focale.
- Gli elementi si rigenerano con `_brand/tools/pixel-kit.html?steam=1` e poi `node _brand/tools/pixel-kit.mjs`. Per cambiare il fiordo, la scurezza o il taglio dell'intestazione si modifica la funzione `steam()` in quel file.
