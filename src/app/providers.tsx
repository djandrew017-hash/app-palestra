import { useEffect, useState, type ReactNode } from 'react';
import { createDb, createRepositories, initData } from '@/db';
import { RepositoryProvider } from '@/db/hooks';

const db = createDb();
const repositories = createRepositories(db);

export function AppProviders({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'ready' | Error>('loading');

  useEffect(() => {
    initData(db).then(
      () => setState('ready'),
      (e: unknown) => setState(e instanceof Error ? e : new Error(String(e))),
    );
  }, []);

  if (state === 'loading') {
    return <div className="grid min-h-dvh place-items-center text-muted">Caricamento…</div>;
  }
  if (state instanceof Error) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-xl font-semibold">Impossibile aprire il database</p>
          <p className="mt-2 text-muted">{state.message}</p>
          <p className="mt-2 text-sm text-muted">Se usi la navigazione privata, prova in una finestra normale.</p>
        </div>
      </div>
    );
  }
  return <RepositoryProvider value={repositories}>{children}</RepositoryProvider>;
}
