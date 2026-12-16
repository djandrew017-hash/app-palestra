# Palestra

Web app mobile-first per registrare gli allenamenti in palestra. Funziona offline, si installa
sul telefono come un'app (PWA) e tiene tutti i dati sul dispositivo (IndexedDB).

## Provarla

```bash
npm install
npm run dev          # sviluppo su http://localhost:5173
npm run build        # build di produzione in dist/
npm run preview      # serve la build (service worker attivo) su http://localhost:4173
npm test             # test Vitest
```

Per provarla sul telefono serve HTTPS (service worker, installazione, Wake Lock): usa la
versione pubblicata su https://djandrew017-hash.github.io/app-palestra/ oppure un tunnel HTTPS verso `npm run preview`.

Al primo avvio vai in **Profilo → Carica dati di esempio** per avere schede, un programma
Push/Pull/Legs e circa 8 settimane di storico finto. Si rimuovono con un tocco.

## Pubblicazione

Il workflow `.github/workflows/deploy.yml` esegue test e build a ogni push su `main` e pubblica
su GitHub Pages (`https://<utente>.github.io/app-palestra/`). Richiede Pages attivo con sorgente
"GitHub Actions" (Settings → Pages).

## Struttura

```
src/
  app/          shell: router, barra in basso, provider, avviso aggiornamenti
  domain/       tipi delle entità e costanti (etichette italiane, impostazioni di default)
  db/
    schema.ts   database Dexie e versioni dello schema
    migrations/ migrazioni tra versioni (vedi README lì dentro)
    seed/       ~100 esercizi precaricati e dati di esempio
    repositories/  interfacce del livello dati (contratti)
    dexie/      implementazioni Dexie dei repository (+ test con fake-indexeddb)
    hooks/      hook React reattivi (useLiveQuery)
  lib/
    calc/       logica pura testata: 1RM (Epley), volume, record, progressione, dischi, streak
  hooks/        hook di piattaforma (Wake Lock, orologio)
  components/   UI condivisa
  features/     una cartella per area: home, workouts, session, history, stats, settings
```

Convenzioni: pesi sempre salvati in kg (la conversione in lb è solo di visualizzazione), tempi
in secondi, date in millisecondi. Ogni record ha `id` UUID, `createdAt`, `updatedAt` e
`deletedAt` (soft delete) per una futura sincronizzazione cloud. L'interfaccia usa solo le
interfacce in `db/repositories`, mai Dexie direttamente.

## Fasi

1. ✅ Setup, PWA, schema database, dati di esempio
2. ✅ Libreria esercizi, schede (superserie/circuiti, drag & drop), programmi a rotazione
3. ✅ Sessione live: ultimi valori, timer di recupero, dischi, progressione, riepilogo
4. ✅ Storico: lista, calendario, sessioni modificabili, storico per esercizio
5. ✅ Statistiche: 1RM, peso massimo, volume, record, serie per muscolo, heatmap, misure corporee
6. ✅ Impostazioni complete, backup JSON (esporta/importa), CSV, cancellazione dati
