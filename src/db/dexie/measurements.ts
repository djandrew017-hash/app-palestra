import type { BodyMeasurement } from '@/domain/types';
import Dexie from 'dexie';
import type { MeasurementRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { isAlive, now, stamp } from './common';

export function createMeasurementRepository(db: PalestraDB): MeasurementRepository {
  return {
    async list(metric, range = {}) {
      const rows = await db.measurements
        .where('[metric+measuredAt]')
        .between([metric, range.from ?? Dexie.minKey], [metric, range.to ?? Dexie.maxKey], true, true)
        .toArray();
      return rows.filter(isAlive);
    },
    async latest(metric) {
      const rows = await db.measurements
        .where('[metric+measuredAt]')
        .between([metric, Dexie.minKey], [metric, Dexie.maxKey])
        .reverse()
        .filter(isAlive)
        .limit(1)
        .toArray();
      return rows[0];
    },
    async add(m) {
      const row: BodyMeasurement = stamp({ ...m });
      await db.measurements.add(row);
      return row;
    },
    async remove(id) {
      const t = now();
      await db.measurements.update(id, { deletedAt: t, updatedAt: t });
    },
  };
}
