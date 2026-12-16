import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { Check, Trophy } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card, SectionTitle } from '@/components/Card';
import { Stat } from '@/components/Stat';
import { useRepos, useSettings } from '@/db/hooks';
import { best1RM } from '@/lib/calc/oneRepMax';
import { formatDurationLong } from '@/lib/format';
import { formatVolume, formatWeight } from '@/lib/units';
import { recordText } from './recordText';

export function SessionSummaryPage() {
  const { id = '' } = useParams();
  const repos = useRepos();
  const settings = useSettings();
  const data = useLiveQuery(async () => {
    const full = await repos.sessions.get(id);
    if (!full) return null;
    const exercises = await repos.exercises.getMany(full.session.exercises.map((e) => e.exerciseId));
    const prs = new Set(full.session.summary?.prIds ?? []);
    const records = (await repos.records.forSession(id)).filter((r) => prs.has(r.id));
    return { ...full, exercises, records };
  }, [repos, id]);

  if (data === undefined) return null;
  if (data === null) return <p className="p-6 text-center text-muted">Sessione non trovata.</p>;
  const { session, sets, exercises, records } = data;
  const s = session.summary;

  return (
    <div className="pt-safe mx-auto max-w-xl px-4 pb-10">
      <div className="py-8 text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-accent text-accent-fg" aria-hidden>
          <Check size={44} strokeWidth={3} />
        </span>
        <h1 className="mt-3 text-3xl font-bold">Allenamento completato</h1>
        <p className="mt-1 text-muted">{session.name}</p>
      </div>
      {s && (
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Durata" value={formatDurationLong(s.durationSec)} />
          <Stat label="Volume" value={formatVolume(s.totalVolumeKg, settings.unit, true)} />
          <Stat label="Serie" value={s.completedSets} />
          <Stat label="Record" value={records.length} />
        </div>
      )}

      {records.length > 0 && (
        <>
          <SectionTitle>Record personali</SectionTitle>
          <Card className="space-y-3">
            {records.map((r) => {
              const t = recordText(r, settings.unit);
              return (
                <div key={r.id} className="flex items-center gap-3">
                  <Trophy className="shrink-0 text-warn" size={22} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{exercises.get(r.exerciseId)?.name}</p>
                    <p className="text-sm text-muted">{t.label}</p>
                  </div>
                  <p className="tabular font-bold">{t.value}</p>
                </div>
              );
            })}
          </Card>
        </>
      )}

      <SectionTitle>Esercizi</SectionTitle>
      <Card className="divide-y divide-line/60">
        {session.exercises.map((se) => {
          const own = sets.filter((x) => x.sessionExerciseId === se.id && x.type !== 'warmup');
          if (own.length === 0) return null;
          const best = own.reduce((b, x) => ((x.weightKg ?? 0) > (b.weightKg ?? 0) ? x : b), own[0]!);
          return (
            <div key={se.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{exercises.get(se.exerciseId)?.name}</p>
                <p className="text-sm text-muted">{own.length} serie</p>
              </div>
              <p className="tabular text-right text-sm">
                {best.weightKg
                  ? `${formatWeight(best.weightKg, settings.unit)} × ${best.reps ?? 0}`
                  : `${best.reps ?? ''}`}
                {best1RM(own) > 0 && (
                  <span className="block text-muted">1RM ~{formatWeight(Math.round(best1RM(own)), settings.unit)}</span>
                )}
              </p>
            </div>
          );
        })}
      </Card>

      <div className="mt-8 space-y-2">
        <Link to="/" className="block">
          <Button size="lg" block>
            Chiudi
          </Button>
        </Link>
        <Link to={`/storico/${session.id}`} className="block">
          <Button variant="secondary" block>
            Modifica sessione
          </Button>
        </Link>
      </div>
    </div>
  );
}
