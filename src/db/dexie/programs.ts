import type { Program } from '@/domain/types';
import type { ProgramRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { isAlive, now, stamp } from './common';

export function createProgramRepository(db: PalestraDB): ProgramRepository {
  return {
    async list(opts = {}) {
      const rows = await db.programs.toArray();
      return rows
        .filter((p) => isAlive(p) && (opts.includeArchived || !p.archived))
        .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name, 'it'));
    },

    async get(id) {
      const p = await db.programs.get(id);
      return isAlive(p) ? p : undefined;
    },

    async getActive() {
      // isActive è booleano: IndexedDB non indicizza i booleani, quindi filtriamo
      const rows = await db.programs.filter((p) => p.isActive && isAlive(p) && !p.archived).toArray();
      return rows[0];
    },

    async create(input) {
      const p: Program = stamp({
        name: input.name,
        slots: input.slots,
        durationWeeks: input.durationWeeks,
        archived: false,
        isActive: false,
        nextSlotIndex: 0,
      });
      await db.programs.add(p);
      return p;
    },

    async save(p) {
      await db.programs.put({ ...p, updatedAt: now() });
    },

    async setActive(id) {
      const t = now();
      await db.transaction('rw', db.programs, async () => {
        const all = await db.programs.toArray();
        for (const p of all) {
          const active = p.id === id;
          if (p.isActive !== active) {
            await db.programs.update(p.id, { isActive: active, startedAt: active ? t : p.startedAt, updatedAt: t });
          }
        }
      });
    },

    async advance(id) {
      await db.programs
        .where('id')
        .equals(id)
        .modify((p) => {
          if (p.slots.length === 0) return;
          p.nextSlotIndex = (p.nextSlotIndex + 1) % p.slots.length;
          p.updatedAt = now();
        });
    },

    async setArchived(id, archived) {
      await db.programs.update(
        id,
        archived ? { archived, isActive: false, updatedAt: now() } : { archived, updatedAt: now() },
      );
    },
  };
}
