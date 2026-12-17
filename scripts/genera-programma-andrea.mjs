// Genera programma-andrea.json: un backup parziale da importare con "Importa backup → Unisci".
// Uso: node scripts/genera-programma-andrea.mjs
// Gli id sono fissi: reimportare il file non crea doppioni.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1; // deve coincidere con src/db/schema.ts
const T = Date.parse('2026-12-17T08:00:00.000Z');

const normalizeSearch = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// ----------------------------------------------------------- esercizi personalizzati
const CUSTOM = {
  chinTuck: {
    id: '55771a11-36b0-4905-87cd-750d8d3fc0ad',
    name: 'Chin tuck',
    primaryMuscle: 'trapezi', // "collo" non esiste tra i gruppi muscolari
    secondaryMuscles: [],
    equipment: 'corpo_libero',
    trackingType: 'reps',
    notes: 'Collo. Mento indietro, tieni 2 s.',
  },
  estensioneToracica: {
    id: '40f384ce-6f9c-42b2-8d54-6c793f5cd0c6',
    name: 'Estensione toracica su panca',
    primaryMuscle: 'trapezi', // "schiena alta"
    secondaryMuscles: ['lombari'],
    equipment: 'corpo_libero',
    trackingType: 'reps',
    notes: 'Schiena alta, mobilità.',
  },
  rowLarga: {
    id: '66b217e3-0953-479a-a9a9-abb8e986e737',
    name: 'Row machine presa larga',
    primaryMuscle: 'trapezi', // parte alta della schiena
    secondaryMuscles: ['spalle_posteriori', 'dorsali', 'bicipiti'],
    equipment: 'macchina',
    trackingType: 'weight_reps',
    notes: 'Focus parte alta della schiena e deltoidi posteriori. Gomiti alti.',
  },
  pushdownInverso: {
    id: 'dd3ff035-eb97-4107-a347-ed1b977e25dc',
    name: 'Pushdown a un braccio al cavo presa inversa',
    primaryMuscle: 'tricipiti',
    secondaryMuscles: [],
    equipment: 'cavi',
    trackingType: 'weight_reps',
  },
  camminataSalita: {
    id: '5577087a-bb49-41cc-947f-42c101f2e1ac',
    name: 'Camminata in salita su tapis',
    primaryMuscle: 'quadricipiti', // cardio
    secondaryMuscles: ['glutei', 'polpacci'],
    equipment: 'macchina',
    trackingType: 'distance_time',
    notes: '10-20 min dopo Legs o Upper, ritmo a cui riesci a parlare.',
  },
};

const exercises = Object.values(CUSTOM).map((e) => ({
  ...e,
  searchName: normalizeSearch(e.name),
  isCustom: true,
  archived: false,
  createdAt: T,
  updatedAt: T,
}));

// ----------------------------------------------------------- esercizi della libreria riusati
const SEED = {
  reverseFly: 'seed:reverse-pec-deck',
  pancaPiana: 'seed:panca-piana',
  pancaInclinataManubri: 'seed:panca-inclinata-manubri',
  lentoManubri: 'seed:lento-avanti-manubri',
  pectoral: 'seed:pectoral-machine',
  alzateLaterali: 'seed:alzate-laterali',
  pushdownCorda: 'seed:pushdown-corda',
  trazioni: 'seed:trazioni',
  latStretta: 'seed:lat-machine-stretta',
  rowMachine: 'seed:row-machine',
  curlEz: 'seed:curl-bilanciere-ez',
  curlMartello: 'seed:curl-martello',
  squat: 'seed:squat',
  pressa: 'seed:leg-press',
  legCurlSeduto: 'seed:leg-curl-seduto',
  legExtension: 'seed:leg-extension',
  calf: 'seed:calf-in-piedi',
  crunchCavo: 'seed:crunch-cavo',
  plank: 'seed:plank',
  pancaManubri: 'seed:panca-piana-manubri',
  latLarga: 'seed:lat-machine',
  shoulderMacchina: 'seed:shoulder-press-macchina',
  alzateCavo: 'seed:alzate-laterali-cavo',
  curlInclinata: 'seed:curl-panca-inclinata',
  dipMacchina: 'seed:dip-macchina',
};

// riga: [esercizio, serie, riscaldamento, ripMin, ripMax, rpe, recuperoSec, note]
function scheda(id, slug, name, notes, sortOrder, rows) {
  return {
    id,
    name,
    notes,
    archived: false,
    sortOrder,
    groups: [],
    exercises: rows.map(([exerciseId, sets, warmup, repMin, repMax, rpe, rest, note], i) => {
      const te = {
        id: `${slug}-${String(i + 1).padStart(2, '0')}`,
        exerciseId,
        warmupSets: warmup,
        targetSets: sets,
        restSec: rest,
      };
      if (repMin !== undefined) te.repMin = repMin;
      if (repMax !== undefined) te.repMax = repMax;
      if (rpe !== undefined) te.targetRpe = rpe;
      if (note) te.notes = note;
      return te;
    }),
    createdAt: T,
    updatedAt: T,
  };
}

const postura = (chinNote) => [
  [CUSTOM.chinTuck.id, 2, 0, 10, 10, undefined, 30, chinNote],
  [CUSTOM.estensioneToracica.id, 2, 0, 10, 10, undefined, 30, 'Riscaldamento postura'],
  [SEED.reverseFly, 1, 0, 15, 15, undefined, 30, 'Riscaldamento postura, peso leggerissimo'],
];

const ID = {
  push: '2a45ddc7-d308-4ca6-a7a5-3e72ccdc396f',
  pull: '32972c60-a0e0-4cb6-b2ec-92b013b0bb4f',
  legs: 'c6621974-2cc6-4345-b5fc-e952cb649f6f',
  upper: '9b3e6f2a-4c1d-4e8b-a7f5-2d6c8e1b0a93',
  programma: 'e4a7c2d1-8f3b-4a6e-9c5d-1b2f3e4a5c6d',
};

const templates = [
  scheda(ID.push, 'push', 'Push', 'Petto, spalle, tricipiti. Prime 2 settimane tutto a RPE 7.', -100, [
    ...postura('Riscaldamento postura: mento indietro, tieni 2 s'),
    [SEED.pancaPiana, 4, 2, 5, 8, 8, 180, 'Partenza 40 kg'],
    [SEED.pancaInclinataManubri, 3, 1, 6, 10, 8, 150],
    [SEED.lentoManubri, 3, 1, 6, 10, 8, 150, 'Seduto. Schienale, sguardo avanti, non alzare il mento'],
    [SEED.pectoral, 3, 0, 10, 12, 9, 75],
    [SEED.alzateLaterali, 3, 0, 10, 15, 9, 75],
    [SEED.pushdownCorda, 3, 0, 8, 12, 9, 75],
    [CUSTOM.pushdownInverso.id, 2, 0, 10, 12, 9, 60],
  ]),
  scheda(ID.pull, 'pull', 'Pull', 'Schiena, bicipiti, postura.', -99, [
    ...postura('Riscaldamento postura'),
    [SEED.trazioni, 3, 0, 4, 8, 8, 180, 'A 3x8 pulite aggiungi zavorra (il peso = carico aggiunto)'],
    [SEED.latStretta, 3, 1, 8, 10, 8, 120, 'Presa neutra. Partenza 45 kg'],
    [SEED.rowMachine, 3, 1, 6, 10, 8, 150, 'Petto appoggiato, gomiti indietro, scapole strette'],
    [SEED.reverseFly, 4, 0, 10, 15, 9, 60, 'Fondamentale per la postura'],
    [SEED.curlEz, 3, 0, 6, 10, 8, 90],
    [SEED.curlMartello, 2, 0, 8, 12, 9, 75],
  ]),
  scheda(
    ID.legs,
    'legs',
    'Legs',
    'Gambe e addome. Squat: prime 2 settimane solo tecnica, parti dal bilanciere vuoto.',
    -98,
    [
      [
        SEED.squat,
        4,
        2,
        5,
        8,
        8,
        180,
        'Piedi poco più larghi delle spalle, punte leggermente in fuori, schiena dritta',
      ],
      [SEED.pressa, 3, 1, 8, 12, 8, 120, 'Partenza 90 kg'],
      [SEED.legCurlSeduto, 4, 1, 8, 12, 8, 90],
      [SEED.legExtension, 3, 0, 10, 12, 9, 75],
      [SEED.calf, 3, 0, 10, 15, 9, 60, 'Alla pressa o in piedi'],
      [SEED.crunchCavo, 3, 0, 10, 15, 9, 60],
      [SEED.plank, 2, 0, undefined, undefined, undefined, 60, 'Al massimo'],
    ],
  ),
  scheda(ID.upper, 'upper', 'Upper', 'Parte alta completa, focus spalle e braccia.', -97, [
    ...postura('Riscaldamento postura'),
    [SEED.pancaManubri, 3, 2, 6, 10, 8, 150],
    [SEED.latLarga, 3, 1, 6, 10, 8, 150, 'Presa larga'],
    [SEED.shoulderMacchina, 3, 1, 6, 10, 8, 120],
    [CUSTOM.rowLarga.id, 3, 0, 8, 12, 8, 120, 'Gomiti alti'],
    [SEED.alzateCavo, 3, 0, 12, 15, 9, 60],
    [SEED.curlInclinata, 3, 0, 8, 12, 9, 75],
    [SEED.dipMacchina, 3, 0, 6, 10, 8, 90, 'Se fa male ai gomiti → panca piana presa stretta'],
  ]),
];

const programs = [
  {
    id: ID.programma,
    name: 'Push Pull Legs Upper',
    notes:
      'Non più di 2 giorni di fila. Dopo una nottata con meno di 6 ore di sonno: salta o togli 1 serie per esercizio a carichi invariati. Scarico ogni 6-8 settimane o se i carichi si bloccano 2 sessioni di fila: metà serie, stessi pesi.',
    archived: false,
    isActive: true,
    slots: [ID.push, ID.pull, ID.legs, ID.upper].map((templateId) => ({ kind: 'workout', templateId })),
    // Push fatto il 16 dicembre: il prossimo è Pull
    nextSlotIndex: 1,
    startedAt: T,
    createdAt: T,
    updatedAt: T,
  },
];

const file = {
  app: 'palestra',
  schemaVersion: SCHEMA_VERSION,
  exportedAt: new Date(T).toISOString(),
  tables: { exercises, templates, programs },
};

// root del progetto + public/ (scaricabile dal sito pubblicato)
for (const rel of ['../programma-andrea.json', '../public/programma-andrea.json']) {
  const out = fileURLToPath(new URL(rel, import.meta.url));
  writeFileSync(out, JSON.stringify(file, null, 2) + '\n');
  console.log(`Scritto ${out}`);
}
