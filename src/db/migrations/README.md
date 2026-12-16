# Migrazioni

Ogni cambio di schema aggiunge una versione in `src/db/schema.ts`:

```ts
db.version(2)
  .stores({/* solo le tabelle con indici cambiati */})
  .upgrade((tx) => migrateV2(tx));
```

- Una funzione per versione in `vN.ts`, con test `vN.test.ts` che crea un database
  alla versione N-1 (con `fake-indexeddb`), inserisce dati, lo riapre alla versione N
  e verifica il risultato.
- Mai modificare una versione già rilasciata: si aggiunge sempre la successiva.
- Aggiornare `SCHEMA_VERSION` (usato dal backup JSON).
