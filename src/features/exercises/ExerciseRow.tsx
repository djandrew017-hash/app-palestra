import { Check } from 'lucide-react';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/domain/constants';
import type { Exercise } from '@/domain/types';

export function ExerciseRow({
  exercise,
  selected,
  onClick,
}: {
  exercise: Exercise;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-2 text-left ${selected ? 'bg-accent/15' : 'bg-surface active:bg-surface-2'}`}
    >
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold ${exercise.archived ? 'text-muted line-through' : ''}`}>
          {exercise.name}
        </p>
        <p className="truncate text-sm text-muted">
          {MUSCLE_LABELS[exercise.primaryMuscle]} · {EQUIPMENT_LABELS[exercise.equipment]}
          {exercise.isCustom && ' · personalizzato'}
        </p>
      </div>
      {selected !== undefined && (
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${selected ? 'bg-accent text-accent-fg' : 'border-2 border-line'}`}
        >
          {selected && <Check size={18} strokeWidth={3} />}
        </span>
      )}
    </button>
  );
}
