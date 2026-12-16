// Operazioni della sessione live. Ogni modifica è salvata subito (salvataggio continuo).
import type { Repositories } from '@/db/repositories';
import type { Exercise, Session, SessionExercise, SetEntry, SetType } from '@/domain/types';
import { newId } from '@/lib/id';

export function newSet(
  session: Session,
  se: SessionExercise,
  order: number,
  type: SetType = 'normal',
  from?: Partial<SetEntry>,
): SetEntry {
  const t = Date.now();
  return {
    id: newId(),
    sessionId: session.id,
    sessionExerciseId: se.id,
    exerciseId: se.exerciseId,
    performedAt: session.startedAt,
    order,
    type,
    completed: false,
    createdAt: t,
    updatedAt: t,
    ...from,
  };
}

export async function addSet(
  repos: Repositories,
  session: Session,
  se: SessionExercise,
  sets: SetEntry[],
): Promise<void> {
  const own = sets.filter((s) => s.sessionExerciseId === se.id);
  const order = own.length ? Math.max(...own.map((s) => s.order)) + 1 : 0;
  const last = own[own.length - 1];
  await repos.sessions.upsertSet(
    newSet(session, se, order, last?.type === 'warmup' ? 'normal' : (last?.type ?? 'normal'), {
      weightKg: last?.weightKg,
      reps: last?.reps,
      durationSec: last?.durationSec,
      distanceM: last?.distanceM,
    }),
  );
}

export async function addExercises(
  repos: Repositories,
  session: Session,
  exerciseIds: string[],
  defaultRestSec: number,
): Promise<void> {
  const exs = await repos.exercises.getMany(exerciseIds);
  const added: SessionExercise[] = [];
  for (const exerciseId of exerciseIds) {
    const se: SessionExercise = {
      id: newId(),
      exerciseId,
      restSec: exs.get(exerciseId)?.defaultRestSec ?? defaultRestSec,
    };
    added.push(se);
    const last = await repos.sessions.lastPerformance(exerciseId, { excludeSessionId: session.id });
    const count = Math.max(1, Math.min(10, last.filter((s) => s.type !== 'warmup').length || 3));
    for (let i = 0; i < count; i++) await repos.sessions.upsertSet(newSet(session, se, i));
  }
  await repos.sessions.update(session.id, { exercises: [...session.exercises, ...added] });
}

export async function removeExercise(
  repos: Repositories,
  session: Session,
  seId: string,
  sets: SetEntry[],
): Promise<void> {
  for (const s of sets.filter((x) => x.sessionExerciseId === seId)) await repos.sessions.deleteSet(s.id);
  const exercises = session.exercises.filter((e) => e.id !== seId);
  await repos.sessions.update(session.id, { exercises, groups: pruneGroups(session, exercises) });
}

export async function replaceExercise(
  repos: Repositories,
  session: Session,
  seId: string,
  exercise: Exercise,
  sets: SetEntry[],
): Promise<void> {
  const exercises = session.exercises.map((e) =>
    e.id === seId ? { ...e, exerciseId: exercise.id, replacedExerciseId: e.replacedExerciseId ?? e.exerciseId } : e,
  );
  for (const s of sets.filter((x) => x.sessionExerciseId === seId)) {
    // i valori del vecchio esercizio non hanno senso sul nuovo
    await repos.sessions.upsertSet({
      ...s,
      exerciseId: exercise.id,
      ...(s.completed ? {} : { weightKg: undefined, reps: undefined }),
    });
  }
  await repos.sessions.update(session.id, { exercises });
}

export async function moveExercise(repos: Repositories, session: Session, seId: string, dir: -1 | 1): Promise<void> {
  const i = session.exercises.findIndex((e) => e.id === seId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= session.exercises.length) return;
  const exercises = [...session.exercises];
  [exercises[i], exercises[j]] = [exercises[j]!, exercises[i]!];
  await repos.sessions.update(session.id, { exercises });
}

function pruneGroups(session: Session, exercises: SessionExercise[]) {
  return session.groups.filter((g) => exercises.filter((e) => e.groupId === g.id).length >= 2);
}

/**
 * Recupero da avviare dopo aver completato una serie, o null se non serve
 * (in una superserie/circuito il recupero parte solo dopo l'ultimo esercizio del gruppo).
 */
export function restAfterSet(session: Session, se: SessionExercise): number | null {
  if (!se.groupId) return se.restSec;
  const members = session.exercises.filter((e) => e.groupId === se.groupId);
  if (members[members.length - 1]?.id !== se.id) return null;
  const group = session.groups.find((g) => g.id === se.groupId);
  return group?.type === 'circuit' ? (group.restAfterRoundSec ?? se.restSec) : se.restSec;
}

export async function startRest(repos: Repositories, session: Session, setId: string, seconds: number): Promise<void> {
  if (seconds <= 0) return;
  const now = Date.now();
  await repos.sessions.update(session.id, { restTimer: { setId, startedAt: now, endsAt: now + seconds * 1000 } });
}

export async function adjustRest(repos: Repositories, session: Session, deltaSec: number): Promise<void> {
  const t = session.restTimer;
  if (!t) return;
  const endsAt = Math.max(Date.now() + 1000, t.endsAt + deltaSec * 1000);
  await repos.sessions.update(session.id, { restTimer: { ...t, endsAt } });
}

export async function stopRest(repos: Repositories, session: Session): Promise<void> {
  await repos.sessions.update(session.id, { restTimer: undefined });
}
