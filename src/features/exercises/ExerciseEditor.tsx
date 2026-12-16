import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Chip, TextArea, TextField } from '@/components/Field';
import { NumberStepper } from '@/components/NumberStepper';
import { Sheet } from '@/components/Sheet';
import { useRepos, useSettings } from '@/db/hooks';
import { EQUIPMENT_LABELS, EQUIPMENT_LIST, MUSCLE_GROUPS, MUSCLE_LABELS, TRACKING_LABELS } from '@/domain/constants';
import type { Exercise, NewExercise, TrackingType } from '@/domain/types';
import { formatDuration } from '@/lib/format';

const EMPTY: NewExercise = {
  name: '',
  primaryMuscle: 'petto',
  secondaryMuscles: [],
  equipment: 'bilanciere',
  trackingType: 'weight_reps',
};

/** Crea o modifica un esercizio. */
export function ExerciseEditor({
  open,
  exercise,
  initialName,
  onClose,
  onSaved,
}: {
  open: boolean;
  exercise?: Exercise;
  initialName?: string;
  onClose: () => void;
  onSaved?: (e: Exercise) => void;
}) {
  const repos = useRepos();
  const settings = useSettings();
  const [form, setForm] = useState<NewExercise>(EMPTY);

  useEffect(() => {
    if (!open) return;
    setForm(
      exercise
        ? {
            name: exercise.name,
            primaryMuscle: exercise.primaryMuscle,
            secondaryMuscles: exercise.secondaryMuscles,
            equipment: exercise.equipment,
            trackingType: exercise.trackingType,
            defaultRestSec: exercise.defaultRestSec,
            notes: exercise.notes,
          }
        : { ...EMPTY, name: initialName ?? '' },
    );
  }, [open, exercise, initialName]);

  const save = async () => {
    const name = form.name.trim();
    if (!name) return;
    if (exercise) {
      await repos.exercises.update(exercise.id, { ...form, name });
      onSaved?.({ ...exercise, ...form, name });
    } else {
      onSaved?.(await repos.exercises.create({ ...form, name }));
    }
    onClose();
  };

  const toggleSecondary = (m: (typeof MUSCLE_GROUPS)[number]) =>
    setForm((f) => ({
      ...f,
      secondaryMuscles: f.secondaryMuscles.includes(m)
        ? f.secondaryMuscles.filter((x) => x !== m)
        : [...f.secondaryMuscles, m],
    }));

  return (
    <Sheet
      open={open}
      title={exercise ? 'Modifica esercizio' : 'Nuovo esercizio'}
      onClose={onClose}
      tall
      footer={
        <div className="flex gap-2">
          {exercise && (
            <ConfirmButton
              variant="secondary"
              confirmLabel={exercise.archived ? 'Ripristina?' : 'Archivia?'}
              onConfirm={async () => {
                await repos.exercises.setArchived(exercise.id, !exercise.archived);
                onClose();
              }}
            >
              {exercise.archived ? 'Ripristina' : 'Archivia'}
            </ConfirmButton>
          )}
          <Button block onClick={() => void save()} disabled={!form.name.trim()}>
            Salva
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pt-2">
        <TextField
          label="Nome"
          value={form.name}
          autoFocus={!exercise}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-muted">Muscolo principale</legend>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_GROUPS.map((m) => (
              <Chip
                key={m}
                active={form.primaryMuscle === m}
                onClick={() =>
                  setForm({ ...form, primaryMuscle: m, secondaryMuscles: form.secondaryMuscles.filter((x) => x !== m) })
                }
              >
                {MUSCLE_LABELS[m]}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-muted">Muscoli secondari</legend>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_GROUPS.filter((m) => m !== form.primaryMuscle).map((m) => (
              <Chip key={m} active={form.secondaryMuscles.includes(m)} onClick={() => toggleSecondary(m)}>
                {MUSCLE_LABELS[m]}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-muted">Attrezzo</legend>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_LIST.map((e) => (
              <Chip key={e} active={form.equipment === e} onClick={() => setForm({ ...form, equipment: e })}>
                {EQUIPMENT_LABELS[e]}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-muted">Cosa registri</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TRACKING_LABELS) as TrackingType[]).map((t) => (
              <Chip key={t} active={form.trackingType === t} onClick={() => setForm({ ...form, trackingType: t })}>
                {TRACKING_LABELS[t]}
              </Chip>
            ))}
          </div>
        </fieldset>

        <NumberStepper
          label="Recupero"
          value={form.defaultRestSec ?? settings.defaultRestSec}
          step={15}
          min={0}
          max={600}
          format={(v) => (form.defaultRestSec === undefined ? `${formatDuration(v)}*` : formatDuration(v))}
          onChange={(defaultRestSec) => setForm({ ...form, defaultRestSec })}
        />
        {form.defaultRestSec === undefined && (
          <p className="-mt-3 text-sm text-muted">* recupero predefinito delle impostazioni</p>
        )}

        <TextArea
          label="Note"
          value={form.notes ?? ''}
          onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })}
        />
      </div>
    </Sheet>
  );
}
