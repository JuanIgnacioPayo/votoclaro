import { Link } from 'react-router-dom';
import { Calendar, Eye, Heart, ShieldCheck } from 'lucide-react';
import Logo from './Logo';
import { useSiteStats } from '../lib/SiteStatsContext';

const nf = new Intl.NumberFormat('es-AR');

export default function SiteFooter() {
  const { visits, launchedLabel, loading, isExcluded } = useSiteStats();
  const formattedVisits = typeof visits === 'number' ? nf.format(visits) : loading ? '…' : '—';

  return (
    <footer className="mt-auto border-t border-white/[0.07] bg-ink-950/90 pb-10 pt-8">
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6">
        {/* Bloque destacado de independencia */}
        <div className="card relative overflow-hidden border-brand-400/20 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.03] to-violet-500/[0.07] p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
                  <Heart size={12} className="fill-brand-300/40 text-brand-300" />
                  Proyecto 100% independiente
                </span>
                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-white/75">
                  Sin baits, sin fakes, sin mentiras ni manipulaciones
                </span>
              </div>
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                Sin financiamiento, sin pauta y sin ningún organismo detrás.
              </h2>
              <p className="text-xs leading-relaxed text-white/70 sm:text-sm">
                Esta página no está financiada por ningún organismo, partido político ni empresa, y nadie pone plata para
                que esté en producción. Es un proyecto independiente hecho a pulmón por una persona que quiere al país.
              </p>
            </div>

            {/* Datos transparentes: inicio de actividades + visitas */}
            <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[340px]">
              <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
                  <Calendar size={12} className="text-brand-300" />
                  Inicio de actividades
                </p>
                <p className="mt-1.5 text-sm font-extrabold text-white">{launchedLabel}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
                  <Eye size={12} className="text-emerald-300" />
                  Visitas
                </p>
                <p className="mt-1.5 text-sm font-extrabold tabular-nums text-white">{formattedVisits}</p>
                {isExcluded && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-amber-300/90">
                    <ShieldCheck size={10} /> Tu visita no se cuenta
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Pie compacto con logo y links */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-5 text-xs text-white/45 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden h-4 w-px bg-white/10 sm:block" />
            <span>Información política verificable desde fuentes públicas.</span>
          </div>

          <nav className="flex flex-wrap items-center gap-4 font-semibold" aria-label="Enlaces del pie">
            <Link to="/" className="transition hover:text-white">
              Inicio
            </Link>
            <Link to="/videos" className="transition hover:text-white">
              Videos
            </Link>
            <Link to="/perfiles" className="transition hover:text-white">
              Candidatos
            </Link>
            <Link to="/metodologia" className="transition hover:text-white">
              Cómo funciona
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
