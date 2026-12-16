import { useEffect, useRef } from 'react';
import type { RestTimerState } from '@/domain/types';
import { beep, vibrate } from '@/lib/feedback';
import { formatDuration } from '@/lib/format';

/** Timer di recupero: conto alla rovescia, ±15 s, salta; vibra e suona alla fine. */
export function RestTimerBar({
  timer,
  now,
  sound,
  vibration,
  onAdjust,
  onStop,
}: {
  timer: RestTimerState | undefined;
  now: number;
  sound: boolean;
  vibration: boolean;
  onAdjust: (delta: number) => void;
  onStop: () => void;
}) {
  const fired = useRef<string | null>(null);
  const remaining = timer ? Math.ceil((timer.endsAt - now) / 1000) : 0;

  useEffect(() => {
    if (!timer) return;
    const key = `${timer.setId}:${timer.endsAt}`;
    if (remaining > 0 || fired.current === key) return;
    fired.current = key;
    // se l'app era chiusa e il recupero è finito da un pezzo, niente allarme
    if (now - timer.endsAt < 5000) {
      if (vibration) vibrate();
      if (sound) beep();
    }
    onStop();
  }, [timer, remaining, now, sound, vibration, onStop]);

  if (!timer || remaining <= 0) return null;
  const total = Math.max(1, (timer.endsAt - timer.startedAt) / 1000);
  const pct = Math.min(100, (remaining / total) * 100);

  return (
    <div className="overflow-hidden rounded-2xl bg-surface-2" role="timer" aria-label="Recupero">
      <div className="h-1.5 bg-line">
        <div className="h-full bg-accent transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-2 p-2">
        <button
          onClick={() => onAdjust(-15)}
          className="h-12 w-16 rounded-xl bg-bg font-semibold active:bg-line"
          aria-label="Togli 15 secondi"
        >
          −15
        </button>
        <div className="flex-1 text-center">
          <p className="text-xs uppercase tracking-wide text-muted">Recupero</p>
          <p className="tabular text-3xl leading-none font-bold" aria-live="off">
            {formatDuration(remaining)}
          </p>
        </div>
        <button
          onClick={() => onAdjust(15)}
          className="h-12 w-16 rounded-xl bg-bg font-semibold active:bg-line"
          aria-label="Aggiungi 15 secondi"
        >
          +15
        </button>
        <button onClick={onStop} className="h-12 rounded-xl bg-bg px-3 font-semibold active:bg-line">
          Salta
        </button>
      </div>
    </div>
  );
}
