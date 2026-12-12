import { NavLink } from 'react-router-dom';
import { Compass, Home, PlaySquare, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

export default function BottomNav({ overlay = false, className = '' }) {
  const { isAdmin } = useAuth();

  const items = [
    { to: '/', label: 'Inicio', icon: Home, end: true },
    { to: '/videos', label: 'Videos', icon: PlaySquare, end: false },
    { to: '/perfiles', label: 'Candidatos', icon: Users, end: false },
    { to: '/metodologia', label: 'Método', icon: Compass, end: false },
    ...(isAdmin ? [{ to: '/estudio', label: 'Admin', icon: ShieldCheck, end: false }] : []),
  ];

  return (
    <nav
      className={`safe-bottom fixed inset-x-0 bottom-0 z-30 border-t md:hidden ${
        overlay ? 'border-white/5 bg-black/60 backdrop-blur-xl' : 'border-white/10 bg-ink-950/95 backdrop-blur-xl'
      } ${className}`}
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-around">
        {items.map(({ to, label, icon: Icon, end }) => (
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
                  <Icon size={21} strokeWidth={isActive ? 2.4 : 1.8} className={isActive ? 'text-brand-400' : ''} />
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
