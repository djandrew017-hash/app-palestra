import type { Equipment, MeasurementMetric, MuscleGroup, SetType, Settings, TrackingType } from './types';

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  petto: 'Petto',
  dorsali: 'Dorsali',
  trapezi: 'Trapezi',
  lombari: 'Lombari',
  spalle_anteriori: 'Deltoidi anteriori',
  spalle_laterali: 'Deltoidi laterali',
  spalle_posteriori: 'Deltoidi posteriori',
  bicipiti: 'Bicipiti',
  tricipiti: 'Tricipiti',
  avambracci: 'Avambracci',
  quadricipiti: 'Quadricipiti',
  femorali: 'Femorali',
  glutei: 'Glutei',
  adduttori: 'Adduttori',
  polpacci: 'Polpacci',
  addominali: 'Addominali',
  obliqui: 'Obliqui',
};

export const MUSCLE_GROUPS = Object.keys(MUSCLE_LABELS) as MuscleGroup[];

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  bilanciere: 'Bilanciere',
  manubri: 'Manubri',
  macchina: 'Macchina',
  cavi: 'Cavi',
  corpo_libero: 'Corpo libero',
  altro: 'Altro',
};

export const EQUIPMENT_LIST = Object.keys(EQUIPMENT_LABELS) as Equipment[];

export const TRACKING_LABELS: Record<TrackingType, string> = {
  weight_reps: 'Peso e ripetizioni',
  reps: 'Solo ripetizioni',
  time: 'Tempo',
  distance_time: 'Distanza e tempo',
};

export const SET_TYPE_LABELS: Record<SetType, string> = {
  warmup: 'Riscaldamento',
  normal: 'Normale',
  drop: 'Drop set',
  failure: 'Cedimento',
};

export const MEASUREMENT_LABELS: Record<MeasurementMetric, { label: string; unit: 'kg' | 'cm' | '%' }> = {
  peso_corporeo: { label: 'Peso corporeo', unit: 'kg' },
  grasso_percentuale: { label: 'Massa grassa', unit: '%' },
  collo: { label: 'Collo', unit: 'cm' },
  spalle: { label: 'Spalle', unit: 'cm' },
  petto: { label: 'Petto', unit: 'cm' },
  vita: { label: 'Vita', unit: 'cm' },
  fianchi: { label: 'Fianchi', unit: 'cm' },
  braccio_sx: { label: 'Braccio sx', unit: 'cm' },
  braccio_dx: { label: 'Braccio dx', unit: 'cm' },
  coscia_sx: { label: 'Coscia sx', unit: 'cm' },
  coscia_dx: { label: 'Coscia dx', unit: 'cm' },
  polpaccio_sx: { label: 'Polpaccio sx', unit: 'cm' },
  polpaccio_dx: { label: 'Polpaccio dx', unit: 'cm' },
};

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  unit: 'kg',
  defaultRestSec: 90,
  barWeightKg: 20,
  availablePlatesKg: [25, 20, 15, 10, 5, 2.5, 1.25],
  progression: {
    enabled: true,
    incrementKg: 2.5,
    incrementKgDumbbell: 2,
    rule: 'all_sets_top_of_range',
  },
  timerSound: true,
  timerVibration: true,
  keepScreenOn: true,
  weekStartsOn: 1,
  updatedAt: 0,
};

export const RECORD_LABELS: Record<import('./types').RecordType, string> = {
  max_weight: 'Peso massimo',
  max_e1rm: 'Massimale stimato',
  max_session_volume: 'Volume in una sessione',
  max_reps_at_weight: 'Ripetizioni a',
};
