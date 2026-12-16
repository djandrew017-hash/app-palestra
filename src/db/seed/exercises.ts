import type { Equipment, MuscleGroup, TrackingType } from '@/domain/types';

/** Versione della libreria precaricata: incrementarla quando si aggiungono esercizi. */
export const SEED_VERSION = 1;

type SeedRow = [
  slug: string,
  name: string,
  primary: MuscleGroup,
  secondary: MuscleGroup[],
  equipment: Equipment,
  tracking?: TrackingType,
];

export interface SeedExercise {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  trackingType: TrackingType;
}

// prettier-ignore
const ROWS: SeedRow[] = [
  // Petto
  ['panca-piana', 'Panca piana con bilanciere', 'petto', ['tricipiti', 'spalle_anteriori'], 'bilanciere'],
  ['panca-inclinata', 'Panca inclinata con bilanciere', 'petto', ['spalle_anteriori', 'tricipiti'], 'bilanciere'],
  ['panca-declinata', 'Panca declinata con bilanciere', 'petto', ['tricipiti'], 'bilanciere'],
  ['panca-piana-manubri', 'Panca piana con manubri', 'petto', ['tricipiti', 'spalle_anteriori'], 'manubri'],
  ['panca-inclinata-manubri', 'Panca inclinata con manubri', 'petto', ['spalle_anteriori', 'tricipiti'], 'manubri'],
  ['croci-manubri', 'Croci con manubri', 'petto', ['spalle_anteriori'], 'manubri'],
  ['croci-cavi', 'Croci ai cavi', 'petto', ['spalle_anteriori'], 'cavi'],
  ['croci-cavi-basso', 'Croci ai cavi dal basso', 'petto', ['spalle_anteriori'], 'cavi'],
  ['chest-press', 'Chest press', 'petto', ['tricipiti', 'spalle_anteriori'], 'macchina'],
  ['pectoral-machine', 'Pectoral machine', 'petto', [], 'macchina'],
  ['dip-parallele', 'Dip alle parallele', 'petto', ['tricipiti', 'spalle_anteriori'], 'corpo_libero'],
  ['piegamenti', 'Piegamenti sulle braccia', 'petto', ['tricipiti', 'spalle_anteriori'], 'corpo_libero', 'reps'],
  ['pullover-manubrio', 'Pullover con manubrio', 'petto', ['dorsali'], 'manubri'],
  // Schiena
  ['stacco-terra', 'Stacco da terra', 'lombari', ['glutei', 'femorali', 'trapezi', 'dorsali'], 'bilanciere'],
  ['rematore-bilanciere', 'Rematore con bilanciere', 'dorsali', ['bicipiti', 'spalle_posteriori', 'trapezi'], 'bilanciere'],
  ['rematore-manubrio', 'Rematore con manubrio', 'dorsali', ['bicipiti', 'spalle_posteriori'], 'manubri'],
  ['pendlay-row', 'Pendlay row', 'dorsali', ['trapezi', 'bicipiti'], 'bilanciere'],
  ['t-bar-row', 'T-bar row', 'dorsali', ['trapezi', 'bicipiti'], 'bilanciere'],
  ['trazioni', 'Trazioni alla sbarra', 'dorsali', ['bicipiti'], 'corpo_libero'],
  ['trazioni-supine', 'Trazioni presa supina', 'dorsali', ['bicipiti'], 'corpo_libero'],
  ['lat-machine', 'Lat machine avanti', 'dorsali', ['bicipiti'], 'cavi'],
  ['lat-machine-stretta', 'Lat machine presa stretta', 'dorsali', ['bicipiti'], 'cavi'],
  ['pulley-basso', 'Pulley basso', 'dorsali', ['bicipiti', 'trapezi'], 'cavi'],
  ['pullover-cavo', 'Pullover al cavo', 'dorsali', [], 'cavi'],
  ['row-machine', 'Rematore alla macchina', 'dorsali', ['bicipiti', 'spalle_posteriori'], 'macchina'],
  ['iperestensioni', 'Iperestensioni', 'lombari', ['glutei', 'femorali'], 'corpo_libero'],
  ['scrollate-bilanciere', 'Scrollate con bilanciere', 'trapezi', [], 'bilanciere'],
  ['scrollate-manubri', 'Scrollate con manubri', 'trapezi', ['avambracci'], 'manubri'],
  ['rack-pull', 'Rack pull', 'lombari', ['trapezi', 'glutei'], 'bilanciere'],
  // Spalle
  ['military-press', 'Military press', 'spalle_anteriori', ['tricipiti', 'spalle_laterali'], 'bilanciere'],
  ['lento-avanti-manubri', 'Shoulder press con manubri', 'spalle_anteriori', ['tricipiti', 'spalle_laterali'], 'manubri'],
  ['arnold-press', 'Arnold press', 'spalle_anteriori', ['spalle_laterali', 'tricipiti'], 'manubri'],
  ['shoulder-press-macchina', 'Shoulder press alla macchina', 'spalle_anteriori', ['tricipiti'], 'macchina'],
  ['alzate-laterali', 'Alzate laterali con manubri', 'spalle_laterali', [], 'manubri'],
  ['alzate-laterali-cavo', 'Alzate laterali al cavo', 'spalle_laterali', [], 'cavi'],
  ['alzate-laterali-macchina', 'Alzate laterali alla macchina', 'spalle_laterali', [], 'macchina'],
  ['alzate-frontali', 'Alzate frontali', 'spalle_anteriori', [], 'manubri'],
  ['alzate-posteriori', 'Alzate posteriori a busto flesso', 'spalle_posteriori', ['trapezi'], 'manubri'],
  ['reverse-pec-deck', 'Reverse pec deck', 'spalle_posteriori', ['trapezi'], 'macchina'],
  ['face-pull', 'Face pull', 'spalle_posteriori', ['trapezi'], 'cavi'],
  ['tirate-mento', 'Tirate al mento', 'spalle_laterali', ['trapezi'], 'bilanciere'],
  // Bicipiti
  ['curl-bilanciere', 'Curl con bilanciere', 'bicipiti', ['avambracci'], 'bilanciere'],
  ['curl-bilanciere-ez', 'Curl con bilanciere EZ', 'bicipiti', ['avambracci'], 'bilanciere'],
  ['curl-manubri', 'Curl con manubri', 'bicipiti', ['avambracci'], 'manubri'],
  ['curl-martello', 'Curl a martello', 'bicipiti', ['avambracci'], 'manubri'],
  ['curl-panca-inclinata', 'Curl su panca inclinata', 'bicipiti', [], 'manubri'],
  ['curl-concentrato', 'Curl concentrato', 'bicipiti', [], 'manubri'],
  ['curl-panca-scott', 'Curl alla panca Scott', 'bicipiti', [], 'bilanciere'],
  ['curl-cavo', 'Curl al cavo', 'bicipiti', [], 'cavi'],
  ['curl-macchina', 'Curl alla macchina', 'bicipiti', [], 'macchina'],
  // Tricipiti
  ['french-press', 'French press', 'tricipiti', [], 'bilanciere'],
  ['panca-presa-stretta', 'Panca presa stretta', 'tricipiti', ['petto', 'spalle_anteriori'], 'bilanciere'],
  ['pushdown-cavo', 'Pushdown al cavo', 'tricipiti', [], 'cavi'],
  ['pushdown-corda', 'Pushdown con corda', 'tricipiti', [], 'cavi'],
  ['estensioni-sopra-testa-cavo', 'Estensioni sopra la testa al cavo', 'tricipiti', [], 'cavi'],
  ['estensioni-manubrio', 'Estensioni sopra la testa con manubrio', 'tricipiti', [], 'manubri'],
  ['kickback', 'Kickback con manubrio', 'tricipiti', [], 'manubri'],
  ['dip-panca', 'Dip tra due panche', 'tricipiti', ['petto'], 'corpo_libero', 'reps'],
  ['dip-macchina', 'Dip alla macchina', 'tricipiti', ['petto'], 'macchina'],
  // Avambracci
  ['curl-polsi', 'Curl per i polsi', 'avambracci', [], 'bilanciere'],
  ['camminata-contadino', 'Camminata del contadino', 'avambracci', ['trapezi', 'addominali'], 'manubri', 'distance_time'],
  // Gambe
  ['squat', 'Squat con bilanciere', 'quadricipiti', ['glutei', 'adduttori', 'lombari'], 'bilanciere'],
  ['front-squat', 'Front squat', 'quadricipiti', ['glutei', 'addominali'], 'bilanciere'],
  ['squat-goblet', 'Goblet squat', 'quadricipiti', ['glutei'], 'manubri'],
  ['hack-squat', 'Hack squat', 'quadricipiti', ['glutei'], 'macchina'],
  ['leg-press', 'Leg press', 'quadricipiti', ['glutei', 'adduttori'], 'macchina'],
  ['leg-extension', 'Leg extension', 'quadricipiti', [], 'macchina'],
  ['affondi-manubri', 'Affondi con manubri', 'quadricipiti', ['glutei', 'adduttori'], 'manubri'],
  ['affondi-bilanciere', 'Affondi con bilanciere', 'quadricipiti', ['glutei'], 'bilanciere'],
  ['bulgarian-split-squat', 'Squat bulgaro', 'quadricipiti', ['glutei'], 'manubri'],
  ['step-up', 'Step-up', 'quadricipiti', ['glutei'], 'manubri'],
  ['stacco-rumeno', 'Stacco rumeno', 'femorali', ['glutei', 'lombari'], 'bilanciere'],
  ['stacco-rumeno-manubri', 'Stacco rumeno con manubri', 'femorali', ['glutei', 'lombari'], 'manubri'],
  ['stacco-gambe-tese', 'Stacco a gambe tese', 'femorali', ['lombari', 'glutei'], 'bilanciere'],
  ['leg-curl-sdraiato', 'Leg curl sdraiato', 'femorali', [], 'macchina'],
  ['leg-curl-seduto', 'Leg curl seduto', 'femorali', [], 'macchina'],
  ['good-morning', 'Good morning', 'femorali', ['lombari', 'glutei'], 'bilanciere'],
  ['nordic-curl', 'Nordic curl', 'femorali', [], 'corpo_libero', 'reps'],
  ['hip-thrust', 'Hip thrust con bilanciere', 'glutei', ['femorali'], 'bilanciere'],
  ['hip-thrust-macchina', 'Hip thrust alla macchina', 'glutei', ['femorali'], 'macchina'],
  ['ponte-glutei', 'Ponte per i glutei', 'glutei', ['femorali'], 'corpo_libero', 'reps'],
  ['slanci-cavo', 'Slanci al cavo', 'glutei', [], 'cavi'],
  ['abductor-machine', 'Abductor machine', 'glutei', [], 'macchina'],
  ['adductor-machine', 'Adductor machine', 'adduttori', [], 'macchina'],
  ['sumo-deadlift', 'Stacco sumo', 'glutei', ['adduttori', 'quadricipiti', 'lombari'], 'bilanciere'],
  ['calf-in-piedi', 'Calf raise in piedi', 'polpacci', [], 'macchina'],
  ['calf-seduto', 'Calf raise seduto', 'polpacci', [], 'macchina'],
  ['calf-leg-press', 'Calf alla leg press', 'polpacci', [], 'macchina'],
  // Addome
  ['crunch', 'Crunch', 'addominali', [], 'corpo_libero', 'reps'],
  ['crunch-cavo', 'Crunch al cavo', 'addominali', [], 'cavi'],
  ['crunch-macchina', 'Crunch alla macchina', 'addominali', [], 'macchina'],
  ['plank', 'Plank', 'addominali', ['obliqui'], 'corpo_libero', 'time'],
  ['plank-laterale', 'Plank laterale', 'obliqui', ['addominali'], 'corpo_libero', 'time'],
  ['leg-raise-sbarra', 'Leg raise alla sbarra', 'addominali', [], 'corpo_libero', 'reps'],
  ['leg-raise-panca', 'Leg raise su panca', 'addominali', [], 'corpo_libero', 'reps'],
  ['russian-twist', 'Russian twist', 'obliqui', ['addominali'], 'corpo_libero', 'reps'],
  ['ab-wheel', 'Ruota per addominali', 'addominali', [], 'altro', 'reps'],
  ['pallof-press', 'Pallof press', 'obliqui', ['addominali'], 'cavi'],
  ['woodchopper', 'Woodchopper al cavo', 'obliqui', ['addominali'], 'cavi'],
  // Cardio e condizionamento
  ['tapis-roulant', 'Tapis roulant', 'quadricipiti', ['polpacci'], 'macchina', 'distance_time'],
  ['cyclette', 'Cyclette', 'quadricipiti', ['polpacci'], 'macchina', 'distance_time'],
  ['vogatore', 'Vogatore', 'dorsali', ['quadricipiti', 'bicipiti'], 'macchina', 'distance_time'],
  ['ellittica', 'Ellittica', 'quadricipiti', ['glutei'], 'macchina', 'time'],
  ['corda', 'Salto della corda', 'polpacci', [], 'altro', 'time'],
  ['burpees', 'Burpees', 'quadricipiti', ['petto', 'addominali'], 'corpo_libero', 'reps'],
  ['kettlebell-swing', 'Kettlebell swing', 'glutei', ['femorali', 'lombari'], 'altro'],
];

export const SEED_EXERCISES: SeedExercise[] = ROWS.map(([slug, name, primary, secondary, equipment, tracking]) => ({
  id: `seed:${slug}`,
  name,
  primaryMuscle: primary,
  secondaryMuscles: secondary,
  equipment,
  trackingType: tracking ?? 'weight_reps',
}));
