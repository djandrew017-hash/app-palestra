import { useState } from 'react';
import { ArrowLeftRight, ChevronDown, Link2, Trash2, Unlink } from 'lucide-react';
import { TextArea } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { NumberStepper } from '@/components/NumberStepper';
import { DragHandle, type DragHandleProps } from '@/components/SortableList';
import type { Exercise, TemplateExercise } from '@/domain/types';
import { formatDuration } from '@/lib/format';

export function targetSummary(te: TemplateExercise, ex: Exercise | undefined, defaultRest: number): string {
  const parts: string[] = [];
  const time = ex?.trackingType === 'time' || ex?.trackingType === 'distance_time';
  if (time) parts.push(`${te.targetSets} × ${formatDuration(te.targetDurationSec ?? 60)}`);
  else if (te.repMin !== undefined && te.repMax !== undefined && te.repMin !== te.repMax)
    parts.push(`${te.targetSets} × ${te.repMin}–${te.repMax}`);
  else parts.push(`${te.targetSets} × ${te.repMax ?? te.repMin ?? '—'}`);
  if (te.warmupSets > 0) parts.push(`+${te.warmupSets} risc.`);
  parts.push(`rec. ${formatDuration(te.restSec ?? ex?.defaultRestSec ?? defaultRest)}`);
  return parts.join(' · ');
}

export function TemplateExerciseItem({
  te,
  exercise,
  defaultRest,
  handle,
  canLink,
  onChange,
  onRemove,
  onReplace,
  onLink,
  onUnlink,
}: {
  te: TemplateExercise;
  exercise?: Exercise;
  defaultRest: number;
  handle: DragHandleProps;
  canLink: boolean;
  onChange: (te: TemplateExercise) => void;
  onRemove: () => void;
  onReplace: () => void;
  onLink: () => void;
  onUnlink: () => void;
}) {
  const [open, setOpen] = useState(false);
  const time = exercise?.trackingType === 'time' || exercise?.trackingType === 'distance_time';
  const set = (patch: Partial<TemplateExercise>) => onChange({ ...te, ...patch });

  return (
    <div className="rounded-2xl bg-surface">
      <div className="flex items-center">
        <DragHandle {...handle} label={`Sposta ${exercise?.name ?? 'esercizio'}`} />
        <button className="min-w-0 flex-1 py-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <p className="truncate font-semibold">{exercise?.name ?? 'Esercizio rimosso'}</p>
          <p className="tabular truncate text-sm text-muted">{targetSummary(te, exercise, defaultRest)}</p>
        </button>
        <IconButton label={open ? 'Chiudi dettagli' : 'Modifica dettagli'} onClick={() => setOpen((o) => !o)}>
          <ChevronDown size={22} className={`transition ${open ? 'rotate-180' : ''}`} />
        </IconButton>
      </div>
      {open && (
        <div className="space-y-3 border-t border-line/60 px-4 py-4">
          <NumberStepper
            label="Serie"
            value={te.targetSets}
            step={1}
            min={1}
            max={20}
            onChange={(targetSets) => set({ targetSets })}
          />
          <NumberStepper
            label="Riscaldamento"
            value={te.warmupSets}
            step={1}
            min={0}
            max={6}
            onChange={(warmupSets) => set({ warmupSets })}
          />
          {time ? (
            <NumberStepper
              label="Durata"
              value={te.targetDurationSec ?? 60}
              step={15}
              min={5}
              max={7200}
              format={formatDuration}
              onChange={(targetDurationSec) => set({ targetDurationSec })}
            />
          ) : (
            <>
              <NumberStepper
                label="Rip. minime"
                value={te.repMin ?? 8}
                step={1}
                min={1}
                max={100}
                onChange={(repMin) => set({ repMin, repMax: Math.max(repMin, te.repMax ?? repMin) })}
              />
              <NumberStepper
                label="Rip. massime"
                value={te.repMax ?? te.repMin ?? 10}
                step={1}
                min={1}
                max={100}
                onChange={(repMax) => set({ repMax, repMin: Math.min(repMax, te.repMin ?? repMax) })}
              />
            </>
          )}
          <NumberStepper
            label="Recupero"
            value={te.restSec ?? exercise?.defaultRestSec ?? defaultRest}
            step={15}
            min={0}
            max={600}
            format={formatDuration}
            onChange={(restSec) => set({ restSec })}
          />
          <NumberStepper
            label="RPE target"
            value={te.targetRpe ?? 0}
            step={0.5}
            min={0}
            max={10}
            format={(v) => (v === 0 ? '—' : String(v).replace('.', ','))}
            onChange={(v) => set({ targetRpe: v === 0 ? undefined : Math.max(6, v) })}
          />
          <TextArea
            label="Note"
            rows={2}
            value={te.notes ?? ''}
            onChange={(e) => set({ notes: e.target.value || undefined })}
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {te.groupId ? (
              <ActionChip onClick={onUnlink} icon={<Unlink size={18} />}>
                Togli dal gruppo
              </ActionChip>
            ) : null}
            {canLink && (
              <ActionChip onClick={onLink} icon={<Link2 size={18} />}>
                Collega al successivo
              </ActionChip>
            )}
            <ActionChip onClick={onReplace} icon={<ArrowLeftRight size={18} />}>
              Sostituisci
            </ActionChip>
            <ActionChip onClick={onRemove} icon={<Trash2 size={18} />} danger>
              Rimuovi
            </ActionChip>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionChip({
  children,
  icon,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold ${danger ? 'bg-danger/15 text-danger' : 'bg-surface-2 active:bg-line'}`}
    >
      {icon}
      {children}
    </button>
  );
}
