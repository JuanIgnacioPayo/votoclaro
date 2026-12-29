import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Clock, Search, Sparkles, X } from 'lucide-react';
import { FIGURE_ERAS, FIGURE_ROLES, HISTORICAL_FIGURES } from '../data/historicalFigures';
import { usePageMeta } from '../lib/usePageMeta';
import { useModalBackClose } from '../lib/useModalBackClose';

const ROLE_BADGE = {
  militar: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
  politica: 'border-brand-400/35 bg-brand-400/15 text-brand-200',
  ideas: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200',
};

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

export default function HistoricalFiguresPage() {
  const navigate = useNavigate();
  const [eraFilter, setEraFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [activeFigure, setActiveFigure] = useState(null);

  useModalBackClose(Boolean(activeFigure), () => setActiveFigure(null));

  usePageMeta({
    title: 'Mapa de Personajes de la Historia Argentina | A Quién Voto',
    description:
      'Figuras históricas políticas, militares, económicas y culturales que moldearon la Argentina actual — para bien o para mal — con resúmenes verificables.',
    path: '/historia',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HISTORICAL_FIGURES.filter((f) => {
      if (eraFilter !== 'all' && f.era !== eraFilter) return false;
      if (roleFilter !== 'all' && f.roleType !== roleFilter) return false;
      if (!q) return true;
      const hay = `${f.name} ${f.role} ${f.summary} ${f.legacyToday}`.toLowerCase();
      return hay.includes(q);
    });
  }, [eraFilter, roleFilter, query]);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>
      </div>

      {/* Hero */}
      <section className="card relative overflow-hidden border-brand-400/20 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.02] to-amber-500/[0.05] p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-200">
            <BookOpen size={12} /> Archivo Histórico Complementario
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
            <Sparkles size={11} /> Sección en expansión continua
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Mapa de Personajes de la Historia Argentina
        </h1>
        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-white/70 sm:text-sm">
          Además de los dirigentes contemporáneos y los presidentes, la Argentina de hoy se explica por figuras militares, políticas, económicas y científicas que marcaron el país <strong>para bien o para mal</strong>. Este archivo liviano se va ampliando paulatinamente con resúmenes verificables.
        </p>

        {/* Buscador y filtros */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar personaje (ej. San Martín, Brown, Seineldín, Alberdi, Evita...)"
              className="input pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                roleFilter === 'all'
                  ? 'border-brand-400/60 bg-brand-400 text-ink-950'
                  : 'border-white/10 bg-white/[0.04] text-white/70 hover:text-white'
              }`}
            >
              Todos ({HISTORICAL_FIGURES.length})
            </button>
            {FIGURE_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoleFilter(r.id)}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  roleFilter === r.id
                    ? 'border-brand-400/60 bg-brand-400 text-ink-950'
                    : 'border-white/10 bg-white/[0.04] text-white/70 hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filtro por época */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setEraFilter('all')}
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
              eraFilter === 'all'
                ? 'border-white/30 bg-white/15 text-white'
                : 'border-white/10 bg-black/30 text-white/55 hover:text-white'
            }`}
          >
            Todas las épocas
          </button>
          {FIGURE_ERAS.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setEraFilter(e.id)}
              className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                eraFilter === e.id
                  ? 'border-brand-400/45 bg-brand-400/20 text-brand-100'
                  : 'border-white/10 bg-black/30 text-white/55 hover:text-white'
              }`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </section>

      {/* Grilla de personajes históricos */}
      <section aria-label="Listado de personajes históricos" className="mt-6">
        {filtered.length === 0 ? (
          <div className="card p-8 text-center text-sm text-white/55">
            No encontramos personajes para ese filtro todavía. Este archivo sigue creciendo desde la VPS.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((fig) => {
              const roleMeta = FIGURE_ROLES.find((r) => r.id === fig.roleType);
              return (
                <button
                  key={fig.id}
                  type="button"
                  onClick={() => setActiveFigure(fig)}
                  className="card group flex flex-col justify-between p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-400/45 hover:bg-white/[0.05]"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/15 bg-ink-800 text-sm font-black text-brand-200">
                        {fig.photoUrl ? (
                          <img
                            src={fig.photoUrl}
                            alt={fig.name}
                            loading="lazy"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          getInitials(fig.name)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white/50">
                            <Clock size={10} /> {fig.years}
                          </span>
                          {roleMeta && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${
                                ROLE_BADGE[fig.roleType] || 'border-white/15 bg-white/5 text-white/70'
                              }`}
                            >
                              {roleMeta.label}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-0.5 truncate text-sm font-extrabold text-white group-hover:text-brand-200">
                          {fig.name}
                        </h2>
                        <p className="truncate text-[11px] font-medium text-white/55">{fig.role}</p>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-white/75">
                      {fig.summary}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[10px] font-bold text-brand-300">
                    <span className="truncate text-white/40">{fig.source}</span>
                    <span className="shrink-0 pl-2">Leer más →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de detalle liviano */}
      {activeFigure && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveFigure(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeFigure.name}
        >
          <div
            className="card w-full max-w-xl border-white/15 bg-ink-950 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-brand-300">{activeFigure.years}</span>
                <h2 className="mt-0.5 text-xl font-extrabold text-white">{activeFigure.name}</h2>
                <p className="text-xs font-medium text-white/60">{activeFigure.role}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveFigure(null)}
                aria-label="Cerrar"
                className="grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/15 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-white/80 sm:text-sm">
              <p>{activeFigure.summary}</p>
              {activeFigure.legacyToday && (
                <div className="rounded-xl border border-brand-400/25 bg-brand-400/[0.06] p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
                    Por qué importa en la Argentina de hoy
                  </p>
                  <p className="mt-1 text-xs text-white/85">{activeFigure.legacyToday}</p>
                </div>
              )}
              <p className="text-[11px] font-semibold text-white/45">
                Fuente histórica: {activeFigure.source}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
