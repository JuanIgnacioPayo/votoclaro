import { NavLink } from 'react-router-dom';
import { Compass, Home, PlaySquare, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import Logo from './Logo';

export default function TopNav() {
  const { isAdmin } = useAuth();

  const linkCls = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
      isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 hidden border-b border-white/[0.07] bg-ink-950/85 backdrop-blur-xl md:block">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
        <NavLink to="/estudio" className="shrink-0" aria-label="Ir al panel de estudio" title="Panel de estudio">
          <Logo />
        </NavLink>

        <nav className="flex items-center gap-1.5" aria-label="Navegación principal">
          <NavLink to="/" end className={linkCls}>
            <Home size={16} /> Inicio
          </NavLink>
          <NavLink to="/videos" className={linkCls}>
            <PlaySquare size={16} /> Videos
          </NavLink>
          <NavLink to="/perfiles" className={linkCls}>
            <Users size={16} /> Candidatos
          </NavLink>
          <NavLink to="/metodologia" className={linkCls}>
            <Compass size={16} /> Cómo funciona
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/estudio"
              className={({ isActive }) =>
                `ml-2 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isActive
                    ? 'border-brand-400/50 bg-brand-400/20 text-brand-200'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <ShieldCheck size={14} /> Admin
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
