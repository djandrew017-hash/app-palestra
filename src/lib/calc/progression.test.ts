import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/domain/constants';
import type { SetEntry } from '@/domain/types';
import { suggestProgression } from './progression';

const s = (weightKg: number, reps: number, p: Partial<SetEntry> = {}) => ({
  type: 'normal' as const,
  completed: true,
  weightKg,
  reps,
  ...p,
});
const settings = DEFAULT_SETTINGS.progression;

describe('suggestProgression', () => {
  it('propone +2,5 kg se tutte le serie sono al massimo del range', () => {
    const r = suggestProgression({
      lastSets: [s(80, 10), s(80, 10), s(80, 10)],
      repMax: 10,
      targetSets: 3,
      equipment: 'bilanciere',
      settings,
    });
    expect(r).toEqual({ kind: 'increase', weightKg: 82.5, fromKg: 80, incrementKg: 2.5 });
  });
  it("usa l'incremento dei manubri", () => {
    const r = suggestProgression({ lastSets: [s(20, 12), s(20, 12)], repMax: 12, equipment: 'manubri', settings });
    expect(r).toMatchObject({ kind: 'increase', weightKg: 22 });
  });
  it('ripete il peso se una serie non arriva al massimo', () => {
    const r = suggestProgression({
      lastSets: [s(80, 10), s(80, 9), s(80, 8)],
      repMax: 10,
      equipment: 'bilanciere',
      settings,
    });
    expect(r).toEqual({ kind: 'repeat', weightKg: 80 });
  });
  it('ignora riscaldamento e drop set', () => {
    const r = suggestProgression({
      lastSets: [s(40, 5, { type: 'warmup' }), s(80, 10), s(80, 10), s(60, 6, { type: 'drop' })],
      repMax: 10,
      equipment: 'bilanciere',
      settings,
    });
    expect(r).toMatchObject({ kind: 'increase', weightKg: 82.5 });
  });
  it('richiede le serie target se indicate', () => {
    const r = suggestProgression({
      lastSets: [s(80, 10), s(80, 10)],
      repMax: 10,
      targetSets: 3,
      equipment: 'bilanciere',
      settings,
    });
    expect(r).toEqual({ kind: 'repeat', weightKg: 80 });
  });
  it('considera le serie al peso più alto', () => {
    const r = suggestProgression({
      lastSets: [s(70, 8), s(80, 10), s(80, 10)],
      repMax: 10,
      equipment: 'bilanciere',
      settings,
    });
    expect(r).toMatchObject({ kind: 'increase', weightKg: 82.5 });
  });
  it('null senza serie valide', () => {
    expect(
      suggestProgression({
        lastSets: [s(80, 10, { completed: false })],
        repMax: 10,
        equipment: 'bilanciere',
        settings,
      }),
    ).toBeNull();
  });
  it('se disattivata ripete sempre', () => {
    const r = suggestProgression({
      lastSets: [s(80, 10)],
      repMax: 10,
      equipment: 'bilanciere',
      settings: { ...settings, enabled: false },
    });
    expect(r).toEqual({ kind: 'repeat', weightKg: 80 });
  });
});
