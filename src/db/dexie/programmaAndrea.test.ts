import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDb, createRepositories, initData, type PalestraDB } from '@/db';
import type { Repositories } from '@/db/repositories';
import { SCHEMA_VERSION } from '@/db/schema';

const json = readFileSync(resolve(__dirname, '../../../programma-andrea.json'), 'utf8');
const file = () => new Blob([json], { type: 'application/json' });

const POSTURA = ['Chin tuck', 'Estensione toracica su panca', 'Reverse pec deck'];

let db: PalestraDB;
let repo: Repositories;
let n = 0;

beforeEach(async () => {
  db = createDb(`programma-andrea-${++n}`);
  await initData(db); // database vuoto: solo la libreria precaricata
  repo = createRepositories(db);
});
afterEach(async () => {
  db.close();
  await db.delete();
});

describe('programma-andrea.json', () => {
  it('ha lo stesso formato e la stessa versione del backup completo', () => {
    const data = JSON.parse(json) as { app: string; schemaVersion: number };
    expect(data.app).toBe('palestra');
    expect(data.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('importato con "Unisci" crea esercizi, schede e programma', async () => {
    const before = await db.exercises.count();
    await repo.backup.importJson(file(), 'merge');

    // esercizi personalizzati aggiunti alla libreria
    const custom = (await repo.exercises.list()).filter((e) => e.isCustom);
    expect(custom.map((e) => e.name).sort()).toEqual(
      [
        'Camminata in salita su tapis',
        'Chin tuck',
        'Estensione toracica su panca',
        'Pushdown a un braccio al cavo presa inversa',
        'Row machine presa larga',
      ].sort(),
    );
    expect(await db.exercises.count()).toBe(before + 5);
    expect((await repo.exercises.list({ query: 'chin tuck' }))[0]?.trackingType).toBe('reps');

    // quattro schede, ognuna con esercizi esistenti
    const templates = await repo.templates.list();
    expect(templates.map((t) => t.name)).toEqual(['Push', 'Pull', 'Legs', 'Upper']);
    const exById = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    for (const t of templates) {
      for (const te of t.exercises) expect(exById.has(te.exerciseId), `${t.name}: ${te.exerciseId}`).toBe(true);
    }
    const count = Object.fromEntries(templates.map((t) => [t.name, t.exercises.length]));
    expect(count).toEqual({ Push: 10, Pull: 9, Legs: 7, Upper: 10 });

    // riscaldamento postura come primi 3 esercizi di Push, Pull e Upper
    for (const name of ['Push', 'Pull', 'Upper']) {
      const t = templates.find((x) => x.name === name)!;
      expect(t.exercises.slice(0, 3).map((te) => exById.get(te.exerciseId)?.name)).toEqual(POSTURA);
    }
    const legs = templates.find((t) => t.name === 'Legs')!;
    expect(exById.get(legs.exercises[0]!.exerciseId)?.name).toBe('Squat con bilanciere');

    // dettagli di una riga
    const panca = templates.find((t) => t.name === 'Push')!.exercises[3]!;
    expect(panca).toMatchObject({
      exerciseId: 'seed:panca-piana',
      targetSets: 4,
      warmupSets: 2,
      repMin: 5,
      repMax: 8,
      targetRpe: 8,
      restSec: 180,
      notes: 'Partenza 40 kg',
    });

    // programma attivo, 4 schede in sequenza senza riposi, prossimo = Pull
    const p = await repo.programs.getActive();
    expect(p?.name).toBe('Push Pull Legs Upper');
    expect(p?.slots).toHaveLength(4);
    expect(p?.slots.every((s) => s.kind === 'workout')).toBe(true);
    const names = p!.slots.map((s) => (s.kind === 'workout' ? templates.find((t) => t.id === s.templateId)?.name : ''));
    expect(names).toEqual(['Push', 'Pull', 'Legs', 'Upper']);
    expect(names[p!.nextSlotIndex]).toBe('Pull');
    expect(p?.notes).toContain('Non più di 2 giorni di fila');
  });

  it('reimportarlo non crea doppioni', async () => {
    await repo.backup.importJson(file(), 'merge');
    await repo.backup.importJson(file(), 'merge');
    expect((await repo.templates.list()).length).toBe(4);
    expect((await repo.programs.list()).length).toBe(1);
    expect((await repo.exercises.list()).filter((e) => e.isCustom)).toHaveLength(5);
  });

  it('diventa l’unico programma attivo', async () => {
    const old = await repo.programs.create({ name: 'Vecchio', slots: [] });
    await repo.programs.setActive(old.id);
    await repo.backup.importJson(file(), 'merge');
    const active = (await repo.programs.list()).filter((p) => p.isActive);
    expect(active.map((p) => p.name)).toEqual(['Push Pull Legs Upper']);
  });
});
