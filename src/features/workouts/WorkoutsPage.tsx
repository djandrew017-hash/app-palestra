import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Play } from 'lucide-react';
import { Card, SectionTitle } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Page } from '@/components/Page';
import { usePrograms, useRepos, useTemplates } from '@/db/hooks';
import { useStartSession } from '../session/useStartSession';

export function WorkoutsPage() {
  const repos = useRepos();
  const templates = useTemplates();
  const programs = usePrograms();
  const start = useStartSession();
  const exerciseCount = useLiveQuery(async () => (await repos.exercises.list()).length, [repos]);
  const nameOf = (id: string) => templates?.find((t) => t.id === id)?.name ?? '—';

  return (
    <Page title="Allenamenti">
      <SectionTitle>Programmi</SectionTitle>
      {programs?.length ? (
        <div className="space-y-2">
          {programs.map((p) => (
            <Card key={p.id}>
              <div className="flex items-center justify-between">
                <p className="text-lg font-semibold">{p.name}</p>
                {p.isActive && (
                  <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">Attivo</span>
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
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="Nessun programma">
          Crea una sequenza di schede a rotazione (in arrivo nella fase 2).
        </EmptyState>
      )}

      <SectionTitle>Schede</SectionTitle>
      {templates?.length ? (
        <div className="space-y-2">
          {templates.map((t) => (
            <Card key={t.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{t.name}</p>
                <p className="text-sm text-muted">
                  {t.exercises.length} esercizi · {t.exercises.reduce((s, e) => s + e.targetSets, 0)} serie
                </p>
              </div>
              <button
                aria-label={`Inizia ${t.name}`}
                onClick={() => void start({ templateId: t.id })}
                className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent text-accent-fg active:brightness-90"
              >
                <Play size={24} />
              </button>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="Nessuna scheda">La creazione delle schede arriva nella fase 2.</EmptyState>
      )}

      <SectionTitle>Libreria</SectionTitle>
      <Card className="flex items-center gap-3">
        <BookOpen className="text-accent" />
        <div>
          <p className="font-semibold">Esercizi</p>
          <p className="text-sm text-muted">{exerciseCount ?? '…'} disponibili</p>
        </div>
      </Card>
    </Page>
  );
}
