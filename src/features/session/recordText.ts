import { RECORD_LABELS } from '@/domain/constants';
import type { PersonalRecord, WeightUnit } from '@/domain/types';
import { formatVolume, formatWeight } from '@/lib/units';

export function recordText(
  r: Pick<PersonalRecord, 'type' | 'value' | 'weightKg'>,
  unit: WeightUnit,
): { label: string; value: string } {
  switch (r.type) {
    case 'max_reps_at_weight':
      return { label: `${RECORD_LABELS[r.type]} ${formatWeight(r.weightKg ?? 0, unit)}`, value: `${r.value} rip.` };
    case 'max_session_volume':
      return { label: RECORD_LABELS[r.type], value: formatVolume(r.value, unit) };
    default:
      return { label: RECORD_LABELS[r.type], value: formatWeight(Math.round(r.value * 10) / 10, unit) };
  }
}
