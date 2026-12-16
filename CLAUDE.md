# Note per Claude

- L'utente scrive in italiano: interfaccia, commenti e messaggi di commit in italiano.
- Prima di consegnare: `npm run typecheck`, `npm test`, `npm run build`, `npx prettier --check src`.
- Pesi sempre in kg nel database; conversione kg/lb solo in `src/lib/units.ts`.
- La UI accede ai dati solo tramite `useRepos()` / hook in `src/db/hooks`, mai importando Dexie.
- Logica di calcolo in `src/lib/calc` come funzioni pure, con test accanto (`*.test.ts`).
- Cambi di schema: nuova `db.version(N)` in `src/db/schema.ts` + migrazione e test in `src/db/migrations/`.
- Pulsanti grandi (min 48px), tema scuro, contrasto alto: si usa tra una serie e l'altra.
