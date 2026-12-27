import { NavLink } from 'react-router-dom';
import { ExternalLink, PlaySquare } from 'lucide-react';
import Logo from './Logo';

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/channel/UCi-3CSw3LI26SmGVW7I6izg';

/** Cabecera ultra minimalista: Logo (lleva a /estudio) + subtítulo + acceso directo al canal de YouTube. */
export default function TopNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <div className="flex items-center gap-3">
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

        <a
          href={YOUTUBE_CHANNEL_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-white"
          title="Ver todos los videos en nuestro canal de YouTube"
        >
          <PlaySquare size={14} className="text-rose-400" />
          <span>YouTube</span>
          <ExternalLink size={11} className="opacity-65" />
        </a>
      </div>
    </header>
  );
}
