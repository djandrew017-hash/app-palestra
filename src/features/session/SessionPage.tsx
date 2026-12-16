import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Square, X } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { useActiveSession, useRepos, useSettings } from '@/db/hooks';
import { useNow } from '@/hooks/useNow';
import { useWakeLock } from '@/hooks/useWakeLock';
import { formatDuration } from '@/lib/format';

/**
 * Schermata sessione: versione base della fase 1 (cronometro, esercizi, termina/annulla).
 * La modalità live completa (serie, timer di recupero, ultimi valori) arriva nella fase 3.
 */
export function SessionPage() {
  const repos = useRepos();
  const settings = useSettings();
  const navigate = useNavigate();
  const session = useActiveSession();
  const data = useLiveQuery(async () => {
    if (!session) return undefined;
    const [full, exercises] = await Promise.all([
      repos.sessions.get(session.id),
      repos.exercises.getMany(session.exercises.map((e) => e.exerciseId)),
    ]);
    return { sets: full?.sets ?? [], exercises };
  }, [repos, session]);
  const now = useNow(1000, !!session);
  // conferma in due tocchi (confirm() nativo è bloccato in alcune viste)
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useWakeLock(!!session && settings.keepScreenOn);

  if (session === null) {
    return (
      <div className="mx-auto max-w-xl p-4 pt-safe">
        <EmptyState title="Nessuna sessione in corso">
          <Button className="mt-2" onClick={() => navigate('/')}>
            Torna alla Home
          </Button>
        </EmptyState>
      </div>
    );
  }
  if (!session) return null;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl px-4 pb-32">
      <header className="pt-safe sticky top-0 z-10 -mx-4 flex items-center justify-between bg-bg/95 px-4 py-3 backdrop-blur">
        <button
          aria-label="Riduci"
          onClick={() => navigate('/')}
          className="grid h-12 w-12 place-items-center rounded-xl active:bg-surface"
        >
          <ChevronDown size={28} />
        </button>
        <div className="text-center">
          <p className="text-sm text-muted">{session.name}</p>
          <p className="tabular text-2xl font-bold">{formatDuration((now - session.startedAt) / 1000)}</p>
        </div>
        <div className="w-12" />
      </header>

      <div className="mt-2 space-y-2">
        {session.exercises.length === 0 && (
          <EmptyState title="Sessione vuota">L'aggiunta di esercizi arriva nella fase 3.</EmptyState>
        )}
        {session.exercises.map((se) => {
          const ex = data?.exercises.get(se.exerciseId);
          const sets = data?.sets.filter((s) => s.sessionExerciseId === se.id) ?? [];
          return (
            <Card key={se.id}>
              <p className="text-lg font-semibold">{ex?.name ?? '…'}</p>
              <p className="text-sm text-muted">
                {sets.filter((s) => s.type !== 'warmup').length} serie
                {se.targets?.repMin !== undefined && ` · ${se.targets.repMin}–${se.targets.repMax} rip.`} · recupero{' '}
                {formatDuration(se.restSec)}
              </p>
            </Card>
          );
        })}
        <Card className="text-sm text-muted">
          Fase 1: la registrazione delle serie, il timer di recupero e gli ultimi valori arrivano nella fase 3.
        </Card>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 border-t border-line/60 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-2 p-4">
          <Button
            variant="danger"
            size="lg"
            icon={<X size={22} />}
            onBlur={() => setConfirmDiscard(false)}
            onClick={async () => {
              if (!confirmDiscard) return setConfirmDiscard(true);
              await repos.sessions.discard(session.id);
              navigate('/');
            }}
          >
            {confirmDiscard ? 'Conferma' : 'Annulla'}
          </Button>
          <Button
            size="lg"
            block
            icon={<Square size={20} />}
            onClick={async () => {
              await repos.sessions.finish(session.id);
              navigate('/storico');
            }}
          >
            Termina
          </Button>
        </div>
      </div>
    </div>
  );
}
