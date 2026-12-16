import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, Play, Plus } from 'lucide-react';
import { DetailPage } from '@/components/BackHeader';
import { Button } from '@/components/Button';
import { SectionTitle } from '@/components/Card';
import { ConfirmButton } from '@/components/ConfirmButton';
import { TextArea, TextField } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { SortableList } from '@/components/SortableList';
import { useRepos, useSettings } from '@/db/hooks';
import type { ExerciseGroup, TemplateExercise, WorkoutTemplate } from '@/domain/types';
import { useDebouncedSave } from '@/hooks/useDebouncedSave';
import { linkWithNext, moveItem, normalizeGroups, unlink } from '@/lib/groups';
import { newId } from '@/lib/id';
import { ExercisePicker } from '../exercises/ExercisePicker';
import { useStartSession } from '../session/useStartSession';
import { TemplateExerciseItem } from './TemplateExerciseItem';
import { GroupHeader } from './GroupHeader';

export function TemplateEditorPage() {
  const { id = '' } = useParams();
  const repos = useRepos();
  const settings = useSettings();
  const navigate = useNavigate();
  const start = useStartSession();
  const [tpl, setTpl] = useState<WorkoutTemplate>();
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'replace'; index: number } | null>(null);

  useEffect(() => {
    void repos.templates.get(id).then(setTpl);
  }, [repos, id]);
  useDebouncedSave(tpl, (t) => repos.templates.save(t));

  const exercises = useLiveQuery(
    () => repos.exercises.getMany(tpl?.exercises.map((e) => e.exerciseId) ?? []),
    [repos, tpl?.exercises],
  );

  if (!tpl)
    return (
      <DetailPage title="Scheda" fallback="/allenamenti">
        {null}
      </DetailPage>
    );

  const update = (patch: Partial<WorkoutTemplate>) => setTpl((t) => (t ? { ...t, ...patch } : t));
  const setStructure = (items: TemplateExercise[], groups: ExerciseGroup[]) => {
    const n = normalizeGroups(items, groups);
    update({ exercises: n.items, groups: n.groups });
  };

  const addExercises = async (ids: string[]) => {
    const exs = await repos.exercises.getMany(ids);
    const added: TemplateExercise[] = ids.map((exerciseId) => {
      const timed = ['time', 'distance_time'].includes(exs.get(exerciseId)?.trackingType ?? '');
      return {
        id: newId(),
        exerciseId,
        warmupSets: 0,
        targetSets: 3,
        ...(timed ? { targetDurationSec: 60 } : { repMin: 8, repMax: 12 }),
      };
    });
    update({ exercises: [...tpl.exercises, ...added] });
  };

  return (
    <DetailPage
      title={tpl.name || 'Scheda'}
      fallback="/allenamenti"
      action={
        <IconButton
          label="Duplica scheda"
          onClick={async () => {
            await repos.templates.save(tpl);
            const copy = await repos.templates.duplicate(tpl.id);
            navigate(`/allenamenti/scheda/${copy.id}`, { replace: true });
          }}
        >
          <Copy size={22} />
        </IconButton>
      }
    >
      <div className="space-y-3">
        <TextField label="Nome" value={tpl.name} onChange={(e) => update({ name: e.target.value })} />
        <TextArea
          label="Note"
          rows={2}
          value={tpl.notes ?? ''}
          onChange={(e) => update({ notes: e.target.value || undefined })}
        />
      </div>

      <SectionTitle>Esercizi</SectionTitle>
      {tpl.exercises.length === 0 && (
        <p className="px-1 pb-2 text-muted">
          Aggiungi gli esercizi della scheda. Tieni premuta la maniglia per riordinarli.
        </p>
      )}
      <SortableList
        items={tpl.exercises}
        onMove={(from, to) => setStructure(moveItem(tpl.exercises, from, to), tpl.groups)}
        render={(te, i, handle) => {
          const group = te.groupId ? tpl.groups.find((g) => g.id === te.groupId) : undefined;
          const firstOfGroup = group && tpl.exercises[i - 1]?.groupId !== te.groupId;
          const lastOfGroup = group && tpl.exercises[i + 1]?.groupId !== te.groupId;
          return (
            <div className={group ? `border-l-4 border-accent pl-2 ${lastOfGroup ? '' : '-mb-2 pb-2'}` : ''}>
              {firstOfGroup && group && (
                <GroupHeader
                  group={group}
                  onChange={(g) => update({ groups: tpl.groups.map((x) => (x.id === g.id ? g : x)) })}
                />
              )}
              <TemplateExerciseItem
                te={te}
                exercise={exercises?.get(te.exerciseId)}
                defaultRest={settings.defaultRestSec}
                handle={handle}
                canLink={i < tpl.exercises.length - 1 && (!te.groupId || tpl.exercises[i + 1]?.groupId !== te.groupId)}
                onChange={(next) => update({ exercises: tpl.exercises.map((x) => (x.id === next.id ? next : x)) })}
                onRemove={() =>
                  setStructure(
                    tpl.exercises.filter((x) => x.id !== te.id),
                    tpl.groups,
                  )
                }
                onReplace={() => setPicker({ mode: 'replace', index: i })}
                onLink={() => {
                  const r = linkWithNext(tpl.exercises, tpl.groups, i, newId());
                  update({ exercises: r.items, groups: r.groups });
                }}
                onUnlink={() => {
                  const r = unlink(tpl.exercises, tpl.groups, i);
                  update({ exercises: r.items, groups: r.groups });
                }}
              />
            </div>
          );
        }}
      />
      <Button
        variant="secondary"
        block
        className="mt-3"
        icon={<Plus size={20} />}
        onClick={() => setPicker({ mode: 'add' })}
      >
        Aggiungi esercizi
      </Button>

      <div className="mt-8 space-y-2">
        <Button
          size="lg"
          block
          icon={<Play size={22} />}
          disabled={tpl.exercises.length === 0}
          onClick={async () => {
            await repos.templates.save(tpl);
            await start({ templateId: tpl.id });
          }}
        >
          Inizia allenamento
        </Button>
        <ConfirmButton
          variant="ghost"
          block
          confirmLabel={tpl.archived ? 'Tocca per ripristinare' : 'Tocca di nuovo per archiviare'}
          onConfirm={async () => {
            await repos.templates.save({ ...tpl, archived: !tpl.archived });
            navigate('/allenamenti');
          }}
        >
          {tpl.archived ? 'Ripristina scheda' : 'Archivia scheda'}
        </ConfirmButton>
      </div>

      <ExercisePicker
        open={picker !== null}
        multiple={picker?.mode === 'add'}
        title={picker?.mode === 'replace' ? 'Sostituisci esercizio' : 'Aggiungi esercizi'}
        onClose={() => setPicker(null)}
        onPick={(ids) => {
          if (picker?.mode === 'replace') {
            const index = picker.index;
            update({ exercises: tpl.exercises.map((x, i) => (i === index ? { ...x, exerciseId: ids[0]! } : x)) });
          } else void addExercises(ids);
        }}
      />
    </DetailPage>
  );
}
