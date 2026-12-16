import { createContext, useContext, type ReactNode } from 'react';
import type { Repositories } from '../repositories';

const Ctx = createContext<Repositories | null>(null);

export function RepositoryProvider({ value, children }: { value: Repositories; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRepos(): Repositories {
  const r = useContext(Ctx);
  if (!r) throw new Error('useRepos va usato dentro RepositoryProvider');
  return r;
}
