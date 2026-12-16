import { Link } from 'react-router-dom';
import { Timer } from 'lucide-react';
import { useActiveSession } from '@/db/hooks';
import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/format';

/** Pillola fissa sopra la barra: riporta alla sessione in corso. */
export function ActiveSessionPill() {
  const session = useActiveSession();
  const now = useNow(1000, !!session);
  if (!session) return null;
  return (
    <Link
      to="/sessione"
      className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl items-center justify-between rounded-2xl bg-accent px-4 py-3 font-semibold text-accent-fg shadow-lg shadow-black/40"
    >
      <span className="flex items-center gap-2 truncate">
        <Timer size={20} aria-hidden />
        <span className="truncate">{session.name}</span>
      </span>
      <span className="tabular">{formatDuration((now - session.startedAt) / 1000)}</span>
    </Link>
  );
}
