import { NavLink, useLocation } from 'react-router-dom';
import Logo from './Logo';
import { useData } from '../lib/DataContext';
import AdminQueueDrawer from './AdminQueueDrawer';

const SOCIAL_LINKS = [
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/channel/UCi-3CSw3LI26SmGVW7I6izg',
    cls: 'border-rose-500/30 bg-rose-500/10 text-rose-200 hover:border-rose-400/55 hover:bg-rose-500/20 hover:text-white',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current text-rose-400" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    ),
  },
  {
    id: 'x',
    label: 'X',
    href: 'https://x.com/Aquienvoto_ar',
    cls: 'border-white/15 bg-white/[0.05] text-white/85 hover:border-white/35 hover:bg-white/15 hover:text-white',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    href: 'https://www.tiktok.com/@aquienvoto_ar',
    cls: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200 hover:border-cyan-300/55 hover:bg-cyan-400/20 hover:text-white',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current text-cyan-300" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/aquienvoto/',
    cls: 'border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200 hover:border-fuchsia-400/55 hover:bg-fuchsia-500/20 hover:text-white',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current text-fuchsia-300" aria-hidden="true">
        <path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9 3.9 3.9 0 0 1-.9-1.4c-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1ZM12 0C8.7 0 8.3 0 7.1.1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.2 1.4A6 6 0 0 0 .6 4.1C.3 4.9.1 5.8.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.1 1.3.3 2.1.6 2.9.3.8.7 1.5 1.4 2.2.7.7 1.3 1.1 2.2 1.4.8.3 1.6.5 2.9.6 1.2.1 1.6.1 4.8.1s3.7 0 4.9-.1c1.3-.1 2.1-.3 2.9-.6.8-.3 1.5-.7 2.2-1.4.7-.7 1.1-1.3 1.4-2.2.3-.8.5-1.6.6-2.9.1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.1-1.3-.3-2.1-.6-2.9a6 6 0 0 0-1.4-2.2A6 6 0 0 0 19.9.6c-.8-.3-1.6-.5-2.9-.6C15.7 0 15.3 0 12 0Zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4Zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9Z" />
      </svg>
    ),
  },
];

/** Cabecera ultra minimalista: Logo (lleva a /estudio) + candidato activo en /perfiles/:id + accesos directos a redes. */
export default function TopNav() {
  const { pathname } = useLocation();
  const { politiciansById } = useData();
  const profileMatch = pathname.match(/^\/perfiles\/([^/]+)/);
  const activePolitician = profileMatch ? politiciansById?.[profileMatch[1]] : null;

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-5 lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <NavLink
            to="/estudio"
            className="shrink-0 transition hover:opacity-85"
            aria-label="Ir al panel de estudio"
            title="Panel de estudio"
          >
            <Logo />
          </NavLink>
          {activePolitician ? (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex min-w-0 items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 py-0.5 pl-1 pr-2.5 text-left transition hover:border-brand-400/55 hover:bg-brand-400/15"
              title="Volver arriba de la ficha"
            >
              {activePolitician.photoUrl && (
                <img
                  src={activePolitician.photoUrl}
                  alt={activePolitician.name}
                  className="h-5 w-5 shrink-0 rounded-full object-cover object-top"
                />
              )}
              <span className="truncate text-[11px] font-extrabold text-brand-100 sm:text-xs">
                {activePolitician.name}
              </span>
            </button>
          ) : (
            <span className="hidden truncate text-[11px] font-medium tracking-wide text-white/40 md:inline">
              Análisis político independiente
            </span>
          )}
        </div>

        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="Redes sociales">
          <AdminQueueDrawer />
          {SOCIAL_LINKS.map((s) => (
            <a
              key={s.id}
              href={s.href}
              target="_blank"
              rel="noreferrer noopener"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${s.cls}`}
              title={`Seguir en ${s.label}`}
              aria-label={`Seguir en ${s.label}`}
            >
              {s.icon}
              <span className="hidden sm:inline">{s.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
