import type { WeightUnit } from '@/domain/types';

export const KG_PER_LB = 0.45359237;

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;

/** Converte da kg all'unità di visualizzazione. */
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kgToLb(kg);
}

/** Converte dall'unità di inserimento a kg. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : lbToKg(value);
}

const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
const nf1 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });

export function formatWeight(kg: number, unit: WeightUnit, withUnit = true): string {
  const v = fromKg(kg, unit);
  const s = unit === 'kg' ? nf.format(v) : nf1.format(v);
  return withUnit ? `${s} ${unit}` : s;
}

/**
 * Volume leggibile: 12.345 kg → "12,3 t" sopra le 10 tonnellate
 * (sopra 1 tonnellata con `compact`, per gli spazi stretti).
 */
export function formatVolume(kg: number, unit: WeightUnit, compact = false): string {
  const v = fromKg(kg, unit);
  if (unit === 'kg' && v >= (compact ? 1000 : 10000)) return `${nf1.format(v / 1000)} t`;
  if (unit === 'lb' && compact && v >= 10000) return `${nf1.format(v / 1000)}k lb`;
  return `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(v)} ${unit}`;
}
