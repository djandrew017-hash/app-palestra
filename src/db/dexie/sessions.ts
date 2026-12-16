import Dexie from 'dexie';
import type { Session, SessionExercise, SessionSummary, SetEntry } from '@/domain/types';
import { recordsBrokenInSession } from '@/lib/calc/records';
import { setsByMuscle, totalVolume } from '@/lib/calc/volume';
import { newId } from '@/lib/id';
import type { FinishResult, RecordRepository, SessionRepository, SettingsRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { isAlive, now, stamp } from './common';
import { historySetsForExercise, recordId } from './records';

export function createSessionRepository(
  db: PalestraDB,
  deps: { records: RecordRepository; settings: SettingsRepository },
): SessionRepository {
  const getActive = async () => {
    const rows = await db.sessions.where('status').equals('active').filter(isAlive).toArray();
    return rows.sort((a, b) => b.startedAt - a.startedAt)[0];
  };

  const sessionSets = async (sessionId: string) =>
    (await db.sets.where('sessionId').equals(sessionId).filter(isAlive).toArray()).sort((a, b) => a.order - b.order);

  async function buildSummary(session: Session, sets: SetEntry[]): Promise<SessionSummary> {
    const done = sets.filter((s) => s.completed);
    const exercises = await db.exercises.bulkGet([...new Set(done.map((s) => s.exerciseId))]);
    const exMap = new Map(exercises.filter((e) => !!e).map((e) => [e!.id, e!]));
    const exerciseIds = [...new Set(done.map((s) => s.exerciseId))];
    const prIds: string[] = [];
    for (const exerciseId of exerciseIds) {
      const history = await historySetsForExercise(db, exerciseId);
      const own = done.filter((s) => s.exerciseId === exerciseId);
      const all = [...history.filter((s) => s.sessionId !== session.id), ...own];
      for (const r of recordsBrokenInSession(all, session.id, session.startedAt)) prIds.push(recordId(exerciseId, r));
    }
    const end = session.endedAt ?? now();
    return {
      durationSec: Math.max(0, Math.round((end - session.startedAt) / 1000)),
      totalVolumeKg: totalVolume(done),
      completedSets: done.filter((s) => s.type !== 'warmup').length,
      setsByMuscle: setsByMuscle(done, exMap),
      prIds,
    };
  }

  return {
    getActive,

    async start(input = {}) {
      const existing = await getActive();
      if (existing) return existing;

      const settings = await deps.settings.get();
      let templateId = input.templateId;
      let programSlotIndex: number | undefined;
      if (input.programId && !templateId) {
        const program = await db.programs.get(input.programId);
        if (program && program.slots.length > 0) {
          // salta i giorni di riposo fino al prossimo allenamento
          for (let i = 0; i < program.slots.length; i++) {
            const idx = (program.nextSlotIndex + i) % program.slots.length;
            const slot = program.slots[idx]!;
            if (slot.kind === 'workout') {
              templateId = slot.templateId;
              programSlotIndex = idx;
              break;
            }
          }
        }
      }

      const template = templateId ? await db.templates.get(templateId) : undefined;
      const startedAt = now();
      const groupMap = new Map((template?.groups ?? []).map((g) => [g.id, newId()]));
      const exIds = (template?.exercises ?? []).map((e) => e.exerciseId);
      const exRows = await db.exercises.bulkGet(exIds);
      const exMap = new Map(exRows.filter((e) => !!e).map((e) => [e!.id, e!]));

      const exercises: SessionExercise[] = [];
      const sets: SetEntry[] = [];
      for (const te of template?.exercises ?? []) {
        const se: SessionExercise = {
          id: newId(),
          exerciseId: te.exerciseId,
          groupId: te.groupId ? groupMap.get(te.groupId) : undefined,
          restSec: te.restSec ?? exMap.get(te.exerciseId)?.defaultRestSec ?? settings.defaultRestSec,
          targets: {
            targetSets: te.targetSets,
            repMin: te.repMin,
            repMax: te.repMax,
            targetDurationSec: te.targetDurationSec,
            targetRpe: te.targetRpe,
          },
          notes: te.notes,
        };
        exercises.push(se);
        const types: SetEntry['type'][] = [
          ...Array<SetEntry['type']>(te.warmupSets).fill('warmup'),
          ...Array<SetEntry['type']>(te.targetSets).fill('normal'),
        ];
        types.forEach((type, order) =>
          sets.push(
            stamp({
              sessionId: '',
              sessionExerciseId: se.id,
              exerciseId: te.exerciseId,
              performedAt: startedAt,
              order,
              type,
              completed: false,
            }),
          ),
        );
      }

      const session: Session = stamp({
        status: 'active' as const,
        name: input.name ?? template?.name ?? 'Allenamento libero',
        templateId,
        programId: input.programId,
        programSlotIndex,
        startedAt,
        exercises,
        groups: (template?.groups ?? []).map((g) => ({ ...g, id: groupMap.get(g.id)! })),
      });
      for (const s of sets) s.sessionId = session.id;

      await db.transaction('rw', db.sessions, db.sets, async () => {
        await db.sessions.add(session);
        await db.sets.bulkAdd(sets);
      });
      return session;
    },

    async update(id, patch) {
      await db.sessions.update(id, { ...patch, updatedAt: now() });
    },

    async upsertSet(set) {
      await db.sets.put({ ...set, updatedAt: now() });
    },

    async deleteSet(id) {
      await db.sets.delete(id);
    },

    finish(id): Promise<FinishResult> {
      // atomica: riepilogo, record e programma si aggiornano insieme o per niente
      return db.transaction('rw', [db.sessions, db.sets, db.records, db.programs, db.exercises], async () => {
        const session = await db.sessions.get(id);
        if (!session) throw new Error('Sessione non trovata');
        const endedAt = now();
        // le serie mai completate non entrano nello storico
        const all = await sessionSets(id);
        const incomplete = all.filter((s) => !s.completed).map((s) => s.id);
        await db.sets.bulkDelete(incomplete);
        const sets = all.filter((s) => s.completed);

        const closed: Session = { ...session, status: 'completed', endedAt, restTimer: undefined };
        const summary = await buildSummary(closed, sets);
        await db.sessions.put({ ...closed, summary, updatedAt: endedAt });

        const exerciseIds = [...new Set(sets.map((s) => s.exerciseId))];
        await deps.records.recomputeForExercises(exerciseIds);
        if (session.programId) {
          const program = await db.programs.get(session.programId);
          if (program && program.slots.length > 0) {
            const base = session.programSlotIndex ?? program.nextSlotIndex;
            await db.programs.update(program.id, {
              nextSlotIndex: (base + 1) % program.slots.length,
              updatedAt: endedAt,
            });
          }
        }
        const prSet = new Set(summary.prIds);
        const records = (await deps.records.forSession(id)).filter((r) => prSet.has(r.id));
        return { summary, records };
      });
    },

    async discard(id) {
      await db.transaction('rw', db.sessions, db.sets, async () => {
        await db.sets.where('sessionId').equals(id).delete();
        await db.sessions.update(id, { status: 'discarded', endedAt: now(), restTimer: undefined, updatedAt: now() });
      });
    },

    async get(id) {
      const session = await db.sessions.get(id);
      if (!isAlive(session)) return undefined;
      return { session, sets: await sessionSets(id) };
    },

    async listCompleted(range = {}) {
      const rows = await db.sessions
        .where('startedAt')
        .between(range.from ?? Dexie.minKey, range.to ?? Dexie.maxKey, true, true)
        .filter((s) => isAlive(s) && s.status === 'completed')
        .reverse()
        .toArray();
      return rows;
    },

    async lastPerformance(exerciseId, opts = {}) {
      const exclude = new Set((await db.sessions.where('status').equals('active').primaryKeys()) as string[]);
      if (opts.excludeSessionId) exclude.add(opts.excludeSessionId);
      const latest = await db.sets
        .where('[exerciseId+performedAt]')
        .between([exerciseId, Dexie.minKey], [exerciseId, Dexie.maxKey])
        .reverse()
        .filter((s) => isAlive(s) && s.completed && !exclude.has(s.sessionId))
        .first();
      if (!latest) return [];
      const rows = await db.sets
        .where('sessionId')
        .equals(latest.sessionId)
        .filter((s) => isAlive(s) && s.completed && s.exerciseId === exerciseId)
        .toArray();
      return rows.sort((a, b) => a.order - b.order);
    },

    async setsForExercise(exerciseId, page) {
      const exclude = new Set((await db.sessions.where('status').equals('active').primaryKeys()) as string[]);
      return db.sets
        .where('[exerciseId+performedAt]')
        .between([exerciseId, Dexie.minKey], [exerciseId, page.before ?? Dexie.maxKey], true, false)
        .reverse()
        .filter((s) => isAlive(s) && s.completed && !exclude.has(s.sessionId))
        .limit(page.limit)
        .toArray();
    },

    async recomputeSummary(id) {
      const session = await db.sessions.get(id);
      if (!session || session.status !== 'completed') return;
      const sets = (await sessionSets(id)).filter((s) => s.completed);
      await deps.records.recomputeForExercises([...new Set(sets.map((s) => s.exerciseId))]);
      const summary = await buildSummary(session, sets);
      await db.sessions.update(id, { summary, updatedAt: now() });
    },

    async remove(id) {
      const t = now();
      const sets = await sessionSets(id);
      await db.transaction('rw', db.sessions, db.sets, async () => {
        await db.sessions.update(id, { deletedAt: t, updatedAt: t });
        await db.sets.bulkUpdate(sets.map((s) => ({ key: s.id, changes: { deletedAt: t, updatedAt: t } })));
      });
      await deps.records.recomputeForExercises([...new Set(sets.map((s) => s.exerciseId))]);
    },
  };
}
