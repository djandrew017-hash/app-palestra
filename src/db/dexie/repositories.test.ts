import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDb, createRepositories, initData, type PalestraDB } from '@/db';
import type { Repositories } from '@/db/repositories';
import { SEED_EXERCISES } from '@/db/seed/exercises';

let db: PalestraDB;
let repo: Repositories;
let n = 0;

beforeEach(async () => {
  db = createDb(`test-${++n}`);
  await initData(db);
  repo = createRepositories(db);
});
afterEach(async () => {
  db.close();
  await db.delete();
});

describe('libreria esercizi', () => {
  it('carica gli esercizi precaricati una sola volta', async () => {
    expect(await db.exercises.count()).toBe(SEED_EXERCISES.length);
    await initData(db);
    expect(await db.exercises.count()).toBe(SEED_EXERCISES.length);
  });
  it('ricerca senza accenti e filtri', async () => {
    const r = await repo.exercises.list({ query: 'panca incl' });
    expect(r.map((e) => e.id)).toContain('seed:panca-inclinata');
    const m = await repo.exercises.list({ muscle: 'polpacci', equipment: 'macchina' });
    expect(m.length).toBeGreaterThan(0);
    expect(m.every((e) => e.primaryMuscle === 'polpacci' && e.equipment === 'macchina')).toBe(true);
  });
  it('esercizi personalizzati e archiviazione', async () => {
    const e = await repo.exercises.create({
      name: 'Panca Larsen',
      primaryMuscle: 'petto',
      secondaryMuscles: [],
      equipment: 'bilanciere',
      trackingType: 'weight_reps',
    });
    expect(e.isCustom).toBe(true);
    await repo.exercises.setArchived(e.id, true);
    expect((await repo.exercises.list({ query: 'larsen' })).length).toBe(0);
    expect((await repo.exercises.list({ query: 'larsen', includeArchived: true })).length).toBe(1);
  });
});

describe('sessioni', () => {
  async function doSession(weight: number, reps: number[]) {
    const tpl = await repo.templates.create({
      name: 'Test',
      exercises: [
        { id: 'x', exerciseId: 'seed:panca-piana', warmupSets: 0, targetSets: reps.length, repMin: 6, repMax: 8 },
      ],
    });
    const s = await repo.sessions.start({ templateId: tpl.id });
    const { sets } = (await repo.sessions.get(s.id))!;
    for (const [i, set] of sets.entries()) {
      await repo.sessions.upsertSet({
        ...set,
        weightKg: weight,
        reps: reps[i],
        completed: true,
        completedAt: Date.now(),
      });
    }
    return { session: s, result: await repo.sessions.finish(s.id) };
  }

  it('crea le serie dalla scheda e calcola il riepilogo', async () => {
    const { session, result } = await doSession(100, [8, 8, 6]);
    expect(session.exercises).toHaveLength(1);
    expect(result.summary.totalVolumeKg).toBe(2200);
    expect(result.summary.completedSets).toBe(3);
    expect(result.summary.setsByMuscle.petto).toBe(3);
    expect(result.records).toEqual([]); // prima volta: nessun record "battuto"
    expect(await repo.sessions.getActive()).toBeUndefined();
  });

  it('ultima volta e record battuti', async () => {
    await doSession(100, [8, 8, 6]);
    const last = await repo.sessions.lastPerformance('seed:panca-piana');
    expect(last.map((s) => s.reps)).toEqual([8, 8, 6]);
    const { result } = await doSession(102.5, [8, 8, 6]);
    expect(result.records.map((r) => r.type).sort()).toEqual(['max_e1rm', 'max_session_volume', 'max_weight']);
    const records = await repo.records.forExercise('seed:panca-piana');
    expect(records.find((r) => r.type === 'max_weight')?.value).toBe(102.5);
  });

  it('le serie non completate non entrano nello storico', async () => {
    const tpl = await repo.templates.create({
      name: 'T',
      exercises: [{ id: 'x', exerciseId: 'seed:squat', warmupSets: 1, targetSets: 3 }],
    });
    const s = await repo.sessions.start({ templateId: tpl.id });
    const { sets } = (await repo.sessions.get(s.id))!;
    expect(sets.map((x) => x.type)).toEqual(['warmup', 'normal', 'normal', 'normal']);
    await repo.sessions.upsertSet({ ...sets[1]!, weightKg: 100, reps: 5, completed: true });
    await repo.sessions.finish(s.id);
    expect((await repo.sessions.get(s.id))!.sets).toHaveLength(1);
  });

  it('una sola sessione attiva alla volta', async () => {
    const a = await repo.sessions.start();
    const b = await repo.sessions.start();
    expect(b.id).toBe(a.id);
    await repo.sessions.discard(a.id);
    expect(await repo.sessions.getActive()).toBeUndefined();
  });
});

describe('dati demo e backup', () => {
  it('carica e rimuove i dati demo', async () => {
    await repo.demo.load();
    expect(await repo.demo.hasDemoData()).toBe(true);
    const sessions = await repo.sessions.listCompleted();
    expect(sessions.length).toBeGreaterThan(20);
    expect(sessions.every((s) => s.summary && s.summary.totalVolumeKg > 0)).toBe(true);
    expect((await repo.records.forExercise('seed:squat')).length).toBeGreaterThan(0);
    expect((await repo.programs.getActive())?.name).toBe('Push / Pull / Legs');
    await repo.demo.clear();
    expect(await repo.demo.hasDemoData()).toBe(false);
    expect(await db.sets.count()).toBe(0);
    expect(await db.records.count()).toBe(0);
  });

  it('esporta e reimporta un backup completo', async () => {
    await repo.demo.load();
    const before = await db.sets.count();
    const blob = await repo.backup.exportJson();
    await repo.demo.clear();
    const report = await repo.backup.importJson(blob, 'replace');
    expect(report.counts.sets).toBe(before);
    expect(await db.sets.count()).toBe(before);
    const csv = await (await repo.backup.exportCsv()).text();
    expect(csv.split('\r\n').length).toBe(before + 1);
    expect(await repo.backup.lastBackupAt()).toBeTypeOf('number');
  });

  it('unisce un backup senza duplicare', async () => {
    await repo.demo.load();
    const blob = await repo.backup.exportJson();
    const before = await db.sets.count();
    await repo.backup.importJson(blob, 'merge');
    expect(await db.sets.count()).toBe(before);
  });

  it('rifiuta file non validi', async () => {
    await expect(repo.backup.importJson(new Blob(['{"x":1}']), 'replace')).rejects.toThrow('non valido');
  });

  it('cancella tutto e ricarica la libreria', async () => {
    await repo.demo.load();
    await repo.backup.resetAll();
    expect(await db.sessions.count()).toBe(0);
    expect(await db.exercises.count()).toBe(SEED_EXERCISES.length);
  });
});
