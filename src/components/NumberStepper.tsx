import { Minus, Plus } from 'lucide-react';

export interface NumberStepperProps {
  label: string;
  value: number;
  step: number;
  min?: number;
  max?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}

/** Valore numerico con pulsanti grandi − / + (adatto a mani sudate). */
export function NumberStepper({
  label,
  value,
  step,
  min = 0,
  max = Infinity,
  format = String,
  onChange,
}: NumberStepperProps) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 1000) / 1000)));
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-medium">{label}</span>
      <div className="flex items-center gap-1">
        <button
          aria-label={`Diminuisci ${label}`}
          onClick={() => set(value - step)}
          disabled={value <= min}
          className="grid h-12 w-12 place-items-center rounded-xl bg-surface-2 active:bg-line disabled:opacity-40"
        >
          <Minus size={20} />
        </button>
        <span className="tabular min-w-20 text-center text-lg font-semibold" aria-live="polite">
          {format(value)}
        </span>
        <button
          aria-label={`Aumenta ${label}`}
          onClick={() => set(value + step)}
          disabled={value >= max}
          className="grid h-12 w-12 place-items-center rounded-xl bg-surface-2 active:bg-line disabled:opacity-40"
        >
          <Plus size={20} />
        </button>
      </div>
    </div>
  );
}
