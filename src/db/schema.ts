import Dexie, { type EntityTable } from 'dexie';
import type {
  BodyMeasurement,
  Exercise,
  MetaEntry,
  PersonalRecord,
  Program,
  Session,
  SetEntry,
  Settings,
  WorkoutTemplate,
} from '@/domain/types';

export const DB_NAME = 'palestra';

export type PalestraDB = Dexie & {
  exercises: EntityTable<Exercise, 'id'>;
  templates: EntityTable<WorkoutTemplate, 'id'>;
  programs: EntityTable<Program, 'id'>;
  sessions: EntityTable<Session, 'id'>;
  sets: EntityTable<SetEntry, 'id'>;
  records: EntityTable<PersonalRecord, 'id'>;
  measurements: EntityTable<BodyMeasurement, 'id'>;
  settings: EntityTable<Settings, 'id'>;
  meta: EntityTable<MetaEntry, 'key'>;
};

/** Tutte le tabelle, nell'ordine usato da backup e reset. */
export const TABLES = [
  'exercises',
  'templates',
  'programs',
  'sessions',
  'sets',
  'records',
  'measurements',
  'settings',
  'meta',
] as const;
export type TableName = (typeof TABLES)[number];

/** Versione corrente dello schema (aggiornare insieme a una nuova this.version()). */
export const SCHEMA_VERSION = 1;

/**
 * Crea il database con tutte le versioni dello schema.
 * Per una nuova versione: aggiungere `db.version(N).stores({...}).upgrade(migrateVN)`
 * con la migrazione in src/db/migrations/vN.ts e il relativo test.
 */
export function createDb(name: string = DB_NAME): PalestraDB {
  const db = new Dexie(name) as PalestraDB;

  db.version(1).stores({
    exercises: 'id, searchName, primaryMuscle, equipment, archived',
    templates: 'id, archived, sortOrder',
    programs: 'id, isActive',
    sessions: 'id, status, startedAt, templateId',
    sets: 'id, sessionId, [exerciseId+performedAt], [sessionId+order]',
    records: 'id, [exerciseId+type], sessionId',
    measurements: 'id, [metric+measuredAt]',
    settings: 'id',
    meta: 'key',
  });

  return db;
}
