import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { useNavigate, useParams } from 'react-router-dom';
import { MoreVertical, Plus, Trash2 } from 'lucide-react';
import { DetailPage } from '@/components/BackHeader';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConfirmButton } from '@/components/ConfirmButton';
import { TextArea, TextField } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { Sheet } from '@/components/Sheet';
import { Stat } from '@/components/Stat';
import { useRepos, useSettings } from '@/db/hooks';
import type { Session, SessionExercise, SetEntry } from '@/domain/types';
import { formatDurationLong } from '@/lib/format';
import { newId } from '@/lib/id';
import { formatVolume } from '@/lib/units';
import { ExercisePicker } from '../exercises/ExercisePicker';
import { newSet } from '../session/actions';
import { SetMenu } from '../session/SetMenu';
import { SetRow } from '../session/SetRow';

/** Dettaglio di una sessione passata, modificabile. Riepilogo e record si ricalcolano all'uscita. */
export function SessionDetailPage() {
  const { id = '' } = useParams();
  const repos = useRepos();
  const settings = useSettings();
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const full = await repos.sessions.get(id);
    if (!full) return null;
    return { ...full, exercises: await repos.exercises.getMany(full.session.exercises.map((e) => e.exerciseId)) };
  }, [repos, id]);
  const dirty = useRef(false);
  const [menuSetId, setMenuSetId] = useState<string | null>(null);
  const [exMenu, setExMenu] = useState<SessionExercise | null>(null);
  const [picker, setPicker] = useState(false);

  useEffect(
    () => () => {
      if (dirty.current) void repos.sessions.recomputeSummary(id);
    },
    [repos, id],
  );

  if (data === undefined) return null;
  if (data === null)
    return (
      <DetailPage title="Sessione" fallback="/storico">
        <p className="text-muted">Sessione non trovata.</p>
      </DetailPage>
    );
  const { session, sets, exercises } = data;
  const touch = () => (dirty.current = true);
  const updateSession = (patch: Partial<Session>) => {
    touch();
    void repos.sessions.update(session.id, patch);
  };
  const updateSet = (s: SetEntry, patch: Partial<SetEntry>) => {
    touch();
    void repos.sessions.upsertSet({ ...s, ...patch });
  };
  const menuSet = sets.find((s) => s.id === menuSetId) ?? null;

  const changeDate = async (value: string) => {
    const at = new Date(value).getTime();
    if (!Number.isFinite(at)) return;
    const delta = at - session.startedAt;
    touch();
    await repos.sessions.update(session.id, {
      startedAt: at,
      endedAt: session.endedAt !== undefined ? session.endedAt + delta : undefined,
    });
    for (const s of sets)
      await repos.sessions.upsertSet({
        ...s,
        performedAt: at,
        completedAt: s.completedAt !== undefined ? s.completedAt + delta : undefined,
      });
  };

  const addSet = (se: SessionExercise) => {
    const own = sets.filter((s) => s.sessionExerciseId === se.id);
    const last = own[own.length - 1];
    touch();
    void repos.sessions.upsertSet(
      newSet(session, se, own.length ? Math.max(...own.map((s) => s.order)) + 1 : 0, 'normal', {
        weightKg: last?.weightKg,
        reps: last?.reps,
        durationSec: last?.durationSec,
        distanceM: last?.distanceM,
        completed: true,
        completedAt: session.startedAt,
      }),
    );
  };

  return (
    <DetailPage title={session.name} fallback="/storico">
      <div className="space-y-3">
        <TextField label="Nome" value={session.name} onChange={(e) => updateSession({ name: e.target.value })} />
        <TextField
          label="Data e ora"
          type="datetime-local"
          value={format(session.startedAt, "yyyy-MM-dd'T'HH:mm")}
          onChange={(e) => void changeDate(e.target.value)}
        />
      </div>
      {session.summary && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Stat label="Durata" value={formatDurationLong(session.summary.durationSec)} />
          <Stat label="Serie" value={session.summary.completedSets} />
          <Stat label="Volume" value={formatVolume(session.summary.totalVolumeKg, settings.unit, true)} />
        </div>
      )}

      <div className="mt-4 space-y-3">
        {session.exercises.map((se) => {
          const ex = exercises.get(se.exerciseId);
          const own = sets.filter((s) => s.sessionExerciseId === se.id);
          let n = 0;
          return (
            <Card key={se.id} className="p-3">
              <div className="flex items-center gap-1">
                <button
                  className="min-w-0 flex-1 px-1 text-left"
                  onClick={() => navigate(`/esercizi/${encodeURIComponent(se.exerciseId)}`)}
                >
                  <h3 className="truncate text-lg font-bold">{ex?.name ?? '…'}</h3>
                </button>
                <IconButton label="Opzioni esercizio" onClick={() => setExMenu(se)}>
                  <MoreVertical size={22} />
                </IconButton>
              </div>
              <div className="mt-2 space-y-1.5">
                {own.map((s) => {
                  if (s.type !== 'warmup') n++;
                  return (
                    <SetRow
                      key={s.id}
                      set={s}
                      number={n}
                      tracking={ex?.trackingType ?? 'weight_reps'}
                      unit={settings.unit}
                      placeholder={{}}
                      showToggle={false}
                      onChange={(patch) => updateSet(s, patch)}
                      onToggle={() => undefined}
                      onMenu={() => setMenuSetId(s.id)}
                      onUsePrevious={() => undefined}
                    />
                  );
                })}
              </div>
              <button
                onClick={() => addSet(se)}
                className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface-2 font-semibold active:bg-line"
              >
                <Plus size={20} /> Aggiungi serie
              </button>
              {se.notes && <p className="mt-2 px-1 text-sm text-muted">{se.notes}</p>}
            </Card>
          );
        })}
      </div>

      <Button variant="secondary" block className="mt-3" icon={<Plus size={20} />} onClick={() => setPicker(true)}>
        Aggiungi esercizio
      </Button>
      <TextArea
        className="mt-4"
        label="Note"
        value={session.notes ?? ''}
        onChange={(e) => updateSession({ notes: e.target.value || undefined })}
      />

      <ConfirmButton
        variant="danger"
        block
        className="mt-8"
        icon={<Trash2 size={20} />}
        confirmLabel="Tocca di nuovo per eliminare"
        onConfirm={async () => {
          dirty.current = false;
          await repos.sessions.remove(session.id);
          navigate('/storico', { replace: true });
        }}
      >
        Elimina sessione
      </ConfirmButton>

      <SetMenu
        set={menuSet}
        onClose={() => setMenuSetId(null)}
        onChange={(patch) => menuSet && updateSet(menuSet, patch)}
        onDelete={() => {
          if (!menuSet) return;
          touch();
          void repos.sessions.deleteSet(menuSet.id);
        }}
      />
      <Sheet
        open={!!exMenu}
        title={exMenu ? (exercises.get(exMenu.exerciseId)?.name ?? 'Esercizio') : ''}
        onClose={() => setExMenu(null)}
      >
        <div className="pt-2">
          <ConfirmButton
            variant="danger"
            block
            confirmLabel="Tocca di nuovo per rimuovere"
            onConfirm={async () => {
              if (!exMenu) return;
              touch();
              for (const s of sets.filter((x) => x.sessionExerciseId === exMenu.id))
                await repos.sessions.deleteSet(s.id);
              await repos.sessions.update(session.id, {
                exercises: session.exercises.filter((e) => e.id !== exMenu.id),
              });
              setExMenu(null);
            }}
          >
            Rimuovi esercizio dalla sessione
          </ConfirmButton>
        </div>
      </Sheet>
      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        onPick={async (ids) => {
          touch();
          const exs = await repos.exercises.getMany(ids);
          const added: SessionExercise[] = ids.map((exerciseId) => ({
            id: newId(),
            exerciseId,
            restSec: exs.get(exerciseId)?.defaultRestSec ?? settings.defaultRestSec,
          }));
          for (const se of added) {
            await repos.sessions.upsertSet(
              newSet(session, se, 0, 'normal', { completed: true, completedAt: session.startedAt }),
            );
          }
          await repos.sessions.update(session.id, { exercises: [...session.exercises, ...added] });
        }}
      />
    </DetailPage>
  );
}
