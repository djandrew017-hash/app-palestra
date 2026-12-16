import { Chip, ChipRow, SearchField } from '@/components/Field';
import { EQUIPMENT_LABELS, EQUIPMENT_LIST, MUSCLE_GROUPS, MUSCLE_LABELS } from '@/domain/constants';
import type { Equipment, MuscleGroup } from '@/domain/types';

export interface ExerciseFilterState {
  query: string;
  muscle?: MuscleGroup;
  equipment?: Equipment;
}

export function ExerciseFilters({
  value,
  onChange,
}: {
  value: ExerciseFilterState;
  onChange: (v: ExerciseFilterState) => void;
}) {
  return (
    <div className="space-y-2">
      <SearchField
        placeholder="Cerca esercizio"
        aria-label="Cerca esercizio"
        value={value.query}
        onChange={(e) => onChange({ ...value, query: e.target.value })}
      />
      <ChipRow>
        <Chip active={!value.muscle} onClick={() => onChange({ ...value, muscle: undefined })}>
          Tutti i muscoli
        </Chip>
        {MUSCLE_GROUPS.map((m) => (
          <Chip
            key={m}
            active={value.muscle === m}
            onClick={() => onChange({ ...value, muscle: value.muscle === m ? undefined : m })}
          >
            {MUSCLE_LABELS[m]}
          </Chip>
        ))}
      </ChipRow>
      <ChipRow>
        <Chip active={!value.equipment} onClick={() => onChange({ ...value, equipment: undefined })}>
          Ogni attrezzo
        </Chip>
        {EQUIPMENT_LIST.map((e) => (
          <Chip
            key={e}
            active={value.equipment === e}
            onClick={() => onChange({ ...value, equipment: value.equipment === e ? undefined : e })}
          >
            {EQUIPMENT_LABELS[e]}
          </Chip>
        ))}
      </ChipRow>
    </div>
  );
}
