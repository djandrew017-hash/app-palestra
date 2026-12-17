import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BedDouble, Plus, Trash2 } from 'lucide-react';
import { DetailPage } from '@/components/BackHeader';
import { Button } from '@/components/Button';
import { Card, SectionTitle } from '@/components/Card';
import { ConfirmButton } from '@/components/ConfirmButton';
import { TextArea, TextField, Toggle } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { NumberStepper } from '@/components/NumberStepper';
import { Sheet } from '@/components/Sheet';
import { DragHandle, SortableList } from '@/components/SortableList';
import { useRepos, useTemplates } from '@/db/hooks';
import type { Program, ProgramSlot } from '@/domain/types';
import { useDebouncedSave } from '@/hooks/useDebouncedSave';
import { moveItem } from '@/lib/groups';
import { newId } from '@/lib/id';

type SlotItem = ProgramSlot & { id: string };

export function ProgramEditorPage() {
  const { id = '' } = useParams();
  const repos = useRepos();
  const navigate = useNavigate();
  const templates = useTemplates();
  const [program, setProgram] = useState<Program>();
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    void repos.programs.get(id).then((p) => {
      setProgram(p);
      setSlots((p?.slots ?? []).map((s) => ({ ...s, id: newId() })));
    });
  }, [repos, id]);

  const current = useMemo<Program | undefined>(
    () => program && { ...program, slots: slots.map(({ id: _id, ...s }) => s as ProgramSlot) },
    [program, slots],
  );
  useDebouncedSave(current, (p) => repos.programs.save(p));

  if (!program)
    return (
      <DetailPage title="Programma" fallback="/allenamenti">
        {null}
      </DetailPage>
    );
  const update = (patch: Partial<Program>) => setProgram({ ...program, ...patch });
  const nameOf = (tid: string) => templates?.find((t) => t.id === tid)?.name ?? 'Scheda archiviata';
  const setSlotList = (next: SlotItem[], nextIndex = program.nextSlotIndex) => {
    setSlots(next);
    update({ nextSlotIndex: next.length ? Math.min(nextIndex, next.length - 1) : 0 });
  };

  return (
    <DetailPage title={program.name || 'Programma'} fallback="/allenamenti">
      <div className="space-y-3">
        <TextField label="Nome" value={program.name} onChange={(e) => update({ name: e.target.value })} />
        <TextArea
          label="Note"
          rows={3}
          value={program.notes ?? ''}
          onChange={(e) => update({ notes: e.target.value || undefined })}
        />
        <Card className="space-y-2">
          <Toggle
            label="Programma attivo"
            hint="Il prossimo allenamento compare nella Home"
            checked={program.isActive}
            onChange={async (v) => {
              if (current) await repos.programs.save(current);
              await repos.programs.setActive(v ? program.id : null);
              update({ isActive: v });
            }}
          />
          <NumberStepper
            label="Durata (settimane)"
            value={program.durationWeeks ?? 0}
            step={1}
            min={0}
            max={52}
            format={(v) => (v === 0 ? 'libera' : String(v))}
            onChange={(v) => update({ durationWeeks: v || undefined })}
          />
        </Card>
      </div>

      <SectionTitle>Sequenza</SectionTitle>
      <p className="mb-2 px-1 text-sm text-muted">
        Le schede ruotano in quest'ordine. Tocca un giorno per renderlo il prossimo.
      </p>
      <SortableList
        items={slots}
        onMove={(from, to) => {
          const nextId = slots[program.nextSlotIndex]?.id;
          const moved = moveItem(slots, from, to);
          setSlotList(
            moved,
            Math.max(
              0,
              moved.findIndex((s) => s.id === nextId),
            ),
          );
        }}
        render={(s, i, handle) => (
          <Card
            className={`flex items-center gap-1 py-1 pl-1 ${i === program.nextSlotIndex ? 'ring-2 ring-accent' : ''}`}
          >
            <DragHandle {...handle} />
            <span className="tabular w-8 text-center text-sm text-muted">{i + 1}</span>
            <button className="min-h-14 min-w-0 flex-1 text-left" onClick={() => update({ nextSlotIndex: i })}>
              <p className="truncate font-semibold">{s.kind === 'rest' ? 'Riposo' : nameOf(s.templateId)}</p>
              {i === program.nextSlotIndex && <p className="text-sm text-accent">Prossimo</p>}
            </button>
            <IconButton label="Rimuovi" onClick={() => setSlotList(slots.filter((x) => x.id !== s.id))}>
              <Trash2 size={20} />
            </IconButton>
          </Card>
        )}
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" icon={<Plus size={20} />} onClick={() => setAdding(true)}>
          Scheda
        </Button>
        <Button
          variant="secondary"
          icon={<BedDouble size={20} />}
          onClick={() => setSlotList([...slots, { kind: 'rest', id: newId() }])}
        >
          Riposo
        </Button>
      </div>

      <div className="mt-8">
        <ConfirmButton
          variant="ghost"
          block
          confirmLabel="Tocca di nuovo per confermare"
          onConfirm={async () => {
            if (current) await repos.programs.save(current);
            await repos.programs.setArchived(program.id, !program.archived);
            navigate('/allenamenti');
          }}
        >
          {program.archived ? 'Ripristina programma' : 'Archivia programma'}
        </ConfirmButton>
      </div>

      <Sheet open={adding} title="Aggiungi scheda" onClose={() => setAdding(false)}>
        <div className="space-y-2 pt-2">
          {templates?.map((t) => (
            <button
              key={t.id}
              className="flex min-h-14 w-full items-center rounded-2xl bg-surface-2 px-4 text-left font-semibold active:bg-line"
              onClick={() => {
                setSlotList([...slots, { kind: 'workout', templateId: t.id, id: newId() }]);
                setAdding(false);
              }}
            >
              {t.name}
            </button>
          ))}
          {templates?.length === 0 && <p className="text-muted">Crea prima una scheda.</p>}
        </div>
      </Sheet>
    </DetailPage>
  );
}
