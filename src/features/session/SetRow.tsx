import { useCallback } from 'react';
import { Check } from 'lucide-react';
import { NumberField } from '@/components/NumberField';
import type { SetEntry, TrackingType, WeightUnit } from '@/domain/types';
import { formatDuration } from '@/lib/format';
import { formatDecimal, parseDecimal, parseDuration } from '@/lib/parse';
import { fromKg, toKg } from '@/lib/units';

export interface SetPlaceholder {
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  distanceM?: number;
}

const TYPE_BADGE: Record<SetEntry['type'], { label: string; cls: string }> = {
  warmup: { label: 'R', cls: 'text-warn' },
  normal: { label: '', cls: 'text-fg' },
  drop: { label: 'D', cls: 'text-sky-400' },
  failure: { label: 'C', cls: 'text-danger' },
};

export function previousLabel(p: SetEntry | undefined, tracking: TrackingType, unit: WeightUnit): string {
  if (!p) return '—';
  const w = p.weightKg !== undefined ? formatDecimal(fromKg(p.weightKg, unit), 1) : '';
  switch (tracking) {
    case 'weight_reps':
      return w ? `${w} × ${p.reps ?? 0}` : `${p.reps ?? 0} rip`;
    case 'reps':
      return `${p.reps ?? 0}${w ? ` +${w}` : ''}`;
    case 'time':
      return formatDuration(p.durationSec ?? 0);
    case 'distance_time':
      return `${formatDecimal((p.distanceM ?? 0) / 1000, 2)} km`;
  }
}

export function SetRow({
  set,
  number,
  tracking,
  unit,
  previous,
  placeholder,
  onChange,
  onToggle,
  onMenu,
  onUsePrevious,
  showToggle = true,
}: {
  set: SetEntry;
  /** Numero mostrato (le serie di riscaldamento non si contano) */
  number: number;
  tracking: TrackingType;
  unit: WeightUnit;
  previous?: SetEntry;
  placeholder: SetPlaceholder;
  onChange: (patch: Partial<SetEntry>) => void;
  onToggle: () => void;
  onMenu: () => void;
  onUsePrevious: () => void;
  /** false nello storico: le serie salvate sono già completate */
  showToggle?: boolean;
}) {
  const fmtW = useCallback(
    (v: number | undefined) => (v === undefined ? '' : formatDecimal(fromKg(v, unit), 2)),
    [unit],
  );
  const parseW = useCallback(
    (s: string) => {
      const v = parseDecimal(s);
      return v === undefined ? undefined : toKg(v, unit);
    },
    [unit],
  );
  const fmtInt = useCallback((v: number | undefined) => (v === undefined ? '' : String(v)), []);
  const parseInt10 = useCallback((s: string) => {
    const v = parseDecimal(s);
    return v === undefined ? undefined : Math.round(v);
  }, []);
  const fmtDur = useCallback((v: number | undefined) => (v === undefined ? '' : formatDuration(v)), []);
  const fmtKm = useCallback((v: number | undefined) => (v === undefined ? '' : formatDecimal(v / 1000, 2)), []);
  const parseKm = useCallback((s: string) => {
    const v = parseDecimal(s);
    return v === undefined ? undefined : Math.round(v * 1000);
  }, []);

  const badge = TYPE_BADGE[set.type];
  const done = set.completed;
  const fieldCls = done ? 'bg-accent/10' : '';

  const fields = (() => {
    switch (tracking) {
      case 'weight_reps':
        return (
          <>
            <NumberField
              aria-label={`Peso serie ${number}`}
              inputMode="decimal"
              value={set.weightKg}
              onValue={(weightKg) => onChange({ weightKg })}
              parse={parseW}
              format={fmtW}
              placeholder={fmtW(placeholder.weightKg)}
              className={fieldCls}
            />
            <NumberField
              aria-label={`Ripetizioni serie ${number}`}
              inputMode="numeric"
              value={set.reps}
              onValue={(reps) => onChange({ reps })}
              parse={parseInt10}
              format={fmtInt}
              placeholder={fmtInt(placeholder.reps)}
              className={fieldCls}
            />
          </>
        );
      case 'reps':
        return (
          <>
            <NumberField
              aria-label={`Carico aggiunto serie ${number}`}
              inputMode="decimal"
              value={set.weightKg}
              onValue={(weightKg) => onChange({ weightKg })}
              parse={parseW}
              format={fmtW}
              placeholder={fmtW(placeholder.weightKg) || '+0'}
              className={fieldCls}
            />
            <NumberField
              aria-label={`Ripetizioni serie ${number}`}
              inputMode="numeric"
              value={set.reps}
              onValue={(reps) => onChange({ reps })}
              parse={parseInt10}
              format={fmtInt}
              placeholder={fmtInt(placeholder.reps)}
              className={fieldCls}
            />
          </>
        );
      case 'time':
        return (
          <NumberField
            aria-label={`Durata serie ${number}`}
            inputMode="text"
            value={set.durationSec}
            onValue={(durationSec) => onChange({ durationSec })}
            parse={parseDuration}
            format={fmtDur}
            placeholder={fmtDur(placeholder.durationSec) || 'm:ss'}
            className={`col-span-2 ${fieldCls}`}
          />
        );
      case 'distance_time':
        return (
          <>
            <NumberField
              aria-label={`Distanza in km serie ${number}`}
              inputMode="decimal"
              value={set.distanceM}
              onValue={(distanceM) => onChange({ distanceM })}
              parse={parseKm}
              format={fmtKm}
              placeholder={fmtKm(placeholder.distanceM) || 'km'}
              className={fieldCls}
            />
            <NumberField
              aria-label={`Durata serie ${number}`}
              inputMode="text"
              value={set.durationSec}
              onValue={(durationSec) => onChange({ durationSec })}
              parse={parseDuration}
              format={fmtDur}
              placeholder={fmtDur(placeholder.durationSec) || 'm:ss'}
              className={fieldCls}
            />
          </>
        );
    }
  })();

  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,4.5rem)_minmax(0,4rem)_3.25rem] items-center gap-1.5">
      <button
        type="button"
        onClick={onMenu}
        aria-label={`Opzioni serie ${number}`}
        className={`tabular h-12 rounded-xl bg-surface-2 text-lg font-bold active:bg-line ${badge.cls}`}
      >
        {badge.label || number}
        {set.rpe !== undefined && (
          <span className="block text-[10px] leading-none font-semibold text-muted">@{formatDecimal(set.rpe, 1)}</span>
        )}
      </button>
      <button
        type="button"
        onClick={onUsePrevious}
        disabled={!previous}
        aria-label="Usa i valori dell'ultima volta"
        className="tabular h-12 truncate rounded-xl px-1 text-sm text-muted active:bg-surface-2"
      >
        {previousLabel(previous, tracking, unit)}
      </button>
      {fields}
      {showToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={done}
          aria-label={done ? `Serie ${number} completata` : `Completa serie ${number}`}
          className={`grid h-12 place-items-center rounded-xl transition ${done ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted active:bg-line'}`}
        >
          <Check size={26} strokeWidth={3} />
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}
