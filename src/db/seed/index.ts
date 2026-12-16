import type { Exercise } from '@/domain/types';
import { normalizeSearch } from '@/lib/text';
import type { PalestraDB } from '../schema';
import { SEED_EXERCISES, SEED_VERSION } from './exercises';

/**
 * Carica o aggiorna la libreria esercizi precaricata. Idempotente:
 * aggiunge solo gli esercizi mancanti e non tocca quelli già presenti
 * (che l'utente potrebbe aver modificato o archiviato).
 */
export async function ensureSeed(db: PalestraDB): Promise<void> {
  const meta = await db.meta.get('seedVersion');
  if (typeof meta?.value === 'number' && meta.value >= SEED_VERSION) return;

  await db.transaction('rw', db.exercises, db.meta, async () => {
    const existing = new Set((await db.exercises.toCollection().primaryKeys()) as string[]);
    const t = Date.now();
    const rows: Exercise[] = SEED_EXERCISES.filter((e) => !existing.has(e.id)).map((e) => ({
      ...e,
      searchName: normalizeSearch(e.name),
      isCustom: false,
      archived: false,
      createdAt: t,
      updatedAt: t,
    }));
    await db.exercises.bulkAdd(rows);
    await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
  });
}
