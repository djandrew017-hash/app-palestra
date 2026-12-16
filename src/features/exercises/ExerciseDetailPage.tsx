import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { subMonths } from 'date-fns';
import { useNavigate, useParams } from 'react-router-dom';
import { Pencil, Trophy } from 'lucide-react';
import { DetailPage } from '@/components/BackHeader';
import { Card, SectionTitle } from '@/components/Card';
import { LineTrend } from '@/components/charts/LineTrend';
import { EmptyState } from '@/components/EmptyState';
import { Chip, ChipRow } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { Stat } from '@/components/Stat';
import { Tabs } from '@/components/Tabs';
import { useRepos, useSettings } from '@/db/hooks';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/domain/constants';
import type { PersonalRecord, SetEntry } from '@/domain/types';
import { exerciseSeries, groupSetsBySession } from '@/lib/calc/series';
import { formatDate, formatDuration } from '@/lib/format';
import { formatDecimal } from '@/lib/parse';
import { formatVolume, formatWeight, fromKg } from '@/lib/units';
import { recordText } from '../session/recordText';
import { ExerciseEditor } from './ExerciseEditor';

type Tab = 'charts' | 'history' | 'records';
const RANGES = [
  { label: '3 mesi', months: 3 },
  { label: '6 mesi', months: 6 },
  { label: '1 anno', months: 12 },
  { label: 'Tutto', months: 0 },
];

export function ExerciseDetailPage() {
  const { id = '' } = useParams();
  const repos = useRepos();
  const settings = useSettings();
  const [tab, setTab] = useState<Tab>('charts');
  const [editing, setEditing] = useState(false);
  const exercise = useLiveQuery(() => repos.exercises.get(id), [repos, id]);
  // per i grafici servono tutte le serie dell'esercizio (poche centinaia anche dopo anni)
  const sets = useLiveQuery(() => repos.sessions.setsForExercise(id, { limit: 100000 }), [repos, id]);
  const records = useLiveQuery(() => repos.records.forExercise(id), [repos, id]);

  if (exercise === undefined && sets === undefined) return null;
  return (
    <DetailPage
      title={exercise?.name ?? 'Esercizio'}
      fallback="/esercizi"
      action={
        exercise && (
          <IconButton label="Modifica esercizio" onClick={() => setEditing(true)}>
            <Pencil size={22} />
          </IconButton>
        )
      }
    >
      {exercise && (
        <p className="-mt-1 mb-3 px-1 text-muted">
          {MUSCLE_LABELS[exercise.primaryMuscle]}
          {exercise.secondaryMuscles.length > 0 &&
            ` (+ ${exercise.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')})`}{' '}
          · {EQUIPMENT_LABELS[exercise.equipment]}
        </p>
      )}
      <Tabs
        label="Sezioni"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'charts', label: 'Progressi' },
          { value: 'history', label: 'Storico' },
          { value: 'records', label: 'Record' },
        ]}
      />
      <div className="mt-4">
        {tab === 'charts' && <Charts sets={sets ?? []} unit={settings.unit} />}
        {tab === 'history' && <HistoryList sets={sets ?? []} tracking={exercise?.trackingType ?? 'weight_reps'} />}
        {tab === 'records' && <Records records={records ?? []} />}
      </div>
      {exercise && <ExerciseEditor open={editing} exercise={exercise} onClose={() => setEditing(false)} />}
    </DetailPage>
  );
}

function Charts({ sets, unit }: { sets: SetEntry[]; unit: 'kg' | 'lb' }) {
  const [months, setMonths] = useState(6);
  const series = useMemo(() => exerciseSeries(sets), [sets]);
  const from = months ? subMonths(Date.now(), months).getTime() : 0;
  const data = series.filter((p) => p.date >= from);
  if (series.length === 0)
    return (
      <EmptyState title="Ancora nessun dato">
        I grafici compaiono dopo la prima sessione con questo esercizio.
      </EmptyState>
    );
  const w = (v: number) => formatDecimal(fromKg(v, unit), 0);
  const last = series[series.length - 1]!;
  const best = Math.max(...series.map((p) => p.e1rm));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Stat
          label="1RM stimato"
          value={formatWeight(Math.round(last.e1rm), unit)}
          hint={`Migliore: ${formatWeight(Math.round(best), unit)}`}
        />
        <Stat label="Sessioni" value={series.length} hint={`Ultima: ${formatDate(last.date)}`} />
      </div>
      <ChipRow>
        {RANGES.map((r) => (
          <Chip key={r.label} active={months === r.months} onClick={() => setMonths(r.months)}>
            {r.label}
          </Chip>
        ))}
      </ChipRow>
      <Card>
        <p className="mb-2 font-semibold">Massimale stimato (Epley)</p>
        <LineTrend label="1RM stimato" data={data.map((p) => ({ date: p.date, value: p.e1rm }))} valueFormat={w} />
      </Card>
      <Card>
        <p className="mb-2 font-semibold">Peso massimo</p>
        <LineTrend
          label="Peso massimo"
          color="#38bdf8"
          data={data.map((p) => ({ date: p.date, value: p.maxWeight }))}
          valueFormat={w}
        />
      </Card>
      <Card>
        <p className="mb-2 font-semibold">Volume per sessione</p>
        <LineTrend
          label="Volume"
          color="#fbbf24"
          data={data.map((p) => ({ date: p.date, value: p.volume }))}
          valueFormat={(v) => formatVolume(v, unit, true).replace(` ${unit}`, '')}
        />
      </Card>
    </div>
  );
}

function HistoryList({ sets, tracking }: { sets: SetEntry[]; tracking: string }) {
  const settings = useSettings();
  const navigate = useNavigate();
  const [limit, setLimit] = useState(20);
  const groups = useMemo(() => groupSetsBySession(sets), [sets]);
  if (groups.length === 0) return <EmptyState title="Nessuna serie registrata" />;
  const line = (s: SetEntry) => {
    if (tracking === 'time') return formatDuration(s.durationSec ?? 0);
    if (tracking === 'distance_time')
      return `${formatDecimal((s.distanceM ?? 0) / 1000, 2)} km in ${formatDuration(s.durationSec ?? 0)}`;
    const w = s.weightKg ? formatWeight(s.weightKg, settings.unit) : '';
    return `${w ? `${w} × ` : ''}${s.reps ?? 0}${w ? '' : ' rip.'}`;
  };
  return (
    <div className="space-y-2">
      {groups.slice(0, limit).map((g) => (
        <button
          key={g.sessionId}
          className="block w-full text-left"
          onClick={() => navigate(`/storico/${g.sessionId}`)}
        >
          <Card className="active:bg-surface-2">
            <p className="mb-1 text-sm font-semibold text-muted first-letter:uppercase">
              {formatDate(g.date, 'EEEE d MMMM yyyy')}
            </p>
            <ul className="tabular space-y-0.5">
              {g.sets.map((s, i) => (
                <li key={s.id} className={s.type === 'warmup' ? 'text-muted' : ''}>
                  <span className="inline-block w-6 text-muted">
                    {s.type === 'warmup' ? 'R' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'C' : i + 1}
                  </span>
                  {line(s)}
                  {s.rpe !== undefined && <span className="text-muted"> @{formatDecimal(s.rpe, 1)}</span>}
                </li>
              ))}
            </ul>
          </Card>
        </button>
      ))}
      {groups.length > limit && (
        <button
          onClick={() => setLimit((l) => l + 20)}
          className="min-h-12 w-full rounded-2xl bg-surface font-semibold active:bg-surface-2"
        >
          Mostra altre sessioni
        </button>
      )}
    </div>
  );
}

function Records({ records }: { records: PersonalRecord[] }) {
  const settings = useSettings();
  if (records.length === 0) return <EmptyState title="Ancora nessun record" />;
  const main = records.filter((r) => r.type !== 'max_reps_at_weight');
  const reps = records
    .filter((r) => r.type === 'max_reps_at_weight')
    .sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0));
  const Row = ({ r }: { r: PersonalRecord }) => {
    const t = recordText(r, settings.unit);
    return (
      <div className="flex items-center gap-3 py-2">
        <Trophy size={20} className="shrink-0 text-warn" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t.label}</p>
          <p className="text-sm text-muted">{formatDate(r.achievedAt)}</p>
        </div>
        <p className="tabular font-bold">{t.value}</p>
      </div>
    );
  };
  return (
    <>
      <Card className="divide-y divide-line/60">
        {main.map((r) => (
          <Row key={r.id} r={r} />
        ))}
      </Card>
      {reps.length > 0 && (
        <>
          <SectionTitle>Più ripetizioni per peso</SectionTitle>
          <Card className="divide-y divide-line/60">
            {reps.slice(0, 15).map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </Card>
        </>
      )}
    </>
  );
}
