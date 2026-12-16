// Hook reattivi: si aggiornano da soli quando i dati cambiano (useLiveQuery di Dexie
// osserva le query eseguite dentro i repository).
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_SETTINGS } from '@/domain/constants';
import type { Settings } from '@/domain/types';
import type { ExerciseFilter } from '../repositories';
import { useRepos } from './RepositoryContext';

export { RepositoryProvider, useRepos } from './RepositoryContext';

export function useSettings(): Settings {
  const r = useRepos();
  return useLiveQuery(() => r.settings.get(), [r]) ?? DEFAULT_SETTINGS;
}

/** undefined = caricamento, null = nessuna sessione in corso */
export function useActiveSession() {
  const r = useRepos();
  return useLiveQuery(async () => (await r.sessions.getActive()) ?? null, [r]);
}

export function useActiveProgram() {
  const r = useRepos();
  return useLiveQuery(() => r.programs.getActive(), [r]);
}

export function useTemplates(includeArchived = false) {
  const r = useRepos();
  return useLiveQuery(() => r.templates.list({ includeArchived }), [r, includeArchived]);
}

export function usePrograms() {
  const r = useRepos();
  return useLiveQuery(() => r.programs.list(), [r]);
}

export function useExercises(filter: ExerciseFilter = {}) {
  const r = useRepos();
  return useLiveQuery(
    () => r.exercises.list(filter),
    [r, filter.query, filter.muscle, filter.equipment, filter.includeArchived],
  );
}

export function useCompletedSessions(range: { from?: number; to?: number } = {}) {
  const r = useRepos();
  return useLiveQuery(() => r.sessions.listCompleted(range), [r, range.from, range.to]);
}

export function useHasDemoData() {
  const r = useRepos();
  return useLiveQuery(() => r.demo.hasDemoData(), [r]);
}
