import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format, isSameDay, startOfWeek } from 'date-fns';
import { it } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { Play, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card, SectionTitle } from '@/components/Card';
import { Page } from '@/components/Page';
import { Stat } from '@/components/Stat';
import {
  useActiveProgram,
  useActiveSession,
  useCompletedSessions,
  useRepos,
  useSettings,
  useTemplates,
} from '@/db/hooks';
import { currentWeekStreak } from '@/lib/calc/streaks';
import { formatVolume } from '@/lib/units';
import { useStartSession } from '../session/useStartSession';

export function HomePage() {
  const repos = useRepos();
  const settings = useSettings();
  const active = useActiveSession();
  const program = useActiveProgram();
  const templates = useTemplates();
  const start = useStartSession();

  const now = Date.now();
  const weekStart = startOfWeek(now, { weekStartsOn: settings.weekStartsOn });
  const thisWeek = useCompletedSessions({ from: weekStart.getTime() });
  const allStarts = useLiveQuery(async () => (await repos.sessions.listCompleted()).map((s) => s.startedAt), [repos]);

  const nextSlot =
    program && program.slots.length > 0 ? findNextWorkout(program.slots, program.nextSlotIndex) : undefined;
  const nextTemplate = nextSlot ? templates?.find((t) => t.id === nextSlot.templateId) : undefined;

  const weekVolume = (thisWeek ?? []).reduce((s, x) => s + (x.summary?.totalVolumeKg ?? 0), 0);
  const weekSets = (thisWeek ?? []).reduce((s, x) => s + (x.summary?.completedSets ?? 0), 0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <Page title="Palestra">
      <p className="mb-4 text-muted first-letter:uppercase">{format(now, 'EEEE d MMMM', { locale: it })}</p>

      {active ? (
        <Card className="border border-accent/40">
          <p className="text-sm text-muted">Sessione in corso</p>
          <p className="mt-1 text-2xl font-bold">{active.name}</p>
          <Link to="/sessione" className="mt-4 block">
            <Button size="lg" block icon={<Play size={22} />}>
              Riprendi
            </Button>
          </Link>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-muted">
            {program ? `Prossimo allenamento · ${program.name}` : 'Prossimo allenamento'}
          </p>
          {nextTemplate ? (
            <>
              <p className="mt-1 text-2xl font-bold">{nextTemplate.name}</p>
              <p className="text-muted">{nextTemplate.exercises.length} esercizi</p>
              <Button
                size="lg"
                block
                className="mt-4"
                icon={<Play size={22} />}
                onClick={() => void start({ templateId: nextTemplate.id, programId: program!.id })}
              >
                Inizia
              </Button>
            </>
          ) : (
            <>
              <p className="mt-1 text-lg">Nessun programma attivo</p>
              <Button size="lg" block className="mt-4" icon={<Play size={22} />} onClick={() => void start()}>
                Allenamento libero
              </Button>
            </>
          )}
        </Card>
      )}

      {!active && templates && templates.length > 0 && (
        <>
          <SectionTitle>Avvio rapido</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            {templates.slice(0, 5).map((t) => (
              <button
                key={t.id}
                onClick={() => void start({ templateId: t.id })}
                className="min-h-16 rounded-2xl bg-surface px-4 py-3 text-left font-semibold active:bg-surface-2"
              >
                {t.name}
                <span className="block text-sm font-normal text-muted">{t.exercises.length} esercizi</span>
              </button>
            ))}
            <button
              onClick={() => void start()}
              className="flex min-h-16 items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-3 font-semibold text-muted active:bg-surface"
            >
              <Plus size={20} /> Vuoto
            </button>
          </div>
        </>
      )}

      <SectionTitle>Questa settimana</SectionTitle>
      <Card>
        <div className="mb-4 grid grid-cols-7 gap-1">
          {days.map((d) => {
            const done = (thisWeek ?? []).some((s) => isSameDay(s.startedAt, d));
            const today = isSameDay(d, now);
            return (
              <div key={d.getTime()} className="flex flex-col items-center gap-1">
                <span className={`text-xs uppercase ${today ? 'text-fg' : 'text-muted'}`}>
                  {format(d, 'EEEEE', { locale: it })}
                </span>
                <span
                  className={`h-9 w-9 rounded-full ${done ? 'bg-accent' : today ? 'border-2 border-line' : 'bg-surface-2'}`}
                  aria-label={done ? 'Allenamento fatto' : undefined}
                />
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Sessioni" value={thisWeek?.length ?? 0} />
          <Stat label="Serie" value={weekSets} />
          <Stat label="Volume" value={formatVolume(weekVolume, settings.unit, true)} />
        </div>
        <p className="mt-3 text-sm text-muted">
          Settimane consecutive:{' '}
          <span className="font-semibold text-fg">
            {allStarts ? currentWeekStreak(allStarts, now, settings.weekStartsOn) : 0}
          </span>
        </p>
      </Card>

      {allStarts && allStarts.length === 0 && (
        <Link
          to="/profilo"
          className="mt-4 flex items-center gap-3 rounded-2xl bg-surface p-4 text-muted active:bg-surface-2"
        >
          <Sparkles size={20} className="text-accent" />
          Vuoi provare l'app con dati di esempio? Caricali dal Profilo.
        </Link>
      )}
    </Page>
  );
}

function findNextWorkout(slots: import('@/domain/types').ProgramSlot[], from: number) {
  for (let i = 0; i < slots.length; i++) {
    const s = slots[(from + i) % slots.length]!;
    if (s.kind === 'workout') return s;
  }
  return undefined;
}
