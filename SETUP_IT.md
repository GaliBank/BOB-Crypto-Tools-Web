# BOB Crypto Tools 4.0 — Pubblicazione gratuita
## 1. Repository separato
Apri https://github.com/new dopo aver effettuato l'accesso a GaliBank.
- Repository name: BOB-Crypto-Tools-Web
- Description: Free read-only multichain crypto tools for the GaliBank community — Public Web Beta.
- Visibility: Public (solo versione web)
- Add README: No (è già qui)
- .gitignore e License: lascia vuoti, eventuale licenza da decidere separatamente.
Crea il repository. Il progetto BOB-Crypto-Tools-iOS deve rimanere privato.
Estrai lo ZIP sul PC. Su GitHub usa uploading an existing file / Add file > Upload files; trascina i file CONTENUTI nella cartella estratta (inclusa assets/ e tests/), non lo ZIP. Commit: Publish BOB Crypto Tools 4.0 web beta. Verifica index.html alla radice.
## 2. Attiva Pages
Repository Settings > Pages > Build and deployment. Source: Deploy from a branch. Branch: main, / (root). Save. Nessuna configurazione di GitHub Actions a pagamento necessaria. Attendi che GitHub confermi il deployment e prova il suo URL .github.io.
## 3. Verifica il dominio prima di collegarlo
Nelle impostazioni dell'account GaliBank, Pages, verifica bob.galibankonline.org (o il dominio genitore). GitHub mostra un record DNS TXT dedicato: copia ESATTAMENTE nome e valore mostrati, senza inventarli. Nel provider DNS aggiungi il TXT, attendi propagazione, poi completa Verify su GitHub.
Nelle impostazioni Pages del nuovo repository, Custom domain: bob.galibankonline.org, Save.
Dopo che il dominio è impostato su GitHub, nel pannello DNS Wix (se gestisce i DNS del dominio) aggiungi un record:
- Tipo: CNAME
- Nome host: bob (Wix può mostrare bob.galibankonline.org)
- Valore: galibank.github.io
Non inserire https:// né il nome del repository. Non modificare www, radice, record MX, SPF, DKIM o altri record. Se bob ha già un record, fermati e verifica prima di sostituirlo. Se Wix non gestisce i DNS, usa il provider autorevole.
Attendi che Pages confermi DNS e certficato, poi seleziona Enforce HTTPS. Non ignorare avvisi TLS.
## 4. Collaudo PRIMA dell'annuncio
Apri https://bob.galibankonline.org in navigazione privata/da un dispositivo senza accesso GitHub.
- Verifica Home, Markets, refresh, BSC/SOL e prezzo aggiornato; controlla i timestamp.
- Prova Wallets con soli indirizzi pubblici e confronta con gli explorer.
- Verifica Scanner con le scorciatoie NAT9481; controlla eventuali errori CORS/rate limit.
- Testa installazione iPhone: Safari > Condividi > Aggiungi alla schermata Home (Apri come app web, se disponibile).
- Android: menu Chrome > Installa app/Aggiungi alla schermata Home.
- Apri dall'icona e verifica riavvio/offline: l'interfaccia può restare disponibile, non le quotazioni.
Non annunciare un URL o QR prima che HTTPS e queste verifiche siano completate.
## Costi
GitHub Free + GitHub Pages per questo progetto informativo gratuito: nessun nuovo abbonamento scelto. Il dominio Wix è quello già esistente; non acquistare nuovi domini o servizi.
I provider di dati gratuiti hanno limiti e possono cambiare policy. Non configurare piani a pagamento.
