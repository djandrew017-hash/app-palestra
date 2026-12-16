import type { BaseEntity } from '@/domain/types';
import { newId } from '@/lib/id';

export const now = () => Date.now();

export const isAlive = <T extends { deletedAt?: number }>(x: T | undefined): x is T => !!x && x.deletedAt === undefined;

export function stamp<T extends object>(data: T, id: string = newId()): T & BaseEntity {
  const t = now();
  return { ...data, id, createdAt: t, updatedAt: t };
}
