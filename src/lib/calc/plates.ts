export interface PlateCount {
  plateKg: number;
  count: number;
}

export interface PlateResult {
  /** Dischi da caricare su ciascun lato, dal più pesante */
  perSide: PlateCount[];
  /** Peso totale effettivamente ottenibile */
  achievedKg: number;
  /** Differenza tra target e ottenuto (> 0 se non raggiungibile esattamente) */
  remainderKg: number;
}

/**
 * Calcola i dischi per lato per arrivare al peso target con il bilanciere indicato.
 * Algoritmo goloso (corretto per le serie di dischi standard), in grammi interi per
 * evitare errori di arrotondamento. Se il target non è raggiungibile restituisce il
 * peso più vicino per difetto.
 */
export function platesForTarget(
  targetKg: number,
  barKg: number,
  availablePlatesKg: ReadonlyArray<number>,
  /** Numero massimo di dischi per tipo e per lato (default illimitato) */
  maxPerSide?: Readonly<Record<number, number>>,
): PlateResult {
  const toG = (kg: number) => Math.round(kg * 1000);
  const targetG = toG(targetKg);
  const barG = toG(barKg);
  if (!(targetG > barG)) {
    return { perSide: [], achievedKg: barKg, remainderKg: Math.max(0, (targetG - barG) / 1000) };
  }

  let sideG = Math.floor((targetG - barG) / 2);
  const plates = [...new Set(availablePlatesKg.filter((p) => p > 0))].sort((a, b) => b - a);
  const perSide: PlateCount[] = [];
  for (const p of plates) {
    const pg = toG(p);
    let count = Math.floor(sideG / pg);
    const limit = maxPerSide?.[p];
    if (limit !== undefined) count = Math.min(count, limit);
    if (count > 0) {
      perSide.push({ plateKg: p, count });
      sideG -= count * pg;
    }
  }
  const loadedSideG = perSide.reduce((sum, pc) => sum + toG(pc.plateKg) * pc.count, 0);
  const achievedG = barG + loadedSideG * 2;
  return { perSide, achievedKg: achievedG / 1000, remainderKg: (targetG - achievedG) / 1000 };
}
