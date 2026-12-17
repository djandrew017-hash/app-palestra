import type { Exercise, Session, SetEntry } from '@/domain/types';
import { SET_TYPE_LABELS } from '@/domain/constants';
import type { BackupService, ImportReport } from '../repositories';
import { SCHEMA_VERSION, TABLES, type PalestraDB, type TableName } from '../schema';
import { ensureSeed } from '../seed';

export interface BackupFile {
  app: 'palestra';
  schemaVersion: number;
  exportedAt: string;
  tables: Partial<Record<TableName, unknown[]>>;
}

function csvCell(v: unknown): string {
  if (v === undefined || v === null) return '';
  const s = String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function createBackupService(db: PalestraDB): BackupService {
  return {
    async exportJson() {
      const tables: BackupFile['tables'] = {};
      await db.meta.put({ key: 'lastBackupAt', value: Date.now() });
      await db.transaction(
        'r',
        TABLES.map((t) => db.table(t)),
        async () => {
          for (const t of TABLES) tables[t] = await db.table(t).toArray();
        },
      );
      const file: BackupFile = {
        app: 'palestra',
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        tables,
      };
      return new Blob([JSON.stringify(file)], { type: 'application/json' });
    },

    async importJson(blob, mode): Promise<ImportReport> {
      const data = JSON.parse(await blob.text()) as BackupFile;
      if (data?.app !== 'palestra' || typeof data.tables !== 'object') throw new Error('File di backup non valido');
      if (data.schemaVersion > SCHEMA_VERSION) {
        throw new Error("Il backup viene da una versione più recente dell'app: aggiorna prima l'app");
      }
      const counts: Record<string, number> = {};
      await db.transaction(
        'rw',
        TABLES.map((t) => db.table(t)),
        async () => {
          for (const t of TABLES) {
            const rows = (data.tables[t] ?? []) as Array<{ id?: string; key?: string; updatedAt?: number }>;
            const table = db.table(t);
            if (mode === 'replace') {
              await table.clear();
              await table.bulkPut(rows);
            } else {
              // unione: vince il record modificato più di recente
              const keys = rows.map((r) => (t === 'meta' ? r.key : r.id));
              const existing = await table.bulkGet(keys as string[]);
              const toPut = rows.filter((r, i) => {
                const cur = existing[i] as { updatedAt?: number } | undefined;
                return !cur || (r.updatedAt ?? 0) >= (cur.updatedAt ?? 0);
              });
              await table.bulkPut(toPut);
              // al massimo un programma attivo: se ne arriva uno attivo, disattiva gli altri
              if (t === 'programs') {
                const imported = toPut as Array<{ id: string; isActive?: boolean }>;
                const activeId = imported.find((p) => p.isActive)?.id;
                if (activeId) {
                  await db.programs
                    .filter((p) => p.isActive && p.id !== activeId)
                    .modify({ isActive: false, updatedAt: Date.now() });
                }
              }
            }
            counts[t] = rows.length;
          }
        },
      );
      return { schemaVersion: data.schemaVersion, counts };
    },

    async exportCsv() {
      const [sessions, sets, exercises] = await Promise.all([
        db.sessions.filter((s) => s.status === 'completed' && s.deletedAt === undefined).toArray(),
        db.sets.filter((s) => s.completed && s.deletedAt === undefined).toArray(),
        db.exercises.toArray(),
      ]);
      const sMap = new Map<string, Session>(sessions.map((s) => [s.id, s]));
      const eMap = new Map<string, Exercise>(exercises.map((e) => [e.id, e]));
      const header = [
        'data',
        'ora',
        'sessione',
        'esercizio',
        'serie',
        'tipo',
        'peso_kg',
        'ripetizioni',
        'durata_s',
        'distanza_m',
        'rpe',
        'rir',
      ];
      const rows = sets
        .filter((x) => sMap.has(x.sessionId))
        .sort(
          (a, b) =>
            a.performedAt - b.performedAt ||
            a.sessionExerciseId.localeCompare(b.sessionExerciseId) ||
            a.order - b.order,
        )
        .map((x: SetEntry) => {
          const d = new Date(x.performedAt);
          return [
            d.toLocaleDateString('it-IT'),
            d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
            sMap.get(x.sessionId)?.name,
            eMap.get(x.exerciseId)?.name ?? x.exerciseId,
            x.order + 1,
            SET_TYPE_LABELS[x.type],
            x.weightKg?.toString().replace('.', ','),
            x.reps,
            x.durationSec,
            x.distanceM,
            x.rpe?.toString().replace('.', ','),
            x.rir,
          ];
        });
      // separatore ";" e BOM: Excel in italiano lo apre correttamente
      const text = '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
      return new Blob([text], { type: 'text/csv;charset=utf-8' });
    },

    async lastBackupAt() {
      const v = (await db.meta.get('lastBackupAt'))?.value;
      return typeof v === 'number' ? v : undefined;
    },

    async resetAll() {
      await db.transaction(
        'rw',
        TABLES.map((t) => db.table(t)),
        async () => {
          for (const t of TABLES) await db.table(t).clear();
        },
      );
      await ensureSeed(db);
    },
  };
}
