import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { addWeeks, endOfWeek, format, startOfWeek, subDays, subWeeks } from 'date-fns';
import { it } from 'date-fns/locale';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Ruler, Trophy } from 'lucide-react';
import { Card, SectionTitle } from '@/components/Card';
import { Bars } from '@/components/charts/Bars';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { Page } from '@/components/Page';
import { Stat } from '@/components/Stat';
import { useCompletedSessions, useRepos, useSettings } from '@/db/hooks';
import { MUSCLE_LABELS } from '@/domain/constants';
import type { MuscleGroup, Session } from '@/domain/types';
import { buildHeatmap, sumByDay } from '@/lib/calc/heatmap';
import { currentDayStreak, currentWeekStreak, longestDayStreak, sessionsPerWeek } from '@/lib/calc/streaks';
import { mergeMuscleCounts } from '@/lib/calc/volume';
import { formatDecimal } from '@/lib/parse';
import { formatVolume, formatWeight } from '@/lib/units';

export function StatsPage() {
  const sessions = useCompletedSessions();
  const settings = useSettings();
  if (sessions === undefined) return null;
  return (
    <Page title="Statistiche">
      {sessions.length === 0 ? (
        <EmptyState title="Ancora nessun dato">
          Completa un allenamento (o carica i dati di esempio dal Profilo) per vedere le statistiche.
        </EmptyState>
      ) : (
        <>
          <Frequency sessions={sessions} weekStartsOn={settings.weekStartsOn} unit={settings.unit} />
          <MuscleVolume sessions={sessions} weekStartsOn={settings.weekStartsOn} />
          <TopRecords />
        </>
      )}
      <Link
        to="/misure"
        className="mt-6 flex min-h-16 items-center gap-3 rounded-3xl bg-surface p-4 active:bg-surface-2"
      >
        <Ruler className="text-accent" />
        <div className="flex-1">
          <p className="font-semibold">Misure corporee</p>
          <p className="text-sm text-muted">Peso corporeo e circonferenze</p>
        </div>
        <ChevronRight className="text-muted" />
      </Link>
    </Page>
  );
}

function Frequency({ sessions, weekStartsOn, unit }: { sessions: Session[]; weekStartsOn: 0 | 1; unit: 'kg' | 'lb' }) {
  const now = Date.now();
  const starts = sessions.map((s) => s.startedAt);
  const last30 = sessions.filter((s) => s.startedAt >= subDays(now, 30).getTime());
  const volume30 = last30.reduce((sum, s) => sum + (s.summary?.totalVolumeKg ?? 0), 0);

  const weekly = useMemo(() => {
    const per = sessionsPerWeek(starts, weekStartsOn);
    const cur = startOfWeek(now, { weekStartsOn });
    return Array.from({ length: 12 }, (_, i) => {
      const w = subWeeks(cur, 11 - i);
      return { name: format(w, 'd/M'), value: per.get(w.getTime()) ?? 0 };
    });
  }, [sessions, weekStartsOn]);

  const heat = useMemo(
    () =>
      buildHeatmap(
        sumByDay(sessions.map((s) => ({ at: s.startedAt, value: s.summary?.totalVolumeKg || 1 }))),
        26,
        now,
        weekStartsOn,
      ),
    [sessions, weekStartsOn],
  );
  const LEVEL = ['bg-surface-2', 'bg-accent/30', 'bg-accent/55', 'bg-accent/80', 'bg-accent'];

  return (
    <>
      <SectionTitle>Frequenza</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Settimane di fila" value={currentWeekStreak(starts, now, weekStartsOn)} />
        <Stat
          label="Giorni di fila"
          value={currentDayStreak(starts, now)}
          hint={`Record: ${longestDayStreak(starts)}`}
        />
        <Stat label="Ultimi 30 giorni" value={`${last30.length} sessioni`} />
        <Stat label="Volume 30 giorni" value={formatVolume(volume30, unit, true)} />
      </div>
      <Card className="mt-2">
        <p className="mb-2 font-semibold">Sessioni a settimana</p>
        <Bars label="Sessioni" data={weekly} height={180} />
      </Card>
      <Card className="mt-2">
        <p className="mb-3 font-semibold">Ultimi 6 mesi</p>
        <div
          className="flex gap-[3px] overflow-x-auto"
          role="img"
          aria-label={`${sessions.length} allenamenti negli ultimi mesi`}
        >
          {heat.map((col, i) => (
            <div key={i} className="flex flex-1 flex-col gap-[3px]">
              {col.map((c) => (
                <div
                  key={c.date}
                  title={`${format(c.date, 'd MMM', { locale: it })}${c.value ? ' · allenamento' : ''}`}
                  className={`aspect-square min-w-2 rounded-[3px] ${c.future ? 'opacity-0' : LEVEL[c.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-end gap-1 text-xs text-muted">
          meno{' '}
          {LEVEL.map((l) => (
            <span key={l} className={`h-3 w-3 rounded-[3px] ${l}`} />
          ))}{' '}
          più
        </div>
      </Card>
    </>
  );
}

function MuscleVolume({ sessions, weekStartsOn }: { sessions: Session[]; weekStartsOn: 0 | 1 }) {
  const [offset, setOffset] = useState(0);
  const from = addWeeks(startOfWeek(Date.now(), { weekStartsOn }), -offset);
  const to = endOfWeek(from, { weekStartsOn });
  const counts = sessions
    .filter((s) => s.startedAt >= from.getTime() && s.startedAt <= to.getTime())
    .reduce<Partial<Record<MuscleGroup, number>>>(
      (acc, s) => mergeMuscleCounts(acc, s.summary?.setsByMuscle ?? {}),
      {},
    );
  const rows = (Object.entries(counts) as [MuscleGroup, number][]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(20, ...rows.map((r) => r[1]));

  return (
    <>
      <SectionTitle>Serie per muscolo</SectionTitle>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <IconButton label="Settimana precedente" onClick={() => setOffset((o) => o + 1)}>
            <ChevronLeft />
          </IconButton>
          <p className="font-semibold">
            {offset === 0
              ? 'Questa settimana'
              : `${format(from, 'd MMM', { locale: it })} – ${format(to, 'd MMM', { locale: it })}`}
          </p>
          <IconButton
            label="Settimana successiva"
            disabled={offset === 0}
            onClick={() => setOffset((o) => Math.max(0, o - 1))}
          >
            <ChevronRight />
          </IconButton>
        </div>
        {rows.length === 0 ? (
          <p className="py-4 text-center text-muted">Nessun allenamento in questa settimana.</p>
        ) : (
          <ul className="space-y-2">
            {rows.map(([m, v]) => (
              <li key={m} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-sm">
                <span className="truncate">{MUSCLE_LABELS[m]}</span>
                <span className="relative h-5 overflow-hidden rounded-md bg-surface-2">
                  {/* fascia 10–20 serie: indicazione comune per l'ipertrofia */}
                  <span
                    className="absolute inset-y-0 bg-fg/5"
                    style={{ left: `${(10 / max) * 100}%`, width: `${(10 / max) * 100}%` }}
                  />
                  <span
                    className={`absolute inset-y-0 left-0 rounded-md ${v >= 10 ? 'bg-accent' : 'bg-accent/60'}`}
                    style={{ width: `${(v / max) * 100}%` }}
                  />
                </span>
                <span className="tabular text-right font-semibold">{formatDecimal(v, 1)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">
          Muscolo principale 1 serie, secondari 0,5. La fascia chiara indica 10–20 serie a settimana.
        </p>
      </Card>
    </>
  );
}

function TopRecords() {
  const repos = useRepos();
  const settings = useSettings();
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const exercises = await repos.exercises.list({ includeArchived: true });
    const rows: { id: string; name: string; e1rm: number; weight: number; at: number }[] = [];
    for (const e of exercises) {
      const recs = await repos.records.forExercise(e.id);
      const e1 = recs.find((r) => r.type === 'max_e1rm');
      const mw = recs.find((r) => r.type === 'max_weight');
      if (e1) rows.push({ id: e.id, name: e.name, e1rm: e1.value, weight: mw?.value ?? 0, at: e1.achievedAt });
    }
    return rows.sort((a, b) => b.at - a.at);
  }, [repos]);
  if (!data?.length) return null;
  return (
    <>
      <SectionTitle>Record per esercizio</SectionTitle>
      <Card className="divide-y divide-line/60 py-1">
        {data.map((r) => (
          <button
            key={r.id}
            onClick={() => navigate(`/esercizi/${encodeURIComponent(r.id)}`)}
            className="flex min-h-14 w-full items-center gap-3 py-2 text-left"
          >
            <Trophy size={20} className="shrink-0 text-warn" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.name}</p>
              <p className="text-sm text-muted">Peso massimo {formatWeight(r.weight, settings.unit)}</p>
            </div>
            <div className="text-right">
              <p className="tabular font-bold">{formatWeight(Math.round(r.e1rm), settings.unit)}</p>
              <p className="text-xs text-muted">1RM stimato</p>
            </div>
          </button>
        ))}
      </Card>
    </>
  );
}
