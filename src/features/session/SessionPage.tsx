import { useCallback, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Flag, Plus } from 'lucide-react';
import { Button } from '@/components/Button';
import { ConfirmButton } from '@/components/ConfirmButton';
import { EmptyState } from '@/components/EmptyState';
import { TextArea, TextField } from '@/components/Field';
import { Sheet } from '@/components/Sheet';
import { useActiveSession, useRepos, useSettings } from '@/db/hooks';
import type { Session, SetEntry } from '@/domain/types';
import { useNow } from '@/hooks/useNow';
import { useWakeLock } from '@/hooks/useWakeLock';
import { suggestProgression } from '@/lib/calc/progression';
import { unlockAudio } from '@/lib/feedback';
import { formatDuration } from '@/lib/format';
import { ExercisePicker } from '../exercises/ExercisePicker';
import { GroupHeader } from '../templates/GroupHeader';
import * as A from './actions';
import { ExerciseBlock } from './ExerciseBlock';
import { PlateCalculator } from './PlateCalculator';
import { RestTimerBar } from './RestTimerBar';
import { SetMenu } from './SetMenu';
import type { SetPlaceholder } from './SetRow';

export function SessionPage() {
  const session = useActiveSession();
  const navigate = useNavigate();
  if (session === undefined) return null;
  if (session === null) {
    return (
      <div className="pt-safe mx-auto max-w-xl p-4">
        <EmptyState title="Nessuna sessione in corso">
          <Button className="mt-2" onClick={() => navigate('/')}>
            Torna alla Home
          </Button>
        </EmptyState>
      </div>
    );
  }
  return <LiveSession session={session} />;
}

function LiveSession({ session }: { session: Session }) {
  const repos = useRepos();
  const settings = useSettings();
  const navigate = useNavigate();
  const now = useNow(1000);
  useWakeLock(settings.keepScreenOn);

  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'replace'; seId: string } | null>(null);
  const [menuSetId, setMenuSetId] = useState<string | null>(null);
  const [plates, setPlates] = useState<{ open: boolean; kg?: number }>({ open: false });
  const [finishing, setFinishing] = useState(false);
  const [editingInfo, setEditingInfo] = useState(false);

  const data = useLiveQuery(async () => {
    const full = await repos.sessions.get(session.id);
    const ids = session.exercises.map((e) => e.exerciseId);
    const exercises = await repos.exercises.getMany(ids);
    const previous = new Map<string, SetEntry[]>();
    for (const id of new Set(ids))
      previous.set(id, await repos.sessions.lastPerformance(id, { excludeSessionId: session.id }));
    return { sets: full?.sets ?? [], exercises, previous };
  }, [repos, session.id, session.exercises]);

  const sets = data?.sets ?? [];
  const menuSet = sets.find((s) => s.id === menuSetId) ?? null;
  const update = (s: SetEntry, patch: Partial<SetEntry>) => void repos.sessions.upsertSet({ ...s, ...patch });

  const toggle = async (s: SetEntry, ph: SetPlaceholder) => {
    unlockAudio();
    if (s.completed) {
      await repos.sessions.upsertSet({ ...s, completed: false, completedAt: undefined });
      if (session.restTimer?.setId === s.id) await A.stopRest(repos, session);
      return;
    }
    await repos.sessions.upsertSet({
      ...s,
      weightKg: s.weightKg ?? ph.weightKg,
      reps: s.reps ?? ph.reps,
      durationSec: s.durationSec ?? ph.durationSec,
      distanceM: s.distanceM ?? ph.distanceM,
      completed: true,
      completedAt: Date.now(),
    });
    const se = session.exercises.find((e) => e.id === s.sessionExerciseId);
    const rest = se ? A.restAfterSet(session, se) : null;
    if (rest) await A.startRest(repos, session, s.id, rest);
  };

  const stopRest = useCallback(() => void A.stopRest(repos, session), [repos, session]);
  const completed = sets.filter((s) => s.completed);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl px-3 pb-56">
      <header className="pt-safe sticky top-0 z-10 -mx-3 bg-bg/95 px-2 backdrop-blur">
        <div className="flex items-center gap-1 py-2">
          <button
            aria-label="Riduci"
            onClick={() => navigate('/')}
            className="grid h-12 w-12 place-items-center rounded-xl active:bg-surface"
          >
            <ChevronDown size={28} />
          </button>
          <button className="min-w-0 flex-1 text-center" onClick={() => setEditingInfo(true)}>
            <p className="truncate text-sm text-muted">{session.name}</p>
            <p className="tabular text-2xl leading-tight font-bold">
              {formatDuration((now - session.startedAt) / 1000)}
            </p>
          </button>
          <Button className="min-h-12 px-4" icon={<Flag size={18} />} onClick={() => setFinishing(true)}>
            Fine
          </Button>
        </div>
      </header>

      <div className="mt-2 space-y-3">
        {session.exercises.length === 0 && <EmptyState title="Sessione vuota">Aggiungi il primo esercizio.</EmptyState>}
        {session.exercises.map((se, i) => {
          const group = se.groupId ? session.groups.find((g) => g.id === se.groupId) : undefined;
          const first = group && session.exercises[i - 1]?.groupId !== se.groupId;
          const exercise = data?.exercises.get(se.exerciseId);
          const previous = data?.previous.get(se.exerciseId) ?? [];
          const suggestion = exercise
            ? suggestProgression({
                lastSets: previous,
                repMax: se.targets?.repMax,
                targetSets: se.targets?.targetSets,
                equipment: exercise.equipment,
                settings: settings.progression,
              })
            : null;
          const own = sets.filter((s) => s.sessionExerciseId === se.id);
          return (
            <div key={se.id} className={group ? 'border-l-4 border-accent pl-2' : ''}>
              {first && group && <GroupHeader group={group} />}
              <ExerciseBlock
                se={se}
                exercise={exercise}
                sets={own}
                previous={previous}
                suggestion={suggestion}
                unit={settings.unit}
                isFirst={i === 0}
                isLast={i === session.exercises.length - 1}
                onSetChange={update}
                onToggleSet={(s, ph) => void toggle(s, ph)}
                onSetMenu={(s) => setMenuSetId(s.id)}
                onAddSet={() => void A.addSet(repos, session, se, sets)}
                onApplySuggestion={(kg) => {
                  for (const s of own) if (!s.completed && s.type !== 'warmup') update(s, { weightKg: kg });
                }}
                onNotes={(notes) =>
                  void repos.sessions.update(session.id, {
                    exercises: session.exercises.map((e) => (e.id === se.id ? { ...e, notes } : e)),
                  })
                }
                onRemove={() => void A.removeExercise(repos, session, se.id, sets)}
                onReplace={() => setPicker({ mode: 'replace', seId: se.id })}
                onMove={(dir) => void A.moveExercise(repos, session, se.id, dir)}
                onPlates={(kg) => setPlates({ open: true, kg })}
              />
            </div>
          );
        })}

        <Button
          variant="secondary"
          size="lg"
          block
          icon={<Plus size={22} />}
          onClick={() => setPicker({ mode: 'add' })}
        >
          Aggiungi esercizio
        </Button>
        <TextArea
          label="Note della sessione"
          value={session.notes ?? ''}
          onChange={(e) => void repos.sessions.update(session.id, { notes: e.target.value || undefined })}
        />
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-20">
        <div className="mx-auto max-w-xl px-3 pb-3">
          <RestTimerBar
            timer={session.restTimer}
            now={now}
            sound={settings.timerSound}
            vibration={settings.timerVibration}
            onAdjust={(d) => void A.adjustRest(repos, session, d)}
            onStop={stopRest}
          />
        </div>
      </div>

      <ExercisePicker
        open={picker !== null}
        multiple={picker?.mode === 'add'}
        title={picker?.mode === 'replace' ? 'Sostituisci esercizio' : 'Aggiungi esercizi'}
        onClose={() => setPicker(null)}
        onPick={async (ids) => {
          if (picker?.mode === 'replace') {
            const ex = await repos.exercises.get(ids[0]!);
            if (ex) await A.replaceExercise(repos, session, picker.seId, ex, sets);
          } else await A.addExercises(repos, session, ids, settings.defaultRestSec);
        }}
      />
      <SetMenu
        set={menuSet}
        onClose={() => setMenuSetId(null)}
        onChange={(patch) => menuSet && update(menuSet, patch)}
        onDelete={() => menuSet && void repos.sessions.deleteSet(menuSet.id)}
      />
      <PlateCalculator open={plates.open} initialKg={plates.kg} onClose={() => setPlates({ open: false })} />

      <Sheet open={editingInfo} title="Sessione" onClose={() => setEditingInfo(false)}>
        <div className="space-y-4 pt-2">
          <TextField
            label="Nome"
            value={session.name}
            onChange={(e) => void repos.sessions.update(session.id, { name: e.target.value })}
          />
          <ConfirmButton
            variant="danger"
            block
            confirmLabel="Tocca di nuovo: la sessione verrà eliminata"
            onConfirm={async () => {
              await repos.sessions.discard(session.id);
              navigate('/');
            }}
          >
            Annulla sessione
          </ConfirmButton>
        </div>
      </Sheet>

      <Sheet open={finishing} title="Terminare l'allenamento?" onClose={() => setFinishing(false)}>
        <div className="space-y-3 pt-2">
          <p className="text-muted">
            {completed.length} serie completate su {sets.length}.
            {sets.length > completed.length && ' Le serie non spuntate non verranno salvate.'}
          </p>
          <Button
            size="lg"
            block
            disabled={completed.length === 0}
            onClick={async () => {
              await repos.sessions.finish(session.id);
              navigate(`/sessione/riepilogo/${session.id}`, { replace: true });
            }}
          >
            Termina e salva
          </Button>
          {completed.length === 0 && (
            <ConfirmButton
              variant="danger"
              block
              confirmLabel="Tocca di nuovo per eliminare"
              onConfirm={async () => {
                await repos.sessions.discard(session.id);
                navigate('/');
              }}
            >
              Nessuna serie: elimina la sessione
            </ConfirmButton>
          )}
          <Button variant="secondary" block onClick={() => setFinishing(false)}>
            Continua l'allenamento
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
