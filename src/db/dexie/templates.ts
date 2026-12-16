import type { WorkoutTemplate } from '@/domain/types';
import { newId } from '@/lib/id';
import type { TemplateRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { isAlive, now, stamp } from './common';

export function createTemplateRepository(db: PalestraDB): TemplateRepository {
  const nextOrder = async () => {
    const last = await db.templates.orderBy('sortOrder').last();
    return (last?.sortOrder ?? 0) + 1;
  };

  return {
    async list(opts = {}) {
      const rows = await db.templates.orderBy('sortOrder').toArray();
      return rows.filter((t) => isAlive(t) && (opts.includeArchived || !t.archived));
    },

    async get(id) {
      const t = await db.templates.get(id);
      return isAlive(t) ? t : undefined;
    },

    async create(input) {
      const t: WorkoutTemplate = stamp({
        name: input.name,
        notes: input.notes,
        exercises: input.exercises ?? [],
        groups: input.groups ?? [],
        archived: false,
        sortOrder: await nextOrder(),
      });
      await db.templates.add(t);
      return t;
    },

    async save(t) {
      await db.templates.put({ ...t, updatedAt: now() });
    },

    async duplicate(id) {
      const src = await db.templates.get(id);
      if (!src) throw new Error('Scheda non trovata');
      // nuovi id locali per esercizi e gruppi
      const groupMap = new Map(src.groups.map((g) => [g.id, newId()]));
      const copy: WorkoutTemplate = stamp({
        ...src,
        name: `${src.name} (copia)`,
        archived: false,
        sortOrder: await nextOrder(),
        groups: src.groups.map((g) => ({ ...g, id: groupMap.get(g.id)! })),
        exercises: src.exercises.map((e) => ({
          ...e,
          id: newId(),
          groupId: e.groupId ? groupMap.get(e.groupId) : undefined,
        })),
      });
      delete copy.deletedAt;
      await db.templates.add(copy);
      return copy;
    },

    async reorder(idsInOrder) {
      const t = now();
      await db.transaction('rw', db.templates, async () => {
        await Promise.all(idsInOrder.map((id, i) => db.templates.update(id, { sortOrder: i + 1, updatedAt: t })));
      });
    },

    async setArchived(id, archived) {
      await db.templates.update(id, { archived, updatedAt: now() });
    },
  };
}
