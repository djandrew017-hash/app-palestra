import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { DetailPage } from '@/components/BackHeader';
import { EmptyState } from '@/components/EmptyState';
import { Toggle } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { useExercises } from '@/db/hooks';
import { ExerciseEditor } from './ExerciseEditor';
import { ExerciseFilters, type ExerciseFilterState } from './ExerciseFilters';
import { ExerciseRow } from './ExerciseRow';

export function ExercisesPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<ExerciseFilterState>({ query: '' });
  const [archived, setArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const exercises = useExercises({ ...filter, includeArchived: archived });

  return (
    <DetailPage
      title="Esercizi"
      fallback="/allenamenti"
      action={
        <IconButton label="Nuovo esercizio" onClick={() => setCreating(true)}>
          <Plus size={26} />
        </IconButton>
      }
    >
      <ExerciseFilters value={filter} onChange={setFilter} />
      <Toggle label="Mostra archiviati" checked={archived} onChange={setArchived} />
      <p className="mb-2 px-1 text-sm text-muted">{exercises?.length ?? 0} esercizi</p>
      <div className="space-y-2">
        {exercises?.map((e) => (
          <ExerciseRow key={e.id} exercise={e} onClick={() => navigate(`/esercizi/${encodeURIComponent(e.id)}`)} />
        ))}
        {exercises?.length === 0 && (
          <EmptyState title="Nessun esercizio trovato">Prova a cambiare i filtri o creane uno nuovo.</EmptyState>
        )}
      </div>
      <ExerciseEditor open={creating} onClose={() => setCreating(false)} />
    </DetailPage>
  );
}
