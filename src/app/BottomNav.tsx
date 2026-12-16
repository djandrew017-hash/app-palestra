import { NavLink } from 'react-router-dom';
import { ChartNoAxesColumn, Dumbbell, History, House, UserRound } from 'lucide-react';

const ITEMS = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/allenamenti', label: 'Allenamenti', icon: Dumbbell },
  { to: '/storico', label: 'Storico', icon: History },
  { to: '/statistiche', label: 'Statistiche', icon: ChartNoAxesColumn },
  { to: '/profilo', label: 'Profilo', icon: UserRound },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Navigazione principale"
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line/60 bg-bg/95 backdrop-blur"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${isActive ? 'text-accent' : 'text-muted'}`
              }
            >
              <Icon size={24} strokeWidth={2.2} aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
