import { NavLink } from 'react-router-dom';
import { Clapperboard, PlaySquare, Users } from 'lucide-react';

const ITEMS = [
  { to: '/', label: 'Feed', icon: PlaySquare, end: true },
  { to: '/perfiles', label: 'Perfiles', icon: Users },
  { to: '/estudio', label: 'Estudio', icon: Clapperboard },
];

export default function BottomNav({ overlay = false, className = '' }) {
  return (
    <nav
      className={`safe-bottom absolute inset-x-0 bottom-0 z-30 border-t ${
        overlay ? 'border-white/5 bg-black/55 backdrop-blur-xl' : 'border-white/10 bg-ink-950/90 backdrop-blur-xl'
      } ${className}`}
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-around">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  isActive ? 'text-white' : 'text-white/45 hover:text-white/75'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} className={isActive ? 'text-brand-400' : ''} />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
