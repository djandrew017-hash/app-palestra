import { addDays, setHours, setMinutes, startOfWeek } from 'date-fns';
import type {
  BodyMeasurement,
  Program,
  Session,
  SessionExercise,
  SetEntry,
  TemplateExercise,
  WorkoutTemplate,
} from '@/domain/types';
import type { DemoService, RecordRepository, SessionRepository } from '../repositories';
import type { PalestraDB } from '../schema';

const DEMO = 'demo:';
const isDemo = (id: string) => id.startsWith(DEMO);

/** Generatore pseudo-casuale con seme fisso: i dati demo sono sempre uguali. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

type DemoEx = [
  exerciseId: string,
  sets: number,
  repMin: number,
  repMax: number,
  startKg: number,
  stepKg: number,
  restSec: number,
];

const PLANS: Record<string, { name: string; exercises: DemoEx[] }> = {
  push: {
    name: 'Push A',
    exercises: [
      ['seed:panca-piana', 4, 6, 8, 70, 2.5, 150],
      ['seed:military-press', 3, 6, 8, 40, 2.5, 120],
      ['seed:panca-inclinata-manubri', 3, 8, 10, 24, 2, 90],
      ['seed:alzate-laterali', 3, 12, 15, 8, 1, 60],
      ['seed:pushdown-corda', 3, 10, 12, 25, 2.5, 60],
    ],
  },
  pull: {
    name: 'Pull A',
    exercises: [
      ['seed:stacco-terra', 3, 4, 6, 110, 5, 180],
      ['seed:lat-machine', 3, 8, 10, 55, 2.5, 90],
      ['seed:rematore-bilanciere', 3, 8, 10, 60, 2.5, 90],
      ['seed:face-pull', 3, 12, 15, 20, 2.5, 60],
      ['seed:curl-manubri', 3, 10, 12, 12, 1, 60],
    ],
  },
  legs: {
    name: 'Gambe A',
    exercises: [
      ['seed:squat', 4, 5, 7, 90, 2.5, 180],
      ['seed:stacco-rumeno', 3, 8, 10, 70, 2.5, 120],
      ['seed:leg-press', 3, 10, 12, 140, 10, 90],
      ['seed:leg-curl-seduto', 3, 10, 12, 40, 2.5, 60],
      ['seed:calf-in-piedi', 4, 12, 15, 60, 5, 60],
    ],
  },
};

export function createDemoService(
  db: PalestraDB,
  deps: { sessions: SessionRepository; records: RecordRepository },
): DemoService {
  return {
    async hasDemoData() {
      return (await db.templates.where('id').startsWith(DEMO).count()) > 0;
    },

    async load() {
      // tutto in un'unica transazione: se l'app viene chiusa a metà non resta nulla di parziale
      await db.transaction(
        'rw',
        [db.templates, db.programs, db.sessions, db.sets, db.measurements, db.records, db.exercises, db.settings],
        async () => {
          await this.clear();
          await loadInTx();
        },
      );
    },

    async clear() {
      await db.transaction(
        'rw',
        [db.templates, db.programs, db.sessions, db.sets, db.measurements, db.records],
        async () => {
          const demoSets = await db.sets.where('sessionId').startsWith(DEMO).toArray();
          await db.templates.where('id').startsWith(DEMO).delete();
          await db.programs.where('id').startsWith(DEMO).delete();
          await db.sessions.where('id').startsWith(DEMO).delete();
          await db.sets.where('sessionId').startsWith(DEMO).delete();
          await db.measurements.where('id').startsWith(DEMO).delete();
          await deps.records.recomputeForExercises([...new Set(demoSets.map((s) => s.exerciseId))]);
        },
      );
    },
  };

  async function loadInTx() {
    const r = rng(42);
    const t0 = Date.now();
    const stamp = { createdAt: t0, updatedAt: t0 };

    const templates: WorkoutTemplate[] = Object.entries(PLANS).map(([key, plan], i) => ({
      id: `${DEMO}tpl-${key}`,
      name: plan.name,
      archived: false,
      sortOrder: -10 + i,
      groups: [],
      exercises: plan.exercises.map(([exerciseId, sets, repMin, repMax, , , restSec], j): TemplateExercise => ({
        id: `${DEMO}tpl-${key}-${j}`,
        exerciseId,
        warmupSets: j === 0 ? 2 : 0,
        targetSets: sets,
        repMin,
        repMax,
        restSec,
      })),
      ...stamp,
    }));
    // superserie di esempio: alzate laterali + pushdown
    const push = templates[0]!;
    push.groups = [{ id: `${DEMO}grp-push`, type: 'superset' }];
    push.exercises[3]!.groupId = push.groups[0]!.id;
    push.exercises[4]!.groupId = push.groups[0]!.id;

    const program: Program = {
      id: `${DEMO}prg-ppl`,
      name: 'Push / Pull / Legs',
      archived: false,
      isActive: true,
      slots: [
        { kind: 'workout', templateId: templates[0]!.id },
        { kind: 'workout', templateId: templates[1]!.id },
        { kind: 'workout', templateId: templates[2]!.id },
        { kind: 'rest' },
      ],
      nextSlotIndex: 0,
      ...stamp,
    };

    // 8 settimane, 4 allenamenti a settimana (lun, mar, gio, sab), fino a ieri
    const weeks = 8;
    const firstWeek = addDays(startOfWeek(t0, { weekStartsOn: 1 }), -7 * (weeks - 1));
    const keys = Object.keys(PLANS);
    const sessions: Session[] = [];
    const sets: SetEntry[] = [];
    let rotation = 0;
    for (let w = 0; w < weeks; w++) {
      for (const dayOffset of [0, 1, 3, 5]) {
        const day = addDays(firstWeek, w * 7 + dayOffset);
        const startedAt = setMinutes(setHours(day, 18), Math.floor(r() * 50)).getTime();
        if (startedAt > t0 - 12 * 3600_000) continue;
        if (r() < 0.08) continue; // qualche allenamento saltato
        const key = keys[rotation % keys.length]!;
        const tpl = templates[keys.indexOf(key)]!;
        rotation++;
        const sid = `${DEMO}ses-${w}-${dayOffset}`;
        const exercises: SessionExercise[] = [];
        let clock = startedAt;
        PLANS[key]!.exercises.forEach(([exerciseId, nSets, repMin, repMax, startKg, stepKg, restSec], j) => {
          const seId = `${sid}-e${j}`;
          const te = tpl.exercises[j]!;
          exercises.push({
            id: seId,
            exerciseId,
            groupId: te.groupId,
            restSec,
            targets: { targetSets: nSets, repMin, repMax },
          });
          const weight = startKg + Math.floor(w / 2) * stepKg - (r() < 0.15 ? stepKg : 0);
          let order = 0;
          if (j === 0) {
            for (const pct of [0.5, 0.75]) {
              clock += 90_000;
              sets.push(
                mkSet(
                  `${seId}-w${order}`,
                  sid,
                  seId,
                  exerciseId,
                  startedAt,
                  order++,
                  'warmup',
                  Math.round((weight * pct) / 2.5) * 2.5,
                  8 - order * 3,
                  clock,
                ),
              );
            }
          }
          for (let k = 0; k < nSets; k++) {
            clock += (restSec + 40) * 1000;
            const reps = Math.max(
              repMin - 1,
              Math.min(repMax, repMin + Math.floor(r() * (repMax - repMin + 2)) - (k % 2)),
            );
            const s = mkSet(
              `${seId}-s${order}`,
              sid,
              seId,
              exerciseId,
              startedAt,
              order++,
              k === nSets - 1 && r() < 0.2 ? 'failure' : 'normal',
              weight,
              reps,
              clock,
            );
            s.rpe = Math.min(10, 7 + Math.round(r() * 6) / 2);
            sets.push(s);
          }
        });
        sessions.push({
          id: sid,
          status: 'completed',
          name: tpl.name,
          templateId: tpl.id,
          programId: program.id,
          programSlotIndex: keys.indexOf(key),
          startedAt,
          endedAt: clock + 120_000,
          exercises,
          groups: tpl.groups,
          createdAt: startedAt,
          updatedAt: startedAt,
        });
      }
    }
    program.nextSlotIndex = rotation % keys.length;

    const measurements: BodyMeasurement[] = [];
    for (let w = 0; w < weeks; w++) {
      const at = setHours(addDays(firstWeek, w * 7), 8).getTime();
      if (at > t0) continue;
      measurements.push({
        id: `${DEMO}mis-peso-${w}`,
        metric: 'peso_corporeo',
        value: Math.round((78.4 + w * 0.15 + (r() - 0.5) * 0.6) * 10) / 10,
        measuredAt: at,
        createdAt: at,
        updatedAt: at,
      });
      if (w % 4 === 0)
        measurements.push({
          id: `${DEMO}mis-vita-${w}`,
          metric: 'vita',
          value: 84 - w * 0.2,
          measuredAt: at,
          createdAt: at,
          updatedAt: at,
        });
    }

    // un solo programma attivo
    await db.programs.toCollection().modify({ isActive: false });
    await db.templates.bulkPut(templates);
    await db.programs.put(program);
    await db.sessions.bulkPut(sessions);
    await db.sets.bulkPut(sets);
    await db.measurements.bulkPut(measurements);

    // riepiloghi e record calcolati come per le sessioni vere
    const exerciseIds = [...new Set(sets.map((s) => s.exerciseId))];
    await deps.records.recomputeForExercises(exerciseIds);
    for (const s of sessions) await deps.sessions.recomputeSummary(s.id);
  }
}

function mkSet(
  id: string,
  sessionId: string,
  sessionExerciseId: string,
  exerciseId: string,
  performedAt: number,
  order: number,
  type: SetEntry['type'],
  weightKg: number,
  reps: number,
  completedAt: number,
): SetEntry {
  return {
    id,
    sessionId,
    sessionExerciseId,
    exerciseId,
    performedAt,
    order,
    type,
    weightKg,
    reps,
    completed: true,
    completedAt,
    createdAt: completedAt,
    updatedAt: completedAt,
  };
}

export { isDemo };
