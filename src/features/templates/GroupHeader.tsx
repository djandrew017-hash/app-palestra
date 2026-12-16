import type { ExerciseGroup } from '@/domain/types';
import { formatDuration } from '@/lib/format';

/** Etichetta di superserie/circuito con scelta del tipo e dei giri. */
export function GroupHeader({ group, onChange }: { group: ExerciseGroup; onChange?: (g: ExerciseGroup) => void }) {
  const label = group.type === 'superset' ? 'Superserie' : 'Circuito';
  if (!onChange) return <p className="mb-1 text-xs font-bold uppercase tracking-wide text-accent">{label}</p>;
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label="Tipo di gruppo" className="flex rounded-lg bg-surface-2 p-0.5 text-sm">
        {(['superset', 'circuit'] as const).map((t) => (
          <button
            key={t}
            role="radio"
            aria-checked={group.type === t}
            onClick={() => onChange({ ...group, type: t })}
            className={`min-h-9 rounded-md px-3 font-semibold ${group.type === t ? 'bg-accent text-accent-fg' : 'text-muted'}`}
          >
            {t === 'superset' ? 'Superserie' : 'Circuito'}
          </button>
        ))}
      </div>
      {group.type === 'circuit' && (
        <span className="text-sm text-muted">
          recupero tra i giri{' '}
          <button
            className="min-h-9 rounded-md bg-surface-2 px-2 font-semibold text-fg"
            onClick={() => onChange({ ...group, restAfterRoundSec: ((group.restAfterRoundSec ?? 90) % 300) + 30 })}
          >
            {formatDuration(group.restAfterRoundSec ?? 90)}
          </button>
        </span>
      )}
    </div>
  );
}
