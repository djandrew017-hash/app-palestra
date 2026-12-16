import { describe, expect, it } from 'vitest';
import { linkWithNext, moveItem, normalizeGroups, unlink } from './groups';

const g = (id: string) => ({ id, type: 'superset' as const });
const ids = (r: { items: { id: string; groupId?: string }[] }) =>
  r.items.map((i) => `${i.id}${i.groupId ? ':' + i.groupId : ''}`);

describe('gruppi (superserie e circuiti)', () => {
  it('collega due esercizi creando un gruppo', () => {
    const r = linkWithNext([{ id: 'a' }, { id: 'b' }, { id: 'c' }], [], 0, 'G');
    expect(ids(r)).toEqual(['a:G', 'b:G', 'c']);
    expect(r.groups).toEqual([g('G')]);
  });
  it('estende un gruppo esistente', () => {
    const r = linkWithNext([{ id: 'a', groupId: 'G' }, { id: 'b', groupId: 'G' }, { id: 'c' }], [g('G')], 1, 'X');
    expect(ids(r)).toEqual(['a:G', 'b:G', 'c:G']);
  });
  it('scioglie i gruppi con un solo esercizio', () => {
    const r = normalizeGroups([{ id: 'a', groupId: 'G' }, { id: 'b' }], [g('G')]);
    expect(ids(r)).toEqual(['a', 'b']);
    expect(r.groups).toEqual([]);
  });
  it('un esercizio spostato fuori dal blocco esce dal gruppo', () => {
    const items = [{ id: 'a', groupId: 'G' }, { id: 'b', groupId: 'G' }, { id: 'c', groupId: 'G' }, { id: 'd' }];
    const r = normalizeGroups(moveItem(items, 0, 3), [g('G')]);
    expect(ids(r)).toEqual(['b:G', 'c:G', 'd', 'a']);
  });
  it("scollega mettendo l'esercizio dopo il gruppo", () => {
    const items = [
      { id: 'a', groupId: 'G' },
      { id: 'b', groupId: 'G' },
      { id: 'c', groupId: 'G' },
    ];
    const r = unlink(items, [g('G')], 0);
    expect(ids(r)).toEqual(['b:G', 'c:G', 'a']);
  });
});
