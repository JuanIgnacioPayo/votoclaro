import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../lib/DataContext';

const DEFAULT_ORDER = {
  'javier-milei': 1,
  'axel-kicillof': 2,
  'cristina-fernandez-de-kirchner': 3,
  'mauricio-macri': 4,
  'victoria-villarruel': 5,
  'patricia-bullrich': 6,
  'guillermo-moreno': 7,
  'juan-grabois': 8,
  'myriam-bregman': 9,
};

function getOrder(pol) {
  const explicit = Number(pol?.displayOrder);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  return DEFAULT_ORDER[pol?.id] ?? 99;
}

function getInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

/** Home ultra minimalista: grilla 3×3 limpia ordenada por centralidad institucional y electoral. */
export default function HomePage() {
  const { politicians, loading } = useData();

  const ordered = useMemo(() => {
    return [...(politicians ?? [])]
      .sort((a, b) => {
        const diff = getOrder(a) - getOrder(b);
        if (diff !== 0) return diff;
        return String(a?.name ?? '').localeCompare(String(b?.name ?? ''), 'es');
      })
      .slice(0, 9);
  }, [politicians]);

  return (
    <div className="mx-auto w-full max-w-4xl px-3 pb-14 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-6 text-center sm:mb-8">
        <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-2xl">
          Dirigentes
        </h1>
        <p className="mt-1 text-xs text-white/45 sm:text-sm">
          Tocá un perfil para ver posturas, audios y videos verificables.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.04]"
            />
          ))}
        </div>
      ) : ordered.length === 0 ? (
        <div className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center">
          <p className="text-sm font-bold text-white/80">Todavía no hay perfiles publicados</p>
          <p className="mt-1 text-xs text-white/45">
            Tocá el logo de VotoClaro arriba para cargar la grilla inicial desde el panel.
          </p>
        </div>
      ) : (
        <section
          aria-label="Grilla de dirigentes"
          className="grid grid-cols-3 gap-2.5 sm:gap-5"
        >
          {ordered.map((pol) => {
            const hasAnalysis = Boolean(
              (pol?.analysis?.axes ?? []).some((a) => a.clarity && a.clarity !== 'Sin datos'),
            );
            return (
              <Link
                key={pol.id}
                to={`/perfiles/${pol.id}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                {pol.photoUrl ? (
                  <img
                    src={pol.photoUrl}
                    alt={pol.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink-800 to-ink-950 text-xl font-black text-white/30 sm:text-3xl">
                    {getInitials(pol.name)}
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

                {hasAnalysis && (
                  <span
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                    title="Análisis verificado disponible"
                  />
                )}

                <div className="absolute inset-x-2 bottom-2 sm:inset-x-3.5 sm:bottom-3.5">
                  <p className="line-clamp-2 text-[11px] font-extrabold leading-tight text-white drop-shadow sm:text-sm">
                    {pol.name}
                  </p>
                  {pol.role && (
                    <p className="mt-0.5 hidden truncate text-[11px] font-medium text-white/65 sm:block">
                      {pol.role}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
