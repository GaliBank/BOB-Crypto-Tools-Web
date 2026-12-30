# BOB 4.2 Web — aggiornamento del sito esistente

Non creare un repository nuovo, non modificare DNS o GitHub Pages, non attivare piani a pagamento. Il sito 4.1 rimane online fino al tuo commit.

1. Apri https://github.com/GaliBank/BOB-Crypto-Tools-Web. Conserva uno ZIP della versione 4.1 (Code > Download ZIP) o annota il commit attuale. Se trovi modifiche successive alla 4.1, confrontale prima di sostituire i file.
2. Estrai questo ZIP in una cartella separata. In GitHub scegli Add file > Upload files; trascina i file e le cartelle contenuti nello ZIP, non lo ZIP stesso né la cartella che lo contiene.
3. Controlla che index.html, app.js, core.js, api.js, styles.css, sw.js, manifest.webmanifest siano nella radice; gli assets nella cartella assets, i test nella cartella tests. Lascia .nojekyll e CNAME esistenti (il file CNAME fornito contiene bob.galibankonline.org). Non caricare file iOS, chiavi o bot.
4. Commit: BOB Crypto Tools 4.2 - Three Pool Multichain Update. Attendi che il deployment Pages abbia esito positivo. Lascia Enforce HTTPS attivo.
5. Visita https://bob.galibankonline.org/ e verifica 4.2. Se non appare subito, ricarica e chiudi/riapri la Web App; il service worker si aggiorna automaticamente quando il browser lo controlla. Non cancellare i dati del sito o disinstallare l'app per forzare l'aggiornamento: perderesti i dati locali. La reinstallazione non dovrebbe essere necessaria.
6. Verifica le cinque schermate, prezzi BSC/SOL per tutte e tre le pool, totale liquidità e volume 3/3, spread, calcolatrice, refresh, preferiti, lingua, scanner e wallet salvati dalla 4.1. Effettua due refresh distanziati di almeno un minuto per verificare lo storico. Verifica anche offline e ritorno online. Non condividere indirizzi privati o seed phrase.
7. Testa la Web App installata sul tuo iPhone e in un browser desktop. Verifica che il dominio, HTTPS e PWA siano regolari e che i fornitori rispondano. I 13 test automatizzati hanno usato risposte simulate, non i prezzi reali. Il test browser non è partito perché Chromium non era disponibile; il controllo sul sito pubblicato è necessario. Se qualcosa non funziona, non annunciare la 4.2: ripristina il precedente commit preservando il CNAME.

Costi: nessun server, abbonamento, API key o acquisto in-app aggiunti. GitHub Pages sul repository pubblico nell'ambito dei suoi limiti, e dominio esistente (eventuale costo di rinnovo invariato). Nessun workflow nuovo da attivare. I provider pubblici possono limitare le richieste.
