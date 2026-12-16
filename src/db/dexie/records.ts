import Dexie from 'dexie';
import type { PersonalRecord, SetEntry } from '@/domain/types';
import { computeRecords, recordKey, type RecordCandidate } from '@/lib/calc/records';
import type { RecordRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { isAlive, now } from './common';

/** Id stabile di un record: esercizio + tipo (+ peso). */
export const recordId = (exerciseId: string, r: Pick<RecordCandidate, 'type' | 'weightKg'>) =>
  `${exerciseId}|${recordKey(r)}`;

/** Serie valide per i record: vive, completate, di sessioni non in corso. */
export async function historySetsForExercise(db: PalestraDB, exerciseId: string): Promise<SetEntry[]> {
  const active = await db.sessions.where('status').equals('active').primaryKeys();
  const exclude = new Set(active);
  return db.sets
    .where('[exerciseId+performedAt]')
    .between([exerciseId, Dexie.minKey], [exerciseId, Dexie.maxKey])
    .filter((s) => isAlive(s) && s.completed && !exclude.has(s.sessionId))
    .toArray();
}

export function createRecordRepository(db: PalestraDB): RecordRepository {
  return {
    async forExercise(exerciseId) {
      return db.records
        .where('[exerciseId+type]')
        .between([exerciseId, Dexie.minKey], [exerciseId, Dexie.maxKey])
        .toArray();
    },

    async forSession(sessionId) {
      return db.records.where('sessionId').equals(sessionId).toArray();
    },

    async recomputeForExercises(exerciseIds) {
      for (const exerciseId of new Set(exerciseIds)) {
        const sets = await historySetsForExercise(db, exerciseId);
        const t = now();
        const rows: PersonalRecord[] = computeRecords(sets).map((r) => ({
          id: recordId(exerciseId, r),
          exerciseId,
          type: r.type,
          value: r.value,
          weightKg: r.weightKg,
          setId: r.setId,
          sessionId: r.sessionId,
          achievedAt: r.achievedAt,
          createdAt: t,
          updatedAt: t,
        }));
        // I record sono una cache ricalcolabile: si sostituiscono in blocco
        await db.transaction('rw', db.records, async () => {
          await db.records
            .where('[exerciseId+type]')
            .between([exerciseId, Dexie.minKey], [exerciseId, Dexie.maxKey])
            .delete();
          await db.records.bulkPut(rows);
        });
      }
    },
  };
}
