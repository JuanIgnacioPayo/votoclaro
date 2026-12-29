import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, BookOpen, Clock, Search, Sparkles, X } from 'lucide-react';
import { FIGURE_ERAS, FIGURE_ROLES, HISTORICAL_FIGURES } from '../data/historicalFigures';
import { usePageMeta } from '../lib/usePageMeta';
import { useModalBackClose } from '../lib/useModalBackClose';

const ROLE_META = {
  politica: {
    label: 'Presidencias y Política',
    ring: '#38bdf8',
    badge: 'border-brand-400/35 bg-brand-400/15 text-brand-200',
    laneY: 96,
  },
  militar: {
    label: 'Militar y Defensa',
    ring: '#fbbf24',
    badge: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
    laneY: 204,
  },
  ideas: {
    label: 'Economía, Ciencia e Ideas',
    ring: '#34d399',
    badge: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200',
    laneY: 312,
  },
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
  const [hoveredFigure, setHoveredFigure] = useState(null);
  const [activeFigure, setActiveFigure] = useState(null);
  const mapScrollRef = useRef(null);

  useModalBackClose(Boolean(activeFigure), () => setActiveFigure(null));

  // Scroll horizontal con rueda del mouse al pasar el cursor por encima del mapa
  useEffect(() => {
    const el = mapScrollRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (el.scrollWidth <= el.clientWidth + 4) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const atLeft = el.scrollLeft <= 0 && e.deltaY < 0;
        const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 && e.deltaY > 0;
        if (!atLeft && !atRight) {
          e.preventDefault();
          el.scrollLeft += e.deltaY;
        }
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  usePageMeta({
    title: 'Mapa de Personajes de la Historia Argentina | A Quién Voto',
    description:
      'Mapa cronológico interactivo con caras clickeables de 30+ próceres, expresidentes y figuras históricas que moldearon la Argentina actual.',
    path: '/historia',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HISTORICAL_FIGURES.filter((f) => {
      if (eraFilter !== 'all' && f.era !== eraFilter) return false;
      if (roleFilter !== 'all' && f.roleType !== roleFilter) return false;
      if (!q) return true;
      const hay = `${f.name} ${f.role} ${f.years} ${f.summary} ${f.legacyToday}`.toLowerCase();
      return hay.includes(q);
    });
  }, [eraFilter, roleFilter, query]);

  // Geometría del mapa cronológico de caras (1808–2012) con anti-solapamiento por carril
  const W = 1280;
  const H = 396;
  const PAD_L = 136;
  const PAD_R = 44;
  const plotW = W - PAD_L - PAD_R;
  const MIN_YEAR = 1805;
  const MAX_YEAR = 2012;
  const mapX = (yr) => PAD_L + ((Math.max(MIN_YEAR, Math.min(MAX_YEAR, yr)) - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * plotW;

  const placedNodes = useMemo(() => {
    const byLane = { politica: [], militar: [], ideas: [] };
    const sorted = [...filtered].sort((a, b) => (a.peakYear || 1900) - (b.peakYear || 1900));

    return sorted.map((fig) => {
      const laneKey = ROLE_META[fig.roleType] ? fig.roleType : 'politica';
      const baseX = mapX(fig.peakYear || 1900);
      const baseY = ROLE_META[laneKey].laneY;

      // Evita encimar dos caras muy cercanas en años dentro del mismo carril
      const prev = byLane[laneKey];
      let x = baseX;
      let yOffset = 0;
      const nearby = prev.filter((p) => Math.abs(p.x - x) < 42);
      if (nearby.length > 0) {
        const offsets = [-28, 28, -44, 44];
        const used = new Set(nearby.map((p) => p.yOffset));
        yOffset = offsets.find((o) => !used.has(o)) ?? (nearby.length % 2 === 0 ? -28 : 28);
        if (nearby.some((p) => Math.abs(p.x - x) < 22 && p.yOffset === yOffset)) {
          x += 24;
        }
      }

      const node = { fig, x, y: baseY + yOffset, yOffset, laneKey };
      prev.push(node);
      return node;
    });
  }, [filtered]);

  const yearTicks = [1810, 1830, 1853, 1880, 1900, 1916, 1930, 1946, 1966, 1983, 2005];

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pb-16 pt-5 sm:px-5 sm:pt-7 lg:px-6">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>
      </div>

      {/* Hero + Buscador */}
      <section className="card relative overflow-hidden border-brand-400/20 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.02] to-amber-500/[0.05] p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-200">
            <BookOpen size={12} /> Archivo Histórico ({HISTORICAL_FIGURES.length} figuras)
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
            <Sparkles size={11} /> En expansión continua desde la VPS
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Mapa de Personajes de la Historia Argentina
        </h1>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-white/70 sm:text-sm">
          Próceres, expresidentes y figuras clave que moldearon la Argentina actual —<strong>para bien o para mal</strong>—. Pasá el cursor sobre cualquier cara para ver su nombre y años, o <strong>cliqueá sobre su rostro</strong> para leer su historia.
        </p>

        {/* Buscador y filtros */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar personaje (ej. San Martín, Mitre, Roca, Yrigoyen, Perón, Illia, Alfonsín, Seineldín...)"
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

        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setEraFilter('all')}
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
              eraFilter === 'all'
                ? 'border-white/30 bg-white/15 text-white'
                : 'border-white/10 bg-black/30 text-white/55 hover:text-white'
            }`}
          >
            Todas las épocas (1810–2010)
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

      {/* GRÁFICO INTERACTIVO EN LÍNEA DE TIEMPO CON LAS CARAS CLICKEABLES */}
      <section
        aria-label="Gráfico cronológico de personajes históricos"
        className="card mt-5 border-white/10 bg-ink-900/85 p-3.5 sm:p-5"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-300">
            Línea de tiempo interactiva (1810–2010) · Pasá el mouse o tocá una cara
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-white/60">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Presidencias y Política
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Militar y Defensa
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Economía, Ciencia e Ideas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#881337] bg-red-500" /> Gobierno de facto
            </span>
          </div>
        </div>

        {/* Barra de vista previa rápida al hacer hover */}
        <div className="mb-2.5 flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-black/35 px-3 py-1.5 text-xs">
          {hoveredFigure ? (
            <>
              <div className="flex min-w-0 items-center gap-2.5">
                {hoveredFigure.photoUrl && (
                  <img
                    src={hoveredFigure.photoUrl}
                    alt={hoveredFigure.name}
                    className="h-7 w-7 shrink-0 rounded-full border border-white/20 object-cover object-top"
                  />
                )}
                <div className="min-w-0">
                  <span className="font-extrabold text-white">{hoveredFigure.name}</span>
                  <span className="ml-2 font-bold text-brand-300">{hoveredFigure.years}</span>
                  <span className="ml-2 hidden text-white/60 sm:inline">· {hoveredFigure.role}</span>
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-bold text-brand-200">Clic para abrir ficha →</span>
            </>
          ) : (
            <span className="text-[11px] text-white/50">
              Pasá el cursor por encima de cualquier rostro para ver su nombre y época, o hacé clic para leer su resumen.
            </span>
          )}
        </div>

        {/* Mapa SVG panorámico scrolleable con rueda */}
        <div
          ref={mapScrollRef}
          className="dark-scroll overflow-x-auto overscroll-x-contain pb-2"
        >
          <div className="min-w-[960px]">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="block h-auto w-full select-none"
              role="img"
              aria-label="Mapa cronológico de personajes históricos de la Argentina"
            >
              <defs>
                {placedNodes.map(({ fig, x, y }) => {
                  const isHov = hoveredFigure?.id === fig.id;
                  const r = isHov ? 23 : 18;
                  return (
                    <clipPath key={`clip-${fig.id}`} id={`face-clip-${fig.id}`}>
                      <circle cx={x} cy={y} r={r - 2} />
                    </clipPath>
                  );
                })}
              </defs>

              {/* Carriles horizontales por categoría */}
              {Object.entries(ROLE_META).map(([key, meta]) => (
                <g key={key}>
                  <rect
                    x={PAD_L - 8}
                    y={meta.laneY - 48}
                    width={plotW + 20}
                    height={96}
                    rx="12"
                    fill="rgba(255,255,255,0.018)"
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <line
                    x1={PAD_L}
                    y1={meta.laneY}
                    x2={W - PAD_R}
                    y2={meta.laneY}
                    stroke={meta.ring}
                    strokeOpacity="0.16"
                    strokeDasharray="4 5"
                  />
                  <text
                    x={12}
                    y={meta.laneY + 4}
                    fill={meta.ring}
                    fontSize="10.5"
                    fontWeight="800"
                  >
                    {meta.label}
                  </text>
                </g>
              ))}

              {/* Marcas cronológicas en el eje X */}
              {yearTicks.map((yr) => {
                const x = mapX(yr);
                return (
                  <g key={yr}>
                    <line
                      x1={x}
                      y1={40}
                      x2={x}
                      y2={H - 28}
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="2 4"
                    />
                    <text
                      x={x}
                      y={H - 10}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.55)"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {yr}
                    </text>
                  </g>
                );
              })}

              {/* Caras clickeables (renderizamos la enfocada al final para que quede siempre arriba) */}
              {[...placedNodes]
                .sort((a, b) => (a.fig.id === hoveredFigure?.id ? 1 : b.fig.id === hoveredFigure?.id ? -1 : 0))
                .map(({ fig, x, y, laneKey }) => {
                  const meta = ROLE_META[laneKey];
                  const ringColor = fig.deFacto ? '#ef4444' : meta.ring;
                  const isHov = hoveredFigure?.id === fig.id;
                  const r = isHov ? 23 : 18;
                  const tipText = `${fig.name} (${fig.years})${fig.deFacto ? ' · De facto' : ''}`;
                  const tipW = Math.min(295, Math.max(130, tipText.length * 6.4 + 18));
                  const tipX = Math.max(PAD_L, Math.min(W - PAD_R - tipW, x - tipW / 2));
                  const tipY = y < 86 ? y + r + 8 : y - r - 30;

                  return (
                    <g
                      key={fig.id}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => setHoveredFigure(fig)}
                      onMouseLeave={() => setHoveredFigure((prev) => (prev?.id === fig.id ? null : prev))}
                      onFocus={() => setHoveredFigure(fig)}
                      onClick={() => setActiveFigure(fig)}
                      role="button"
                      tabIndex={0}
                      aria-label={`${fig.name} (${fig.years}): abrir resumen`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveFigure(fig);
                        }
                      }}
                    >
                      {/* Halo brillante al hacer hover */}
                      {isHov && (
                        <circle
                          cx={x}
                          cy={y}
                          r={r + 5}
                          fill={ringColor}
                          fillOpacity="0.24"
                        />
                      )}

                      {/* Círculo base y retrato */}
                      <circle
                        cx={x}
                        cy={y}
                        r={r}
                        fill="#0a0f1a"
                        stroke={isHov ? '#ffffff' : ringColor}
                        strokeWidth={isHov ? '2.6' : fig.deFacto ? '2.4' : fig.isPresident ? '2.2' : '1.5'}
                      />
                      {fig.photoUrl ? (
                        <image
                          href={fig.photoUrl}
                          x={x - (r - 2)}
                          y={y - (r - 2)}
                          width={(r - 2) * 2}
                          height={(r - 2) * 2}
                          preserveAspectRatio="xMidYMin slice"
                          clipPath={`url(#face-clip-${fig.id})`}
                        />
                      ) : (
                        <text
                          x={x}
                          y={y + 4}
                          textAnchor="middle"
                          fill="#e5e7eb"
                          fontSize="10"
                          fontWeight="800"
                        >
                          {getInitials(fig.name)}
                        </text>
                      )}

                      {/* Tooltip flotante con nombre y año al hacer hover */}
                      {isHov && (
                        <g pointerEvents="none">
                          <rect
                            x={tipX}
                            y={tipY}
                            width={tipW}
                            height={24}
                            rx="7"
                            fill="#05070d"
                            stroke={ringColor}
                            strokeWidth="1.4"
                          />
                          <text
                            x={tipX + tipW / 2}
                            y={tipY + 15.5}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="10.5"
                            fontWeight="800"
                          >
                            {tipText}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
            </svg>
          </div>
        </div>
      </section>

      {/* Grilla de tarjetas debajo para lectura rápida o móvil */}
      <section aria-label="Listado de personajes históricos" className="mt-6">
        {filtered.length === 0 ? (
          <div className="card p-8 text-center text-sm text-white/55">
            No encontramos personajes para ese filtro todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((fig) => {
              const roleMeta = ROLE_META[fig.roleType] || ROLE_META.politica;
              return (
                <button
                  key={fig.id}
                  type="button"
                  onClick={() => setActiveFigure(fig)}
                  className="card group flex flex-col justify-between p-3.5 text-left transition hover:-translate-y-0.5 hover:border-brand-400/45 hover:bg-white/[0.05]"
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
                          <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${
                            fig.deFacto
                              ? 'border-[#881337] bg-red-600/25 text-red-200'
                              : roleMeta.badge
                          }`}>
                            {fig.deFacto ? 'Gobierno de facto' : roleMeta.label}
                          </span>
                        </div>
                        <h2 className="mt-0.5 truncate text-sm font-extrabold text-white group-hover:text-brand-200">
                          {fig.name}
                        </h2>
                        <p className="truncate text-[11px] font-medium text-white/55">{fig.role}</p>
                      </div>
                    </div>

                    <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-white/75">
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
              <div className="flex items-center gap-3">
                {activeFigure.photoUrl && (
                  <img
                    src={activeFigure.photoUrl}
                    alt={activeFigure.name}
                    className="h-14 w-14 shrink-0 rounded-2xl border border-white/15 object-cover object-top"
                  />
                )}
                <div>
                  <span className="text-[11px] font-bold text-brand-300">{activeFigure.years}</span>
                  <h2 className="mt-0.5 text-xl font-extrabold text-white">{activeFigure.name}</h2>
                  <p className="text-xs font-medium text-white/60">{activeFigure.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveFigure(null)}
                aria-label="Cerrar"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/15 hover:text-white"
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
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] font-semibold text-white/45">
                  Fuente histórica: {activeFigure.source}
                </p>
                {activeFigure.gestionId && (
                  <Link
                    to={`/gestion/${activeFigure.gestionId}`}
                    onClick={() => setActiveFigure(null)}
                    className="inline-flex items-center gap-1 rounded-xl border border-brand-400/40 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-brand-400 hover:text-ink-950"
                  >
                    Ver análisis de su presidencia <ArrowUpRight size={13} />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
