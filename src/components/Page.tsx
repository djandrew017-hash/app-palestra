import type { ReactNode } from 'react';

export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-6">
      <header className="pt-safe sticky top-0 z-10 -mx-4 bg-bg/90 px-4 backdrop-blur">
        <div className="flex min-h-16 items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {action}
        </div>
      </header>
      {children}
    </div>
  );
}
