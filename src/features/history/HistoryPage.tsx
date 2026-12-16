import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { History } from 'lucide-react';
import { Card, SectionTitle } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Page } from '@/components/Page';
import { useCompletedSessions, useSettings } from '@/db/hooks';
import type { Session } from '@/domain/types';
import { formatDay, formatDurationLong } from '@/lib/format';
import { formatVolume } from '@/lib/units';

export function HistoryPage() {
  const sessions = useCompletedSessions();
  const settings = useSettings();

  const byMonth = new Map<string, Session[]>();
  for (const s of sessions ?? []) {
    const k = format(s.startedAt, 'LLLL yyyy', { locale: it });
    byMonth.set(k, [...(byMonth.get(k) ?? []), s]);
  }

  return (
    <Page title="Storico">
      {sessions && sessions.length === 0 && (
        <EmptyState icon={<History size={32} />} title="Ancora nessun allenamento">
          Le sessioni completate compariranno qui.
        </EmptyState>
      )}
      {[...byMonth.entries()].map(([month, list]) => (
        <section key={month}>
          <SectionTitle>
            <span className="capitalize">{month}</span>
          </SectionTitle>
          <div className="space-y-2">
            {list.map((s) => (
              <Card key={s.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-lg font-semibold">{s.name}</p>
                  <p className="shrink-0 text-sm text-muted first-letter:uppercase">{formatDay(s.startedAt)}</p>
                </div>
                {s.summary && (
                  <p className="tabular mt-1 text-sm text-muted">
                    {formatDurationLong(s.summary.durationSec)} · {s.summary.completedSets} serie ·{' '}
                    {formatVolume(s.summary.totalVolumeKg, settings.unit)}
                    {s.summary.prIds.length > 0 && (
                      <span className="ml-2 font-semibold text-warn">🏆 {s.summary.prIds.length}</span>
                    )}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </section>
      ))}
    </Page>
  );
}
