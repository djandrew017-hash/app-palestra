import { createBrowserRouter, createMemoryRouter, Outlet, type RouteObject } from 'react-router-dom';
import { HomePage } from '@/features/home/HomePage';
import { WorkoutsPage } from '@/features/workouts/WorkoutsPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { StatsPage } from '@/features/stats/StatsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SessionPage } from '@/features/session/SessionPage';
import { BottomNav } from './BottomNav';
import { ActiveSessionPill } from './ActiveSessionPill';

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
      { path: '/storico', element: <HistoryPage /> },
      { path: '/statistiche', element: <StatsPage /> },
      { path: '/profilo', element: <SettingsPage /> },
    ],
  },
  { path: '/sessione', element: <SessionPage /> },
];

// nell'anteprima l'indirizzo della pagina non è nostro: le rotte vivono in memoria
export const router = __PREVIEW__
  ? createMemoryRouter(routes)
  : createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
