import { NavLink } from 'react-router-dom';
import Logo from './Logo';

/** Cabecera ultra minimalista: solo el logo de VotoClaro (que lleva a /estudio al tocarlo). */
export default function TopNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-center px-4 sm:h-16 sm:justify-between sm:px-6">
        <NavLink
          to="/estudio"
          className="shrink-0 transition hover:opacity-85"
          aria-label="Ir al panel de estudio"
          title="Panel de estudio"
        >
          <Logo />
        </NavLink>
        <span className="hidden text-[11px] font-medium tracking-wide text-white/40 sm:inline">
          Análisis político independiente
        </span>
      </div>
    </header>
  );
}
