import { Trash2 } from 'lucide-react';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Field';
import { Sheet } from '@/components/Sheet';
import { SET_TYPE_LABELS } from '@/domain/constants';
import type { SetEntry, SetType } from '@/domain/types';
import { formatDecimal } from '@/lib/parse';

const RPE = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
const RIR = [0, 1, 2, 3, 4, 5];

export function SetMenu({
  set,
  onClose,
  onChange,
  onDelete,
}: {
  set: SetEntry | null;
  onClose: () => void;
  onChange: (patch: Partial<SetEntry>) => void;
  onDelete: () => void;
}) {
  return (
    <Sheet open={!!set} title="Serie" onClose={onClose}>
      {set && (
        <div className="space-y-5 pt-2">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-muted">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SET_TYPE_LABELS) as SetType[]).map((t) => (
                <Chip key={t} active={set.type === t} onClick={() => onChange({ type: t })}>
                  {SET_TYPE_LABELS[t]}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-muted">RPE (sforzo percepito)</legend>
            <div className="flex flex-wrap gap-2">
              {RPE.map((v) => (
                <Chip
                  key={v}
                  active={set.rpe === v}
                  onClick={() => onChange({ rpe: set.rpe === v ? undefined : v, rir: undefined })}
                >
                  {formatDecimal(v, 1)}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-muted">RIR (ripetizioni in riserva)</legend>
            <div className="flex flex-wrap gap-2">
              {RIR.map((v) => (
                <Chip
                  key={v}
                  active={set.rir === v}
                  onClick={() => onChange({ rir: set.rir === v ? undefined : v, rpe: undefined })}
                >
                  {v === 5 ? '5+' : v}
                </Chip>
              ))}
            </div>
          </fieldset>
          <Button
            variant="danger"
            block
            icon={<Trash2 size={20} />}
            onClick={() => {
              onDelete();
              onClose();
            }}
          >
            Elimina serie
          </Button>
        </div>
      )}
    </Sheet>
  );
}
