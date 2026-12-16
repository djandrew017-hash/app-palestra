import { useEffect, useState } from 'react';
import { NumberStepper } from '@/components/NumberStepper';
import { Sheet } from '@/components/Sheet';
import { useSettings } from '@/db/hooks';
import { platesForTarget } from '@/lib/calc/plates';
import { formatDecimal } from '@/lib/parse';
import { formatWeight, fromKg } from '@/lib/units';

// colori standard dei dischi olimpici
const PLATE_STYLE: Record<string, string> = {
  '25': 'bg-red-600 h-36',
  '20': 'bg-blue-600 h-36',
  '15': 'bg-yellow-400 h-32',
  '10': 'bg-green-600 h-28',
  '5': 'bg-zinc-100 h-20',
  '2.5': 'bg-zinc-800 border border-zinc-500 h-16',
  '1.25': 'bg-zinc-400 h-12',
};

export function PlateCalculator({
  open,
  initialKg,
  onClose,
}: {
  open: boolean;
  initialKg?: number;
  onClose: () => void;
}) {
  const settings = useSettings();
  const [target, setTarget] = useState(initialKg ?? 60);
  const [bar, setBar] = useState(settings.barWeightKg);
  useEffect(() => {
    if (open) {
      setTarget(initialKg ?? Math.max(settings.barWeightKg, 60));
      setBar(settings.barWeightKg);
    }
  }, [open, initialKg, settings.barWeightKg]);

  const r = platesForTarget(target, bar, settings.availablePlatesKg);
  const plates = r.perSide.flatMap((p) => Array<number>(p.count).fill(p.plateKg));
  const w = (kg: number) => formatWeight(kg, settings.unit);

  return (
    <Sheet open={open} title="Calcolatore dischi" onClose={onClose}>
      <div className="space-y-4 pt-2">
        <NumberStepper
          label="Peso totale"
          value={target}
          step={2.5}
          min={0}
          max={500}
          format={w}
          onChange={setTarget}
        />
        <NumberStepper label="Bilanciere" value={bar} step={2.5} min={0} max={50} format={w} onChange={setBar} />

        <div className="flex h-40 items-center rounded-2xl bg-bg px-3" aria-hidden>
          <div className="h-3 w-10 rounded-l bg-zinc-500" />
          <div className="h-8 w-3 rounded-sm bg-zinc-400" />
          <div className="flex items-center gap-0.5">
            {plates.map((p, i) => (
              <div
                key={i}
                className={`grid w-5 place-items-center rounded-sm ${PLATE_STYLE[String(p)] ?? 'h-16 bg-zinc-500'}`}
              />
            ))}
          </div>
          <div className="h-3 flex-1 rounded-r bg-zinc-500" />
        </div>

        <div>
          <p className="text-sm font-medium text-muted">Per lato</p>
          {r.perSide.length === 0 ? (
            <p className="text-lg font-semibold">Solo bilanciere</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {r.perSide.map((p) => (
                <li key={p.plateKg} className="tabular flex justify-between text-lg">
                  <span className="font-semibold">
                    {formatDecimal(fromKg(p.plateKg, settings.unit), 2)} {settings.unit}
                  </span>
                  <span className="text-muted">× {p.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {r.remainderKg > 0.001 && (
          <p className="rounded-xl bg-warn/15 p-3 text-warn">
            Con i dischi disponibili arrivi a {w(r.achievedKg)} ({w(r.remainderKg)} in meno).
          </p>
        )}
        <p className="text-sm text-muted">Dischi disponibili e bilanciere predefinito si cambiano nel Profilo.</p>
      </div>
    </Sheet>
  );
}
