import type { ExerciseGroup } from '@/domain/types';

interface Groupable {
  id: string;
  groupId?: string;
}

/**
 * Mantiene coerenti superserie e circuiti dopo spostamenti e rimozioni:
 * - i membri di un gruppo devono essere consecutivi (vale il primo blocco, gli altri escono)
 * - un gruppo con meno di 2 esercizi viene sciolto
 */
export function normalizeGroups<T extends Groupable>(
  items: T[],
  groups: ExerciseGroup[],
): { items: T[]; groups: ExerciseGroup[] } {
  const seen = new Set<string>();
  let prev: string | undefined;
  const out = items.map((it) => {
    const g = it.groupId;
    if (!g) {
      prev = undefined;
      return it;
    }
    if (g !== prev && seen.has(g)) {
      prev = undefined;
      return { ...it, groupId: undefined };
    }
    seen.add(g);
    prev = g;
    return it;
  });
  const counts = new Map<string, number>();
  for (const it of out) if (it.groupId) counts.set(it.groupId, (counts.get(it.groupId) ?? 0) + 1);
  const valid = groups.filter((g) => (counts.get(g.id) ?? 0) >= 2);
  const validIds = new Set(valid.map((g) => g.id));
  return {
    items: out.map((it) => (it.groupId && !validIds.has(it.groupId) ? { ...it, groupId: undefined } : it)),
    groups: valid,
  };
}

/** Collega l'elemento all'indice `index` con il successivo (crea o estende un gruppo). */
export function linkWithNext<T extends Groupable>(
  items: T[],
  groups: ExerciseGroup[],
  index: number,
  newGroupId: string,
): { items: T[]; groups: ExerciseGroup[] } {
  const cur = items[index];
  const next = items[index + 1];
  if (!cur || !next) return { items, groups };
  const target = cur.groupId ?? next.groupId ?? newGroupId;
  const merged = next.groupId && cur.groupId && next.groupId !== cur.groupId ? next.groupId : undefined;
  const nextItems = items.map((it, i) => {
    if (i === index || i === index + 1) return { ...it, groupId: target };
    if (merged && it.groupId === merged) return { ...it, groupId: target };
    return it;
  });
  const nextGroups = groups.some((g) => g.id === target)
    ? groups
    : [...groups, { id: target, type: 'superset' as const }];
  return normalizeGroups(nextItems, nextGroups);
}

/** Toglie l'elemento dal suo gruppo (va in fondo al blocco per non spezzarlo). */
export function unlink<T extends Groupable>(
  items: T[],
  groups: ExerciseGroup[],
  index: number,
): { items: T[]; groups: ExerciseGroup[] } {
  const cur = items[index];
  if (!cur?.groupId) return { items, groups };
  const g = cur.groupId;
  const without = items.filter((_, i) => i !== index);
  // posizione subito dopo l'ultimo membro rimasto del gruppo
  let insertAt = index;
  without.forEach((it, i) => {
    if (it.groupId === g) insertAt = i + 1;
  });
  without.splice(insertAt, 0, { ...cur, groupId: undefined });
  return normalizeGroups(without, groups);
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const out = [...items];
  const [it] = out.splice(from, 1);
  if (it !== undefined) out.splice(to, 0, it);
  return out;
}
