import type { ReactNode } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

export interface DragHandleProps {
  attributes: ReturnType<typeof useSortable>['attributes'];
  listeners: ReturnType<typeof useSortable>['listeners'];
}

/** Maniglia di trascinamento (tieni premuto e sposta). */
export function DragHandle({ attributes, listeners, label = 'Sposta' }: DragHandleProps & { label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid h-12 w-10 shrink-0 cursor-grab touch-none place-items-center text-muted active:text-fg"
      {...attributes}
      {...listeners}
    >
      <GripVertical size={22} />
    </button>
  );
}

function SortableItem({ id, children }: { id: string; children: (h: DragHandleProps) => ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'relative z-20 opacity-90 shadow-2xl shadow-black' : undefined}
    >
      {children({ attributes, listeners })}
    </div>
  );
}

/** Lista riordinabile con drag & drop (touch, mouse e tastiera). */
export function SortableList<T extends { id: string }>({
  items,
  onMove,
  render,
  className = 'space-y-2',
}: {
  items: T[];
  onMove: (from: number, to: number) => void;
  render: (item: T, index: number, handle: DragHandleProps) => ReactNode;
  className?: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    if (from >= 0 && to >= 0) onMove(from, to);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className={className}>
          {items.map((item, i) => (
            <SortableItem key={item.id} id={item.id}>
              {(h) => render(item, i, h)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
