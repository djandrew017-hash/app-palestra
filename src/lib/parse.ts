/** "82,5" o "82.5" → 82.5; stringa vuota o non valida → undefined */
export function parseDecimal(s: string): number | undefined {
  const t = s.trim().replace(',', '.');
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** "1:30" → 90, "45" → 45 (secondi), "1:02:03" → 3723 */
export function parseDuration(s: string): number | undefined {
  const t = s.trim();
  if (t === '') return undefined;
  const parts = t.split(':').map((p) => Number(p.replace(',', '.')));
  if (parts.some((p) => !Number.isFinite(p) || p < 0)) return undefined;
  return Math.round(parts.reduce((acc, p) => acc * 60 + p, 0));
}

/** Numero in formato italiano senza zeri inutili: 82.5 → "82,5" */
export function formatDecimal(n: number | undefined, maxDigits = 2): string {
  if (n === undefined) return '';
  return new Intl.NumberFormat('it-IT', { maximumFractionDigits: maxDigits, useGrouping: false }).format(n);
}
