import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

/** Intestazione delle pagine di dettaglio con pulsante indietro. */
export function BackHeader({
  title,
  action,
  fallback = '/',
}: {
  title: string;
  action?: ReactNode;
  fallback?: string;
}) {
  const navigate = useNavigate();
  return (
    <header className="pt-safe sticky top-0 z-10 -mx-4 bg-bg/90 px-2 backdrop-blur">
      <div className="flex min-h-16 items-center gap-1">
        <button
          aria-label="Indietro"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(fallback))}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-xl active:bg-surface"
        >
          <ChevronLeft size={28} />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{title}</h1>
        {action}
      </div>
    </header>
  );
}

export function DetailPage({
  title,
  action,
  fallback,
  children,
}: {
  title: string;
  action?: ReactNode;
  fallback?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-6">
      <BackHeader title={title} action={action} fallback={fallback} />
      {children}
    </div>
  );
}
