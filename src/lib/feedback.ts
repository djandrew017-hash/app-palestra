// Segnali di fine recupero: suono (Web Audio, nessun file da scaricare) e vibrazione.

let ctx: AudioContext | undefined;

/** Va chiamata dentro un gesto dell'utente (tocco) per sbloccare l'audio su iOS. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* audio non disponibile */
  }
}

export function beep(times = 3): void {
  try {
    ctx ??= new AudioContext();
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < times; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = i === times - 1 ? 1320 : 880;
      const start = t0 + i * 0.3;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.6, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    }
  } catch {
    /* audio non disponibile */
  }
}

export function vibrate(pattern: number | number[] = [250, 120, 250, 120, 400]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* non supportato (es. iOS) */
  }
}
