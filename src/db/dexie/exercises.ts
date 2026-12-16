import type { Exercise, NewExercise } from '@/domain/types';
import { normalizeSearch } from '@/lib/text';
import type { ExerciseFilter, ExerciseRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { isAlive, now, stamp } from './common';

export function createExerciseRepository(db: PalestraDB): ExerciseRepository {
  return {
    async list(filter: ExerciseFilter = {}) {
      const q = filter.query ? normalizeSearch(filter.query) : '';
      const terms = q.split(' ').filter(Boolean);
      const base = filter.muscle
        ? db.exercises.where('primaryMuscle').equals(filter.muscle)
        : filter.equipment
          ? db.exercises.where('equipment').equals(filter.equipment)
          : db.exercises.toCollection();
      const rows = await base
        .filter(
          (e) =>
            isAlive(e) &&
            (filter.includeArchived || !e.archived) &&
            (!filter.equipment || e.equipment === filter.equipment) &&
            terms.every((t) => e.searchName.includes(t)),
        )
        .toArray();
      return rows.sort((a, b) => a.name.localeCompare(b.name, 'it'));
    },

    async get(id) {
      const e = await db.exercises.get(id);
      return isAlive(e) ? e : undefined;
    },

    async getMany(ids) {
      const rows = await db.exercises.bulkGet([...new Set(ids)]);
      return new Map(rows.filter((e): e is Exercise => !!e).map((e) => [e.id, e]));
    },

    async create(input: NewExercise) {
      const ex: Exercise = stamp({
        ...input,
        searchName: normalizeSearch(input.name),
        isCustom: true,
        archived: input.archived ?? false,
      });
      await db.exercises.add(ex);
      return ex;
    },

    async update(id, patch) {
      const changes: Partial<Exercise> = { ...patch, updatedAt: now() };
      if (patch.name !== undefined) changes.searchName = normalizeSearch(patch.name);
      await db.exercises.update(id, changes);
    },

    async setArchived(id, archived) {
      await db.exercises.update(id, { archived, updatedAt: now() });
    },
  };
}
