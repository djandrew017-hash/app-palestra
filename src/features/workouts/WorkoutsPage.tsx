import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Play, Plus } from 'lucide-react';
import { Card, SectionTitle } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Toggle } from '@/components/Field';
import { Page } from '@/components/Page';
import { DragHandle, SortableList } from '@/components/SortableList';
import { useRepos, useTemplates } from '@/db/hooks';
import { moveItem } from '@/lib/groups';
import { useStartSession } from '../session/useStartSession';

export function WorkoutsPage() {
  const repos = useRepos();
  const navigate = useNavigate();
  const [showArchived, setShowArchived] = useState(false);
  const templates = useTemplates(showArchived);
  const programs = useLiveQuery(() => repos.programs.list({ includeArchived: showArchived }), [repos, showArchived]);
  const allTemplates = useTemplates(true);
  const start = useStartSession();
  const exerciseCount = useLiveQuery(async () => (await repos.exercises.list()).length, [repos]);
  const nameOf = (id: string) => allTemplates?.find((t) => t.id === id)?.name ?? '—';

  const newTemplate = async () => {
    const t = await repos.templates.create({ name: `Scheda ${(allTemplates?.length ?? 0) + 1}` });
    navigate(`/allenamenti/scheda/${t.id}`);
  };
  const newProgram = async () => {
    const p = await repos.programs.create({ name: 'Nuovo programma', slots: [] });
    navigate(`/allenamenti/programma/${p.id}`);
  };

  return (
    <Page title="Allenamenti">
      <Link to="/esercizi" className="flex min-h-16 items-center gap-3 rounded-3xl bg-surface p-4 active:bg-surface-2">
        <BookOpen className="text-accent" />
        <div className="flex-1">
          <p className="font-semibold">Libreria esercizi</p>
          <p className="text-sm text-muted">{exerciseCount ?? '…'} esercizi</p>
        </div>
        <ChevronRight className="text-muted" />
      </Link>

      <SectionTitle action={<AddButton label="Nuova scheda" onClick={() => void newTemplate()} />}>Schede</SectionTitle>
      {templates?.length ? (
        <SortableList
          items={templates}
          onMove={(from, to) => void repos.templates.reorder(moveItem(templates, from, to).map((t) => t.id))}
          render={(t, _i, handle) => (
            <Card className="flex items-center gap-1 py-2 pl-1">
              <DragHandle {...handle} label={`Sposta ${t.name}`} />
              <button className="min-w-0 flex-1 py-2 text-left" onClick={() => navigate(`/allenamenti/scheda/${t.id}`)}>
                <p className={`truncate text-lg font-semibold ${t.archived ? 'text-muted line-through' : ''}`}>
                  {t.name}
                </p>
                <p className="text-sm text-muted">
                  {t.exercises.length} esercizi · {t.exercises.reduce((s, e) => s + e.targetSets, 0)} serie
                </p>
              </button>
              {!t.archived && t.exercises.length > 0 && (
                <button
                  aria-label={`Inizia ${t.name}`}
                  onClick={() => void start({ templateId: t.id })}
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent text-accent-fg active:brightness-90"
                >
                  <Play size={24} />
                </button>
              )}
            </Card>
          )}
        />
      ) : (
        <EmptyState title="Nessuna scheda">Crea la tua prima scheda con il pulsante +.</EmptyState>
      )}

      <SectionTitle action={<AddButton label="Nuovo programma" onClick={() => void newProgram()} />}>
        Programmi
      </SectionTitle>
      {programs?.length ? (
        <div className="space-y-2">
          {programs.map((p) => (
            <button
              key={p.id}
              className="block w-full text-left"
              onClick={() => navigate(`/allenamenti/programma/${p.id}`)}
            >
              <Card className="active:bg-surface-2">
                <div className="flex items-center justify-between gap-2">
                  <p className={`truncate text-lg font-semibold ${p.archived ? 'text-muted line-through' : ''}`}>
                    {p.name}
                  </p>
                  {p.isActive && (
                    <span className="shrink-0 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                      Attivo
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.slots.map((s, i) => (
                    <span
                      key={i}
                      className={`rounded-full px-3 py-1 text-sm ${i === p.nextSlotIndex && p.isActive ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted'}`}
                    >
                      {s.kind === 'rest' ? 'Riposo' : nameOf(s.templateId)}
                    </span>
                  ))}
                  {p.slots.length === 0 && <span className="text-sm text-muted">Nessuna scheda</span>}
                </div>
              </Card>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState title="Nessun programma">
          Un programma è una sequenza di schede che ruotano, per esempio Push / Pull / Legs.
        </EmptyState>
      )}

      <div className="mt-6">
        <Toggle label="Mostra archiviati" checked={showArchived} onChange={setShowArchived} />
      </div>
    </Page>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-11 items-center gap-1 rounded-xl px-3 font-semibold text-accent active:bg-surface"
    >
      <Plus size={20} /> {label}
    </button>
  );
}
