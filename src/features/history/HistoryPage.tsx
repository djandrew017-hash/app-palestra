import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { it } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { Card, SectionTitle } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { Page } from '@/components/Page';
import { useCompletedSessions, useSettings } from '@/db/hooks';
import type { Session, WeightUnit } from '@/domain/types';
import { formatDay, formatDurationLong } from '@/lib/format';
import { formatVolume } from '@/lib/units';

export function HistoryPage() {
  const [view, setView] = useState<'list' | 'calendar'>('list');
  return (
    <Page
      title="Storico"
      action={
        <div role="radiogroup" aria-label="Vista" className="flex rounded-xl bg-surface p-1">
          {(['list', 'calendar'] as const).map((v) => (
            <button
              key={v}
              role="radio"
              aria-checked={view === v}
              onClick={() => setView(v)}
              className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${view === v ? 'bg-surface-2 text-fg' : 'text-muted'}`}
            >
              {v === 'list' ? 'Lista' : 'Calendario'}
            </button>
          ))}
        </div>
      }
    >
      {view === 'list' ? <ListView /> : <CalendarView />}
    </Page>
  );
}

function SessionCard({ s, unit }: { s: Session; unit: WeightUnit }) {
  const navigate = useNavigate();
  return (
    <button className="block w-full text-left" onClick={() => navigate(`/storico/${s.id}`)}>
      <Card className="active:bg-surface-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-lg font-semibold">{s.name}</p>
          <p className="shrink-0 text-sm text-muted first-letter:uppercase">{formatDay(s.startedAt)}</p>
        </div>
        {s.summary && (
          <p className="tabular mt-1 text-sm text-muted">
            {formatDurationLong(s.summary.durationSec)} · {s.summary.completedSets} serie ·{' '}
            {formatVolume(s.summary.totalVolumeKg, unit)}
            {s.summary.prIds.length > 0 && (
              <span className="ml-2 font-semibold text-warn">{s.summary.prIds.length} record</span>
            )}
          </p>
        )}
      </Card>
    </button>
  );
}

// a pagine: con anni di storico la lista non rallenta
const PAGE = 40;

function ListView() {
  const sessions = useCompletedSessions();
  const settings = useSettings();
  const [limit, setLimit] = useState(PAGE);

  const byMonth = useMemo(() => {
    const m = new Map<string, Session[]>();
    for (const s of (sessions ?? []).slice(0, limit)) {
      const k = format(s.startedAt, 'LLLL yyyy', { locale: it });
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [sessions, limit]);

  if (sessions?.length === 0) {
    return (
      <EmptyState icon={<History size={32} />} title="Ancora nessun allenamento">
        Le sessioni completate compariranno qui.
      </EmptyState>
    );
  }
  return (
    <>
      {[...byMonth.entries()].map(([month, list]) => (
        <section key={month}>
          <SectionTitle>
            <span className="capitalize">{month}</span>
          </SectionTitle>
          <div className="space-y-2">
            {list.map((s) => (
              <SessionCard key={s.id} s={s} unit={settings.unit} />
            ))}
          </div>
        </section>
      ))}
      {sessions && sessions.length > limit && (
        <button
          onClick={() => setLimit((l) => l + PAGE)}
          className="mt-4 min-h-12 w-full rounded-2xl bg-surface font-semibold active:bg-surface-2"
        >
          Mostra altri
        </button>
      )}
    </>
  );
}

function CalendarView() {
  const settings = useSettings();
  const [month, setMonth] = useState(() => startOfMonth(Date.now()));
  const [day, setDay] = useState<Date | null>(null);
  const from = startOfWeek(month, { weekStartsOn: settings.weekStartsOn });
  const to = endOfWeek(endOfMonth(month), { weekStartsOn: settings.weekStartsOn });
  const sessions = useCompletedSessions({ from: from.getTime(), to: to.getTime() });
  const days = eachDayOfInterval({ start: from, end: to });
  const selected = day
    ? (sessions ?? []).filter((s) => isSameDay(s.startedAt, day))
    : (sessions ?? []).filter((s) => isSameMonth(s.startedAt, month));

  return (
    <>
      <Card>
        <div className="mb-2 flex items-center justify-between">
          <IconButton label="Mese precedente" onClick={() => (setMonth((m) => addMonths(m, -1)), setDay(null))}>
            <ChevronLeft />
          </IconButton>
          <p className="text-lg font-semibold capitalize">{format(month, 'LLLL yyyy', { locale: it })}</p>
          <IconButton label="Mese successivo" onClick={() => (setMonth((m) => addMonths(m, 1)), setDay(null))}>
            <ChevronRight />
          </IconButton>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {days.slice(0, 7).map((d) => (
            <span key={`h${d.getTime()}`} className="text-xs font-semibold uppercase text-muted">
              {format(d, 'EEEEE', { locale: it })}
            </span>
          ))}
          {days.map((d) => {
            const n = (sessions ?? []).filter((s) => isSameDay(s.startedAt, d)).length;
            const inMonth = isSameMonth(d, month);
            const sel = day && isSameDay(d, day);
            return (
              <button
                key={d.getTime()}
                onClick={() => setDay(sel ? null : d)}
                aria-label={`${format(d, 'd MMMM', { locale: it })}${n ? `, ${n} allenamenti` : ''}`}
                aria-pressed={!!sel}
                className={`tabular relative grid aspect-square place-items-center rounded-xl text-base font-semibold ${
                  n ? 'bg-accent text-accent-fg' : inMonth ? 'bg-surface-2' : 'text-muted/40'
                } ${sel ? 'ring-2 ring-fg' : ''} ${isSameDay(d, Date.now()) && !n ? 'border-2 border-accent' : ''}`}
              >
                {format(d, 'd')}
              </button>
            );
          })}
        </div>
      </Card>
      <SectionTitle>
        {day ? format(day, 'EEEE d MMMM', { locale: it }) : `${selected.length} allenamenti nel mese`}
      </SectionTitle>
      <div className="space-y-2">
        {selected.map((s) => (
          <SessionCard key={s.id} s={s} unit={settings.unit} />
        ))}
        {day && selected.length === 0 && <p className="px-1 text-muted">Giorno di riposo.</p>}
      </div>
    </>
  );
}
