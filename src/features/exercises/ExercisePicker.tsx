import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { useExercises } from '@/db/hooks';
import type { Exercise } from '@/domain/types';
import { ExerciseEditor } from './ExerciseEditor';
import { ExerciseFilters, type ExerciseFilterState } from './ExerciseFilters';
import { ExerciseRow } from './ExerciseRow';

/** Selettore esercizi: uno solo (sostituzione) o più di uno (aggiunta). */
export function ExercisePicker({
  open,
  title = 'Aggiungi esercizi',
  multiple = true,
  onClose,
  onPick,
}: {
  open: boolean;
  title?: string;
  multiple?: boolean;
  onClose: () => void;
  onPick: (ids: string[]) => void;
}) {
  const [filter, setFilter] = useState<ExerciseFilterState>({ query: '' });
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const exercises = useExercises(filter);

  useEffect(() => {
    if (open) setSelected([]);
  }, [open]);

  const toggle = (e: Exercise) => {
    if (!multiple) {
      onPick([e.id]);
      onClose();
      return;
    }
    setSelected((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]));
  };

  return (
    <>
      <Sheet
        open={open && !creating}
        title={title}
        onClose={onClose}
        tall
        footer={
          multiple ? (
            <Button
              block
              size="lg"
              disabled={selected.length === 0}
              onClick={() => {
                onPick(selected);
                onClose();
              }}
            >
              Aggiungi {selected.length > 0 ? `(${selected.length})` : ''}
            </Button>
          ) : undefined
        }
      >
        <div className="sticky top-0 z-10 -mx-4 bg-surface px-4 pb-2">
          <ExerciseFilters value={filter} onChange={setFilter} />
        </div>
        <div className="space-y-2 pt-2">
          {exercises?.map((e) => (
            <ExerciseRow
              key={e.id}
              exercise={e}
              selected={multiple ? selected.includes(e.id) : undefined}
              onClick={() => toggle(e)}
            />
          ))}
          <button
            onClick={() => setCreating(true)}
            className="flex min-h-14 w-full items-center gap-2 rounded-2xl border border-dashed border-line px-4 font-semibold text-muted active:bg-surface-2"
          >
            <Plus size={20} /> Crea {filter.query ? `"${filter.query}"` : 'nuovo esercizio'}
          </button>
        </div>
      </Sheet>
      <ExerciseEditor
        open={creating}
        initialName={filter.query}
        onClose={() => setCreating(false)}
        onSaved={(e) => {
          if (multiple) setSelected((s) => [...s, e.id]);
          else {
            onPick([e.id]);
            onClose();
          }
        }}
      />
    </>
  );
}
