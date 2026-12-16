// Contratti del livello dati. L'interfaccia grafica dipende solo da questi tipi,
// mai da Dexie: una futura sincronizzazione cloud potrà fornire un'altra implementazione.
import type {
  BodyMeasurement,
  Equipment,
  Exercise,
  MeasurementMetric,
  MuscleGroup,
  NewExercise,
  PersonalRecord,
  Program,
  Session,
  SessionSummary,
  SetEntry,
  Settings,
  WorkoutTemplate,
} from '@/domain/types';

export interface ExerciseFilter {
  query?: string;
  muscle?: MuscleGroup;
  equipment?: Equipment;
  includeArchived?: boolean;
}

export interface ExerciseRepository {
  list(filter?: ExerciseFilter): Promise<Exercise[]>;
  get(id: string): Promise<Exercise | undefined>;
  getMany(ids: string[]): Promise<Map<string, Exercise>>;
  create(input: NewExercise): Promise<Exercise>;
  update(id: string, patch: Partial<NewExercise>): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
}

export type NewTemplate = Pick<WorkoutTemplate, 'name'> &
  Partial<Pick<WorkoutTemplate, 'notes' | 'exercises' | 'groups'>>;

export interface TemplateRepository {
  list(opts?: { includeArchived?: boolean }): Promise<WorkoutTemplate[]>;
  get(id: string): Promise<WorkoutTemplate | undefined>;
  create(input: NewTemplate): Promise<WorkoutTemplate>;
  save(t: WorkoutTemplate): Promise<void>;
  duplicate(id: string): Promise<WorkoutTemplate>;
  reorder(idsInOrder: string[]): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
}

export type NewProgram = Pick<Program, 'name' | 'slots'> & Partial<Pick<Program, 'durationWeeks'>>;

export interface ProgramRepository {
  list(opts?: { includeArchived?: boolean }): Promise<Program[]>;
  get(id: string): Promise<Program | undefined>;
  getActive(): Promise<Program | undefined>;
  create(input: NewProgram): Promise<Program>;
  save(p: Program): Promise<void>;
  setActive(id: string | null): Promise<void>;
  /** Passa allo slot successivo (ciclico) */
  advance(id: string): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
}

export interface StartSessionInput {
  templateId?: string;
  programId?: string;
  name?: string;
}

export interface SessionWithSets {
  session: Session;
  sets: SetEntry[];
}

export interface FinishResult {
  summary: SessionSummary;
  records: PersonalRecord[];
}

export interface SessionRepository {
  getActive(): Promise<Session | undefined>;
  start(input?: StartSessionInput): Promise<Session>;
  update(id: string, patch: Partial<Omit<Session, 'id'>>): Promise<void>;
  /** Salvataggio continuo: inserisce o aggiorna una serie */
  upsertSet(set: SetEntry): Promise<void>;
  deleteSet(id: string): Promise<void>;
  /** Chiude la sessione: calcola riepilogo, aggiorna record e programma */
  finish(id: string): Promise<FinishResult>;
  discard(id: string): Promise<void>;
  get(id: string): Promise<SessionWithSets | undefined>;
  listCompleted(range?: { from?: number; to?: number }): Promise<Session[]>;
  /** Serie dell'ultima sessione completata con questo esercizio */
  lastPerformance(exerciseId: string, opts?: { excludeSessionId?: string }): Promise<SetEntry[]>;
  /** Storico di un esercizio, dal più recente, paginato per data */
  setsForExercise(exerciseId: string, page: { before?: number; limit: number }): Promise<SetEntry[]>;
  /** Ricalcola il riepilogo di una sessione completata dopo una modifica */
  recomputeSummary(id: string): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface RecordRepository {
  forExercise(exerciseId: string): Promise<PersonalRecord[]>;
  forSession(sessionId: string): Promise<PersonalRecord[]>;
  recomputeForExercises(exerciseIds: string[]): Promise<void>;
}

export type NewMeasurement = Pick<BodyMeasurement, 'metric' | 'value' | 'measuredAt'> & { note?: string };

export interface MeasurementRepository {
  list(metric: MeasurementMetric, range?: { from?: number; to?: number }): Promise<BodyMeasurement[]>;
  latest(metric: MeasurementMetric): Promise<BodyMeasurement | undefined>;
  add(m: NewMeasurement): Promise<BodyMeasurement>;
  remove(id: string): Promise<void>;
}

export interface SettingsRepository {
  get(): Promise<Settings>;
  update(patch: Partial<Omit<Settings, 'id'>>): Promise<void>;
}

export interface ImportReport {
  schemaVersion: number;
  counts: Record<string, number>;
}

export interface BackupService {
  exportJson(): Promise<Blob>;
  importJson(file: Blob, mode: 'replace' | 'merge'): Promise<ImportReport>;
  /** Una riga per serie completata */
  exportCsv(): Promise<Blob>;
  lastBackupAt(): Promise<number | undefined>;
  /** Cancella tutti i dati e ricarica la libreria esercizi */
  resetAll(): Promise<void>;
}

export interface DemoService {
  hasDemoData(): Promise<boolean>;
  load(): Promise<void>;
  clear(): Promise<void>;
}

export interface Repositories {
  exercises: ExerciseRepository;
  templates: TemplateRepository;
  programs: ProgramRepository;
  sessions: SessionRepository;
  records: RecordRepository;
  measurements: MeasurementRepository;
  settings: SettingsRepository;
  backup: BackupService;
  demo: DemoService;
}
