import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { DetailPage } from '@/components/BackHeader';
import { Button } from '@/components/Button';
import { Card, SectionTitle } from '@/components/Card';
import { LineTrend } from '@/components/charts/LineTrend';
import { Chip, ChipRow, TextField } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { Sheet } from '@/components/Sheet';
import { useRepos, useSettings } from '@/db/hooks';
import { MEASUREMENT_LABELS } from '@/domain/constants';
import type { MeasurementMetric } from '@/domain/types';
import { formatDate } from '@/lib/format';
import { formatDecimal, parseDecimal } from '@/lib/parse';
import { fromKg, toKg } from '@/lib/units';

const METRICS = Object.keys(MEASUREMENT_LABELS) as MeasurementMetric[];

export function BodyPage() {
  const repos = useRepos();
  const settings = useSettings();
  const [metric, setMetric] = useState<MeasurementMetric>('peso_corporeo');
  const [adding, setAdding] = useState(false);
  const rows = useLiveQuery(() => repos.measurements.list(metric), [repos, metric]);
  const meta = MEASUREMENT_LABELS[metric];
  // il peso corporeo segue l'unità scelta; cm e % restano tali
  const isWeight = meta.unit === 'kg';
  const unit = isWeight ? settings.unit : meta.unit;
  const show = (v: number) => formatDecimal(isWeight ? fromKg(v, settings.unit) : v, 1);
  const latest = rows?.[rows.length - 1];
  const first = rows?.[0];

  return (
    <DetailPage
      title="Misure corporee"
      fallback="/statistiche"
      action={
        <IconButton label="Nuova misura" onClick={() => setAdding(true)}>
          <Plus size={26} />
        </IconButton>
      }
    >
      <ChipRow>
        {METRICS.map((m) => (
          <Chip key={m} active={m === metric} onClick={() => setMetric(m)}>
            {MEASUREMENT_LABELS[m].label}
          </Chip>
        ))}
      </ChipRow>
      <Card className="mt-3">
        <div className="mb-2 flex items-baseline justify-between">
          <p className="font-semibold">{meta.label}</p>
          {latest && (
            <p className="tabular text-2xl font-bold">
              {show(latest.value)} <span className="text-base text-muted">{unit}</span>
            </p>
          )}
        </div>
        {latest && first && latest !== first && (
          <p className="tabular mb-2 text-sm text-muted">
            {latest.value - first.value >= 0 ? '+' : '−'}
            {show(Math.abs(latest.value - first.value))} {unit} dal {formatDate(first.measuredAt)}
          </p>
        )}
        <LineTrend
          label={meta.label}
          data={(rows ?? []).map((r) => ({ date: r.measuredAt, value: r.value }))}
          valueFormat={show}
        />
      </Card>
      <Button block className="mt-3" icon={<Plus size={20} />} onClick={() => setAdding(true)}>
        Aggiungi misura
      </Button>

      {rows && rows.length > 0 && (
        <>
          <SectionTitle>Registrazioni</SectionTitle>
          <Card className="divide-y divide-line/60 py-1">
            {[...rows].reverse().map((r) => (
              <div key={r.id} className="flex items-center gap-2 py-1">
                <p className="flex-1 text-muted first-letter:uppercase">
                  {formatDate(r.measuredAt, 'EEEE d MMM yyyy')}
                </p>
                <p className="tabular font-semibold">
                  {show(r.value)} {unit}
                </p>
                <IconButton label="Elimina" onClick={() => void repos.measurements.remove(r.id)}>
                  <Trash2 size={18} />
                </IconButton>
              </div>
            ))}
          </Card>
        </>
      )}

      <AddMeasurement
        open={adding}
        metric={metric}
        unit={unit}
        onClose={() => setAdding(false)}
        onSave={async (value, at) => {
          await repos.measurements.add({
            metric,
            value: isWeight ? toKg(value, settings.unit) : value,
            measuredAt: at,
          });
          setAdding(false);
        }}
      />
    </DetailPage>
  );
}

function AddMeasurement({
  open,
  metric,
  unit,
  onClose,
  onSave,
}: {
  open: boolean;
  metric: MeasurementMetric;
  unit: string;
  onClose: () => void;
  onSave: (value: number, at: number) => void;
}) {
  const [value, setValue] = useState('');
  const [date, setDate] = useState(() => format(Date.now(), 'yyyy-MM-dd'));
  const v = parseDecimal(value);
  return (
    <Sheet
      open={open}
      title={MEASUREMENT_LABELS[metric].label}
      onClose={onClose}
      footer={
        <Button
          block
          size="lg"
          disabled={v === undefined}
          onClick={() => {
            if (v === undefined) return;
            const [y, m, d] = date.split('-').map(Number);
            onSave(v, new Date(y!, (m ?? 1) - 1, d ?? 1, 8).getTime());
            setValue('');
          }}
        >
          Salva
        </Button>
      }
    >
      <div className="space-y-3 pt-2">
        <TextField
          label={`Valore (${unit})`}
          inputMode="decimal"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <TextField label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
    </Sheet>
  );
}
