// Entità del dominio. Convenzioni:
// - pesi sempre in kg, distanze in metri, tempi in secondi
// - date/ore in millisecondi epoch
// - ogni entità persistita estende BaseEntity (id UUID + timestamp per la futura sync)

export interface BaseEntity {
  /** UUID v4. Esercizi precaricati: "seed:<slug>"; dati demo: "demo:<...>" */
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Soft delete (tombstone) per la sincronizzazione futura */
  deletedAt?: number;
}

export type MuscleGroup =
  | 'petto'
  | 'dorsali'
  | 'trapezi'
  | 'lombari'
  | 'spalle_anteriori'
  | 'spalle_laterali'
  | 'spalle_posteriori'
  | 'bicipiti'
  | 'tricipiti'
  | 'avambracci'
  | 'quadricipiti'
  | 'femorali'
  | 'glutei'
  | 'adduttori'
  | 'polpacci'
  | 'addominali'
  | 'obliqui';

export type Equipment = 'bilanciere' | 'manubri' | 'macchina' | 'cavi' | 'corpo_libero' | 'altro';

export type TrackingType = 'weight_reps' | 'reps' | 'time' | 'distance_time';

// ---------------------------------------------------------------- Exercise

export interface Exercise extends BaseEntity {
  name: string;
  /** Nome in minuscolo senza accenti, per la ricerca */
  searchName: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  trackingType: TrackingType;
  /** false = esercizio precaricato */
  isCustom: boolean;
  archived: boolean;
  /** Sovrascrive il recupero di default */
  defaultRestSec?: number;
  notes?: string;
}

export type NewExercise = Omit<Exercise, keyof BaseEntity | 'searchName' | 'isCustom' | 'archived'> & {
  archived?: boolean;
};

// ---------------------------------------------------------------- Templates

export interface ExerciseGroup {
  id: string;
  type: 'superset' | 'circuit';
  /** Giri del circuito */
  rounds?: number;
  restAfterRoundSec?: number;
}

export interface TemplateExercise {
  /** id locale alla scheda */
  id: string;
  exerciseId: string;
  groupId?: string;
  warmupSets: number;
  targetSets: number;
  repMin?: number;
  repMax?: number;
  targetDurationSec?: number;
  targetRpe?: number;
  /** Vuoto = default dell'esercizio o globale */
  restSec?: number;
  notes?: string;
}

export interface WorkoutTemplate extends BaseEntity {
  name: string;
  notes?: string;
  archived: boolean;
  sortOrder: number;
  exercises: TemplateExercise[];
  groups: ExerciseGroup[];
}

// ---------------------------------------------------------------- Programs

export type ProgramSlot = { kind: 'workout'; templateId: string } | { kind: 'rest' };

export interface Program extends BaseEntity {
  name: string;
  archived: boolean;
  /** Al massimo un programma attivo */
  isActive: boolean;
  slots: ProgramSlot[];
  /** Avanza a ogni sessione completata */
  nextSlotIndex: number;
  durationWeeks?: number;
  startedAt?: number;
  notes?: string;
}

// ---------------------------------------------------------------- Sessions

export type SessionStatus = 'active' | 'completed' | 'discarded';

export interface SessionExercise {
  id: string;
  exerciseId: string;
  groupId?: string;
  /** Esercizio originale se sostituito durante la sessione */
  replacedExerciseId?: string;
  restSec: number;
  targets?: Pick<TemplateExercise, 'targetSets' | 'repMin' | 'repMax' | 'targetDurationSec' | 'targetRpe'>;
  notes?: string;
}

export interface RestTimerState {
  setId: string;
  startedAt: number;
  endsAt: number;
}

export interface SessionSummary {
  durationSec: number;
  /** Somma peso × ripetizioni delle serie completate non di riscaldamento */
  totalVolumeKg: number;
  completedSets: number;
  /** Serie per muscolo: primario 1, secondario 0,5 */
  setsByMuscle: Partial<Record<MuscleGroup, number>>;
  /** Record battuti in questa sessione */
  prIds: string[];
}

export interface Session extends BaseEntity {
  status: SessionStatus;
  name: string;
  templateId?: string;
  programId?: string;
  programSlotIndex?: number;
  startedAt: number;
  endedAt?: number;
  notes?: string;
  exercises: SessionExercise[];
  groups: ExerciseGroup[];
  restTimer?: RestTimerState;
  summary?: SessionSummary;
}

// ---------------------------------------------------------------- Sets

export type SetType = 'warmup' | 'normal' | 'drop' | 'failure';

export interface SetEntry extends BaseEntity {
  sessionId: string;
  sessionExerciseId: string;
  /** Duplicato apposta: indice per esercizio */
  exerciseId: string;
  /** = session.startedAt, per ordinare lo storico */
  performedAt: number;
  /** Posizione nell'esercizio */
  order: number;
  type: SetType;
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  distanceM?: number;
  /** 6–10, passo 0,5 */
  rpe?: number;
  rir?: number;
  completed: boolean;
  completedAt?: number;
}

// ---------------------------------------------------------------- Records

export type RecordType = 'max_weight' | 'max_e1rm' | 'max_session_volume' | 'max_reps_at_weight';

export interface PersonalRecord extends BaseEntity {
  exerciseId: string;
  type: RecordType;
  /** kg (peso, 1RM, volume) o ripetizioni (max_reps_at_weight) */
  value: number;
  /** Solo per max_reps_at_weight */
  weightKg?: number;
  setId?: string;
  sessionId: string;
  achievedAt: number;
}

// ---------------------------------------------------------------- Body

export type MeasurementMetric =
  | 'peso_corporeo'
  | 'grasso_percentuale'
  | 'collo'
  | 'spalle'
  | 'petto'
  | 'vita'
  | 'fianchi'
  | 'braccio_sx'
  | 'braccio_dx'
  | 'coscia_sx'
  | 'coscia_dx'
  | 'polpaccio_sx'
  | 'polpaccio_dx';

export interface BodyMeasurement extends BaseEntity {
  metric: MeasurementMetric;
  /** kg, cm o % secondo la metrica */
  value: number;
  measuredAt: number;
  note?: string;
}

// ---------------------------------------------------------------- Settings

export type WeightUnit = 'kg' | 'lb';

export interface ProgressionSettings {
  enabled: boolean;
  incrementKg: number;
  incrementKgDumbbell: number;
  rule: 'all_sets_top_of_range';
}

export interface Settings {
  id: 'settings';
  unit: WeightUnit;
  defaultRestSec: number;
  barWeightKg: number;
  /** Dischi disponibili (kg, un disco per tipo; la coppia è implicita) */
  availablePlatesKg: number[];
  progression: ProgressionSettings;
  timerSound: boolean;
  timerVibration: boolean;
  keepScreenOn: boolean;
  /** 1 = lunedì */
  weekStartsOn: 0 | 1;
  updatedAt: number;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}
