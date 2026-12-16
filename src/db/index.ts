import type { Repositories } from './repositories';
import { createDb, type PalestraDB } from './schema';
import { ensureSeed } from './seed';
import { createBackupService } from './dexie/backup';
import { createExerciseRepository } from './dexie/exercises';
import { createMeasurementRepository } from './dexie/measurements';
import { createProgramRepository } from './dexie/programs';
import { createRecordRepository } from './dexie/records';
import { createSessionRepository } from './dexie/sessions';
import { createSettingsRepository } from './dexie/settings';
import { createTemplateRepository } from './dexie/templates';
import { createDemoService } from './seed/demo';

export function createRepositories(db: PalestraDB): Repositories {
  const settings = createSettingsRepository(db);
  const records = createRecordRepository(db);
  const sessions = createSessionRepository(db, { records, settings });
  return {
    exercises: createExerciseRepository(db),
    templates: createTemplateRepository(db),
    programs: createProgramRepository(db),
    sessions,
    records,
    measurements: createMeasurementRepository(db),
    settings,
    backup: createBackupService(db),
    demo: createDemoService(db, { sessions, records }),
  };
}

/** Apre il database, carica la libreria esercizi e chiede lo storage persistente. */
export async function initData(db: PalestraDB): Promise<void> {
  await db.open();
  await ensureSeed(db);
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    navigator.storage
      .persisted()
      .then((p) => (p ? true : navigator.storage.persist()))
      .catch(() => undefined);
  }
}

export { createDb };
export type { PalestraDB };
