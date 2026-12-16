import { subDays } from 'date-fns';
import { Card, SectionTitle } from '@/components/Card';
import { Page } from '@/components/Page';
import { Stat } from '@/components/Stat';
import { useCompletedSessions, useSettings } from '@/db/hooks';
import { currentDayStreak, currentWeekStreak, longestDayStreak } from '@/lib/calc/streaks';
import { formatVolume } from '@/lib/units';

export function StatsPage() {
  const sessions = useCompletedSessions();
  const settings = useSettings();
  const now = Date.now();
  const starts = (sessions ?? []).map((s) => s.startedAt);
  const last30 = (sessions ?? []).filter((s) => s.startedAt >= subDays(now, 30).getTime());
  const volume30 = last30.reduce((sum, s) => sum + (s.summary?.totalVolumeKg ?? 0), 0);

  return (
    <Page title="Statistiche">
      <SectionTitle>Frequenza</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Sessioni totali" value={starts.length} />
        <Stat label="Ultimi 30 giorni" value={last30.length} />
        <Stat label="Settimane di fila" value={currentWeekStreak(starts, now, settings.weekStartsOn)} />
        <Stat
          label="Giorni di fila"
          value={currentDayStreak(starts, now)}
          hint={`Record: ${longestDayStreak(starts)}`}
        />
      </div>
      <SectionTitle>Volume</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Ultimi 30 giorni" value={formatVolume(volume30, settings.unit)} />
        <Stat
          label="Media per sessione"
          value={last30.length ? formatVolume(volume30 / last30.length, settings.unit) : '—'}
        />
      </div>
      <Card className="mt-6 text-muted">
        Grafici per esercizio, record, volume per muscolo e heatmap arrivano nella fase 5.
      </Card>
    </Page>
  );
}
