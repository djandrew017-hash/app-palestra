import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Calculator,
  History,
  MoreVertical,
  NotebookPen,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TextArea } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { Sheet } from '@/components/Sheet';
import type { Exercise, SessionExercise, SetEntry, WeightUnit } from '@/domain/types';
import type { ProgressionSuggestion } from '@/lib/calc/progression';
import { formatDuration } from '@/lib/format';
import { formatWeight } from '@/lib/units';
import { SetRow, type SetPlaceholder } from './SetRow';

export interface ExerciseBlockProps {
  se: SessionExercise;
  exercise?: Exercise;
  sets: SetEntry[];
  previous: SetEntry[];
  suggestion: ProgressionSuggestion | null;
  unit: WeightUnit;
  isFirst: boolean;
  isLast: boolean;
  onSetChange: (set: SetEntry, patch: Partial<SetEntry>) => void;
  onToggleSet: (set: SetEntry, placeholder: SetPlaceholder) => void;
  onSetMenu: (set: SetEntry) => void;
  onAddSet: () => void;
  onApplySuggestion: (weightKg: number) => void;
  onNotes: (notes: string | undefined) => void;
  onRemove: () => void;
  onReplace: () => void;
  onMove: (dir: -1 | 1) => void;
  onPlates: (kg?: number) => void;
}

export function ExerciseBlock(p: ExerciseBlockProps) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [showNotes, setShowNotes] = useState(!!p.se.notes);
  const tracking = p.exercise?.trackingType ?? 'weight_reps';
  const t = p.se.targets;

  // valori precedenti abbinati per posizione dentro lo stesso tipo (riscaldamento / lavoro)
  const prevWarm = p.previous.filter((s) => s.type === 'warmup');
  const prevWork = p.previous.filter((s) => s.type !== 'warmup');
  let wi = 0;
  let ki = 0;
  let workNumber = 0;

  const targetText = [
    t?.repMin !== undefined && t.repMax !== undefined
      ? t.repMin === t.repMax
        ? `${t.repMax} rip.`
        : `${t.repMin}–${t.repMax} rip.`
      : null,
    t?.targetDurationSec ? formatDuration(t.targetDurationSec) : null,
    t?.targetRpe ? `RPE ${t.targetRpe}` : null,
    `rec. ${formatDuration(p.se.restSec)}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="rounded-3xl bg-surface p-3" aria-label={p.exercise?.name}>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1 px-1 pt-1">
          <h3 className="text-lg leading-tight font-bold">{p.exercise?.name ?? '…'}</h3>
          <p className="tabular text-sm text-muted">{targetText}</p>
        </div>
        <IconButton label="Opzioni esercizio" onClick={() => setMenu(true)}>
          <MoreVertical size={22} />
        </IconButton>
      </div>

      {p.suggestion && tracking === 'weight_reps' && (
        <button
          onClick={() => p.onApplySuggestion(p.suggestion!.weightKg)}
          className={`mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold ${p.suggestion.kind === 'increase' ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-muted'}`}
        >
          <TrendingUp size={18} />
          {p.suggestion.kind === 'increase'
            ? `Progressione: ${formatWeight(p.suggestion.weightKg, p.unit)} (+${formatWeight(p.suggestion.incrementKg, p.unit)})`
            : `Ripeti ${formatWeight(p.suggestion.weightKg, p.unit)} e punta al massimo del range`}
          <span className="ml-auto text-xs font-normal opacity-80">applica</span>
        </button>
      )}

      {p.se.notes && !showNotes && (
        <button
          onClick={() => setShowNotes(true)}
          className="mt-2 w-full truncate rounded-xl bg-surface-2 px-3 py-2 text-left text-sm text-muted"
        >
          {p.se.notes}
        </button>
      )}
      {showNotes && (
        <TextArea
          label="Note esercizio"
          rows={2}
          className="mt-2"
          value={p.se.notes ?? ''}
          onChange={(e) => p.onNotes(e.target.value || undefined)}
        />
      )}

      <div className="mt-3 grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,4.5rem)_minmax(0,4rem)_3.25rem] gap-1.5 px-0 text-center text-xs font-semibold uppercase tracking-wide text-muted">
        <span>Serie</span>
        <span>Ultima</span>
        {tracking === 'weight_reps' && (
          <>
            <span>{p.unit}</span>
            <span>Rip</span>
          </>
        )}
        {tracking === 'reps' && (
          <>
            <span>+{p.unit}</span>
            <span>Rip</span>
          </>
        )}
        {tracking === 'time' && <span className="col-span-2">Tempo</span>}
        {tracking === 'distance_time' && (
          <>
            <span>km</span>
            <span>Tempo</span>
          </>
        )}
        <span>Fatto</span>
      </div>

      <div className="mt-1.5 space-y-1.5">
        {p.sets.map((s) => {
          const prev = s.type === 'warmup' ? prevWarm[wi++] : prevWork[ki++];
          if (s.type !== 'warmup') workNumber++;
          const placeholder: SetPlaceholder = {
            weightKg:
              s.type !== 'warmup' && p.suggestion && (s.type === 'normal' || s.type === 'failure')
                ? p.suggestion.weightKg
                : prev?.weightKg,
            reps: prev?.reps ?? (s.type === 'warmup' ? undefined : (t?.repMax ?? t?.repMin)),
            durationSec: prev?.durationSec ?? t?.targetDurationSec,
            distanceM: prev?.distanceM,
          };
          return (
            <SetRow
              key={s.id}
              set={s}
              number={workNumber}
              tracking={tracking}
              unit={p.unit}
              previous={prev}
              placeholder={placeholder}
              onChange={(patch) => p.onSetChange(s, patch)}
              onToggle={() => p.onToggleSet(s, placeholder)}
              onMenu={() => p.onSetMenu(s)}
              onUsePrevious={() =>
                prev &&
                p.onSetChange(s, {
                  weightKg: prev.weightKg,
                  reps: prev.reps,
                  durationSec: prev.durationSec,
                  distanceM: prev.distanceM,
                })
              }
            />
          );
        })}
      </div>

      <button
        onClick={p.onAddSet}
        className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface-2 font-semibold active:bg-line"
      >
        <Plus size={20} /> Aggiungi serie
      </button>

      <Sheet open={menu} title={p.exercise?.name ?? 'Esercizio'} onClose={() => setMenu(false)}>
        <div className="grid gap-2 pt-2">
          {[
            {
              icon: <NotebookPen size={20} />,
              label: showNotes ? 'Nascondi note' : 'Note',
              run: () => setShowNotes((v) => !v),
            },
            ...(p.exercise?.equipment === 'bilanciere'
              ? [
                  {
                    icon: <Calculator size={20} />,
                    label: 'Calcolatore dischi',
                    run: () => p.onPlates(p.sets.find((s) => !s.completed)?.weightKg ?? p.suggestion?.weightKg),
                  },
                ]
              : []),
            {
              icon: <History size={20} />,
              label: 'Storico esercizio',
              run: () => navigate(`/esercizi/${encodeURIComponent(p.se.exerciseId)}`),
            },
            { icon: <ArrowLeftRight size={20} />, label: 'Sostituisci', run: p.onReplace },
            ...(!p.isFirst ? [{ icon: <ArrowUp size={20} />, label: 'Sposta su', run: () => p.onMove(-1) }] : []),
            ...(!p.isLast ? [{ icon: <ArrowDown size={20} />, label: 'Sposta giù', run: () => p.onMove(1) }] : []),
            { icon: <Trash2 size={20} />, label: 'Rimuovi dalla sessione', run: p.onRemove, danger: true },
          ].map((a) => (
            <button
              key={a.label}
              onClick={() => {
                setMenu(false);
                a.run();
              }}
              className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 text-left font-semibold ${'danger' in a && a.danger ? 'bg-danger/15 text-danger' : 'bg-surface-2 active:bg-line'}`}
            >
              {a.icon}
              {a.label}
            </button>
          ))}
        </div>
      </Sheet>
    </section>
  );
}
