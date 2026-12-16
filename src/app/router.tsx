import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, createMemoryRouter, Outlet, type RouteObject } from 'react-router-dom';
import { HomePage } from '@/features/home/HomePage';
import { WorkoutsPage } from '@/features/workouts/WorkoutsPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SessionPage } from '@/features/session/SessionPage';
import { SessionSummaryPage } from '@/features/session/SessionSummaryPage';
import { ExercisesPage } from '@/features/exercises/ExercisesPage';
import { TemplateEditorPage } from '@/features/templates/TemplateEditorPage';
import { ProgramEditorPage } from '@/features/programs/ProgramEditorPage';
import { SessionDetailPage } from '@/features/history/SessionDetailPage';
import { BottomNav } from './BottomNav';
import { ActiveSessionPill } from './ActiveSessionPill';

// le pagine con i grafici (Recharts) si caricano solo quando servono
const StatsPage = lazy(() => import('@/features/stats/StatsPage').then((m) => ({ default: m.StatsPage })));
const ExerciseDetailPage = lazy(() =>
  import('@/features/exercises/ExerciseDetailPage').then((m) => ({ default: m.ExerciseDetailPage })),
);
const BodyPage = lazy(() => import('@/features/body/BodyPage').then((m) => ({ default: m.BodyPage })));

const wait = (el: ReactNode) => (
  <Suspense fallback={<div className="p-6 text-center text-muted">Caricamento…</div>}>{el}</Suspense>
);

function TabsLayout() {
  return (
    <>
      <main className="pb-[calc(9rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <ActiveSessionPill />
      <BottomNav />
    </>
  );
}

const routes: RouteObject[] = [
  {
    element: <TabsLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/allenamenti', element: <WorkoutsPage /> },
      { path: '/allenamenti/scheda/:id', element: <TemplateEditorPage /> },
      { path: '/allenamenti/programma/:id', element: <ProgramEditorPage /> },
      { path: '/esercizi', element: <ExercisesPage /> },
      { path: '/esercizi/:id', element: wait(<ExerciseDetailPage />) },
      { path: '/storico', element: <HistoryPage /> },
      { path: '/storico/:id', element: <SessionDetailPage /> },
      { path: '/statistiche', element: wait(<StatsPage />) },
      { path: '/misure', element: wait(<BodyPage />) },
      { path: '/profilo', element: <SettingsPage /> },
      { path: '*', element: <HomePage /> },
    ],
  },
  { path: '/sessione', element: <SessionPage /> },
  { path: '/sessione/riepilogo/:id', element: <SessionSummaryPage /> },
];

// nell'anteprima l'indirizzo della pagina non è nostro: le rotte vivono in memoria
export const router = __PREVIEW__
  ? createMemoryRouter(routes)
  : createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
