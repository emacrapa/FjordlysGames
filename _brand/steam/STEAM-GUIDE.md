# Fjordlys Games su Steam — guida passo passo

> Basata sulla documentazione ufficiale di Steamworks letta il 29/11/2026
> ([onboarding](https://partner.steamgames.com/doc/gettingstarted/onboarding),
> [Steam Direct fee](https://partner.steamgames.com/doc/gettingstarted/appfee),
> [asset dello store](https://partner.steamgames.com/doc/store/assets/standard),
> [asset della libreria](https://partner.steamgames.com/doc/store/assets/libraryassets),
> [rilascio](https://partner.steamgames.com/doc/store/releasing)).
> Valve cambia regole e misure: **prima di agire, ricontrolla sempre la pagina ufficiale collegata.**
> Non sono un consulente fiscale/legale: per i punti marcati ⚖️ sentiti con un commercialista.

---

## 0. Una verità importante sul "occupare il nome"

Per quanto emerge dalla documentazione, **Steam non ha una "prenotazione" del nome dello studio**. Il nome *Fjordlys Games* compare come campo *Developer / Publisher* delle pagine dei tuoi giochi e (quando c'è almeno un gioco) nella pagina sviluppatore. Quindi:

- **Non puoi "parcheggiare" il nome su Steam senza un'app**: serve un gioco registrato (e il pagamento della quota).
- **Il nome legale e quello commerciale sono cose diverse** (vedi sotto): per l'onboarding Steam vuole il tuo nome legale, non il marchio.
- La vera protezione del nome è **dominio + profili social + marchio registrato** (sezione 6), non Steam.

## 1. Cosa serve (e quanto costa)

| Voce | Dettagli (da Steamworks) |
|---|---|
| **Quota Steam Direct** | **100 USD per ogni prodotto** (gioco). Non rimborsabile, ma **recuperabile**: ti viene restituita nel primo pagamento dopo che il prodotto supera 1.000 USD di *Adjusted Gross Revenue* su store e acquisti in-app. Va pagata con un metodo accettato da Steam, da un utente con permessi di amministratore. |
| **Identità** | Nome e cognome **legali**, niente alias. |
| **Tipo di soggetto** | Obbligatorio. Se sei una persona fisica scegli **"Sole Proprietorship"** e usa nome e cognome legali come nome dell'azienda. Se hai una società, il nome legale deve coincidere con i documenti bancari e fiscali. **Non sono ammessi DBA/nomi di fantasia.** |
| **Conto bancario** | Il titolare deve coincidere **esattamente** con il nome legale inserito. Servono IBAN/SWIFT e indirizzo della banca (la pagina cita routing number: per l'Italia useranno i campi equivalenti nel modulo). |
| **Questionario fiscale** | Cittadini/aziende di Paesi con convenzione fiscale con gli USA: modulo simile al **W-8BEN**. L'Italia ha una convenzione contro le doppie imposizioni con gli USA, ma controlla nel modulo cosa ti chiede. ⚖️ La verifica da parte di terzi **può richiedere fino a 30 giorni** e puoi non poter modificare i dati finché non finisce. |
| **Contratti digitali** | Firma elettronica di NDA e Steam Distribution Agreement. |

⚖️ **Lato Italia (da concordare con un commercialista):** aprire una **Partita IVA** (regime forfettario se ne hai i requisiti) con codice ATECO adatto allo sviluppo/edizione di videogiochi (di solito 58.21.00 *Edizione di giochi per computer* o 62.01.00 *Produzione di software*), oppure una SRL/SRLS se prevedi soci o investitori. Per Steam conta anche che il conto sia intestato come i dati inseriti. Il nome *Fjordlys Games* puoi usarlo come **insegna/nome commerciale**.

## 2. Tempistiche (il vero "collo di bottiglia")

Da Steamworks:

1. Pagamento quota → inizia un'**attesa di 21 giorni** prima di poter rilasciare quel gioco.
2. Verifica fiscale: fino a **30 giorni**. Verifica banca/identità: di solito **1–5 giorni**.
3. Pagina dello store: revisione di **3–5 giorni lavorativi** (invia almeno **7 giorni** prima di quando la vuoi online).
4. Build del gioco: revisione di **1–5 giorni**.
5. La pagina **"Coming Soon" deve essere pubblica per almeno 2 settimane** prima del rilascio.
6. Il rilascio è **manuale** (pulsante verde "Release App"): niente si pubblica da solo.

**Strategia consigliata:** fai l'onboarding e la verifica fiscale **adesso**, perché sono i tempi più lunghi e non dipendono dal gioco. Paga la quota *quando il gioco ha un nome definitivo*: Steamworks indica che **il nome non si può più cambiare dopo la revisione pre-release**.
> Alcuni passaggi potrebbero sbloccarsi solo dopo il pagamento: la dashboard ti mostra la checklist aggiornata.

## 3. Checklist operativa

**Fase A — adesso (gratis/poco)**
- [ ] Crea un account Steam personale dedicato (consigliato) e attiva **Steam Guard Mobile** (autenticazione a due fattori).
- [ ] Registrati su [partner.steamgames.com](https://partner.steamgames.com) e crea il partner.
- [ ] Tipo: Sole Proprietorship (o la tua società). Nome legale esatto, come sul conto.
- [ ] Firma NDA + Steam Distribution Agreement.
- [ ] Inserisci banca, esegui il questionario fiscale e la verifica d'identità.
- [ ] Usa `steam/studio-avatar-184.png` come avatar dell'account.

**Fase B — quando hai un nome per il gioco**
- [ ] Crea l'app, paga la quota di 100 USD.
- [ ] Compila la pagina dello store (sezione 4) e gli asset grafici (sezione 5).
- [ ] Compila i questionari sui contenuti/età, tag, lingue, prezzi.
- [ ] Segna lo store come *"Mark as ready for review"* (prima dello store, poi la build).
- [ ] Pubblica la pagina **Coming Soon** (servono i permessi "Publish app changes to Steam" e "Manage pricing and discounts").
- [ ] Aspetta ≥ 2 settimane, poi "Release App".

## 4. Testi pronti da adattare

**Nome sviluppatore / editore:** `Fjordlys Games`

**Descrizione dello studio (EN):**
> Fjordlys Games is a small independent studio crafting atmospheric, handmade games inspired by Nordic landscapes, long horizons and quiet wonder. The name comes from Norwegian — *fjord* and *lys*, light — a lantern at the end of the fjord, a glow on still water.

**Descrizione dello studio (IT):**
> Fjordlys Games è un piccolo studio indipendente che crea giochi atmosferici e fatti a mano, ispirati ai paesaggi nordici, agli orizzonti lunghi e a una quieta meraviglia. Il nome viene dal norvegese — *fjord* e *lys*, luce — una lanterna in fondo al fiordo, un bagliore sull'acqua ferma.

**Descrizione breve del gioco (modello — max ~300 caratteri, ricontrolla il limite nel form):**
> [Un verbo + il cuore dell'esperienza + l'atmosfera]. Esempio: *"Navigate a hand-painted northern fjord at dusk, uncovering forgotten lights and the stories beneath the aurora."*

**Struttura della sezione "About this game":** 1) frase-gancio, 2) 3–4 punti di forza con intestazioni, 3) a chi è rivolto, 4) una riga sullo studio. Evita link esterni e claim non veri (le descrizioni non possono contenere link ad altri siti né imitare l'interfaccia di Steam).

## 5. Asset grafici (misure verificate su Steamworks)

Per il **gioco** (non per lo studio). Le misure sono quelle in vigore dall'agosto 2024; **quelle vecchie non vengono più accettate**.

| Asset | Misura | Note |
|---|---|---|
| **Header Capsule** (obbligatorio) | 920 × 430 | Da qui Steam genera le versioni piccole. |
| **Small Capsule** (obbligatorio) | 462 × 174 | Il logo deve "riempire quasi" l'immagine. |
| **Main Capsule** | 1232 × 706 | Carosello in alto nello store. |
| **Vertical Capsule** (obbligatorio) | 748 × 896 | |
| **Screenshot** (obbligatori, min. **5**) | 1920 × 1080 (16:9) | Solo gameplay, niente concept art o testi di marketing. |
| **Page Background** (opz.) | 1438 × 810 | "Ambientale". |
| **Library Capsule** | 600 × 900 | |
| **Library Header** | 920 × 430 | |
| **Library Hero** | 3840 × 1240 | **Nessun testo**. Area sicura centrale 860 × 380. |
| **Library Logo** | 1280 px largh. o 720 px alt. | PNG trasparente, solo logotipo (+ eventuale marchio). |
| **Shortcut Icon** | 256 o 512 px | PNG/ICO. Serve anche un ICNS per Mac. |
| **App Icon** | 184 × 184 | JPG. |

**Regole d'oro per le capsule:** nessun testo oltre al **titolo del gioco**; il titolo deve restare leggibile su qualsiasi sfondo e anche rimpicciolito. Tutti i dettagli: [Steamworks → asset](https://partner.steamgames.com/doc/store/assets/standard).

**Stile coerente con il brand:** usa le silhouette di fiordo + aurora, **una sola luce ambra** come punto focale (vedi `brand/brand-guide.html`).

## 6. Proteggere davvero il nome (fuori da Steam)

Controlli fatti il 29/11/2026 (DNS, non sono verifiche legali):

| Risorsa | Stato |
|---|---|
| **`fjordlysgames.com`** (scelto per il sito) | Nessun record DNS → **probabilmente libero**: registralo su Dynadot (vedi `README.md` per DNS e GitHub Pages). |
| `fjordlys.games`, `fjordlys.studio`, `fjordlys.io` | Nessun record DNS → probabilmente liberi; valuta di prenderli come difesa del nome. |
| `fjordlys.com` | **Già registrato**: sito di turismo norvegese ("Fjordly"). |
| `fjordlys.no` | **Già registrato**, pagina quasi vuota. |
| "Fjordlys" (ricerca web) | Un traghetto/catamarano della compagnia norvegese Norled (MS Fjordlys). |

Nessuno di questi risulta nel settore videogiochi, quindi il rischio di conflitto sembra basso, ma:

- [ ] **Registra subito** `fjordlysgames.com` (e magari `fjordlys.games`/`.studio` come difesa) e l'inoltro email `hello@fjordlysgames.com`.
- [ ] **Profili social**: prenota lo stesso nome ovunque (anche vuoti): Bluesky, X, Instagram, YouTube, TikTok, Discord, itch.io, Reddit, Threads.
- [ ] **Ricerca marchi:** [EUIPO TMview](https://www.tmdn.org/tmview) e il database USPTO per "Fjordlys" nelle classi **9** (videogiochi/software), **41** (intrattenimento) e **28** (giochi). Controlla anche le varianti "Fjordly", "Fjord Lys", "Fjordlight".
- [ ] **Registrazione del marchio** (⚖️ consulta un professionista): marchio UE tramite EUIPO (la tassa base è nell'ordine di qualche centinaio di euro per classe) o italiano tramite UIBM (più economico, protezione solo nazionale). È l'unica cosa che ti dà un vero diritto esclusivo sul nome.

## 7. Roadmap realistica (≈ 8 settimane per la pagina Coming Soon)

| Settimana | Cosa |
|---|---|
| 1 | Dominio `fjordlysgames.com` + social + email. Pubblica il sito (`site/`, vedi README). Apri Partita IVA / conferma assetto con commercialista. |
| 1–2 | Onboarding Steamworks: contratti, banca, identità, questionario fiscale (parte il conto alla rovescia dei 30 giorni). |
| 2–4 | Definisci il gioco: nome, pitch, key art, 1° trailer/GIF. Ricerca marchio. |
| 4–5 | Paga la quota 100 USD (parte l'attesa di 21 giorni). Costruisci la pagina store e gli asset. |
| 5–6 | Invia lo store in revisione (3–5 giorni lavorativi). |
| 6–8 | Pagina **Coming Soon** pubblica → raccogli wishlist. Rilascio possibile solo dopo ≥ 2 settimane + 21 giorni dalla quota. |

**Dopo:** la wishlist è il segnale più importante per il lancio; collega la pagina Steam al sito (`CONFIG.steamUrl` in `site/js/main.js` mostra il pulsante "Wishlist on Steam" automaticamente) e partecipa ai Next Fest / eventi Steam.

## 8. File di questa cartella

- `studio-avatar-184.png` — avatar dell'account partner (184 × 184).
- `studio-icon-512.png` — icona quadrata 512 × 512 da riusare per l'app finché non hai l'icona del gioco.
