import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, History, LineChart } from 'lucide-react';
import { PRESIDENTIAL_TIMELINE, TIMELINE_INDICATORS } from '../data/presidentialHistory';

/**
 * Gráfico interactivo en línea de tiempo (eje X: presidencias, eje Y: indicador seleccionable).
 * Al hacer clic sobre cualquier presidente o punto del gráfico, abre directamente su ficha `/gestion/:id`.
 */
export default function PresidentialTimelineChart({ activeGestionId = '' }) {
  const navigate = useNavigate();
  const [indicatorId, setIndicatorId] = useState('pobreza');
  const [hoveredId, setHoveredId] = useState(null);
  const hasSigloXX = PRESIDENTIAL_TIMELINE.some((p) => p.era === 'sigloXX');
  const [eraMode, setEraMode] = useState(() => {
    const active = PRESIDENTIAL_TIMELINE.find((p) => p.id === activeGestionId);
    if (active?.era === 'sigloXX') return 'sigloXX';
    if (active?.era === 'pre1983') return 'pre1983';
    return 'democracia';
  });

  useEffect(() => {
    const active = PRESIDENTIAL_TIMELINE.find((p) => p.id === activeGestionId);
    if (active?.era === 'sigloXX') setEraMode('sigloXX');
    else if (active?.era === 'pre1983') setEraMode('pre1983');
  }, [activeGestionId]);

  const indicator = TIMELINE_INDICATORS.find((i) => i.id === indicatorId) || TIMELINE_INDICATORS[0];

  const visibleTimeline =
    eraMode === 'sigloXX'
      ? PRESIDENTIAL_TIMELINE
      : eraMode === 'pre1983'
        ? PRESIDENTIAL_TIMELINE.filter((p) => p.era === 'pre1983' || p.era === 'democracia')
        : PRESIDENTIAL_TIMELINE.filter((p) => p.era === 'democracia');

  // Dimensiones SVG responsivas (se expande automáticamente al sumar presidencias desde 1900)
  const W = Math.max(900, visibleTimeline.length * 88);
  const H = 300;
  const PAD_L = 60;
  const PAD_R = 36;
  const PAD_T = 36;
  const PAD_B = 70;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const yMin = indicator.yMin ?? 0;
  const yMax = indicator.yMax ?? 100;

  const mapY = (val) => {
    if (indicator.logScale) {
      // Escala logarítmica suave: log10(val + 1) para ver bien de 0% a 3.079% sin aplastar 2003–2025
      const maxLog = Math.log10(yMax + 1);
      const vLog = Math.log10(Math.max(0, val) + 1);
      const ratio = Math.max(0, Math.min(1, vLog / maxLog));
      return PAD_T + plotH * (1 - ratio);
    }
    const clamped = Math.max(yMin, Math.min(yMax, val));
    const ratio = (clamped - yMin) / (yMax - yMin);
    return PAD_T + plotH * (1 - ratio);
  };

  const points = visibleTimeline.map((p, idx) => {
    const x = PAD_L + (idx / Math.max(1, visibleTimeline.length - 1)) * plotW;
    const datum = p[indicator.id];
    const hasValue = datum && typeof datum.value === 'number';
    const y = hasValue ? mapY(datum.value) : PAD_T + plotH;
    return {
      ...p,
      x,
      y,
      hasValue,
      datum: datum || { value: null, display: 's/d', note: 'Sin serie oficial comparable para este período.' },
    };
  });

  const validPoints = points.filter((pt) => pt.hasValue);
  const linePath = validPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const zeroY = yMin < 0 ? mapY(0) : PAD_T + plotH;
  const areaPath =
    validPoints.length > 1
      ? `${linePath} L ${validPoints[validPoints.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${validPoints[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
      : '';

  const gridTicks = indicator.ticks
    ? indicator.ticks
    : indicator.logScale
      ? [0, 10, 50, 200, 1000, 3000]
      : [0, Math.round(yMax * 0.25), Math.round(yMax * 0.5), Math.round(yMax * 0.75), yMax];

  const activePoint =
    points.find((p) => p.id === hoveredId) ||
    points.find((p) => p.id === activeGestionId) ||
    points[points.length - 2];

  const colWidth = Math.max(60, Math.floor(plotW / Math.max(1, points.length)));

  return (
    <div className="card overflow-hidden border-white/10 bg-ink-900/80 p-4 sm:p-5">
      {/* Cabecera + Selector de Período Histórico */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
            <LineChart size={12} /> Línea de tiempo presidencial (
            {eraMode === 'sigloXX' ? '1898–2027' : eraMode === 'pre1983' ? '1973–2027' : '1983–2027'})
          </p>
          <p className="mt-0.5 text-xs text-white/60">
            Cambiá el indicador del eje Y y <strong>cliqueá sobre cualquier presidente</strong> para abrir su ficha completa.
          </p>
        </div>

        {/* Toggle de extensión histórica */}
        <div className="inline-flex shrink-0 flex-wrap items-center rounded-xl border border-white/10 bg-black/35 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setEraMode('democracia')}
            className={`rounded-lg px-2.5 py-1 transition ${
              eraMode === 'democracia'
                ? 'bg-white/15 text-white'
                : 'text-white/55 hover:text-white'
            }`}
          >
            Democracia (1983–2027)
          </button>
          <button
            type="button"
            onClick={() => setEraMode('pre1983')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
              eraMode === 'pre1983'
                ? 'bg-brand-400/20 text-brand-200'
                : 'text-white/55 hover:text-white'
            }`}
          >
            <History size={11} /> 1973–2027
          </button>
          {hasSigloXX && (
            <button
              type="button"
              onClick={() => setEraMode('sigloXX')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                eraMode === 'sigloXX'
                  ? 'bg-brand-400/25 text-brand-200'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <History size={11} /> Desde 1900
            </button>
          )}
        </div>
      </div>

      {/* Selector de Indicador (Eje Y) */}
      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Indicador del eje Y">
        {TIMELINE_INDICATORS.map((ind) => {
          const selected = ind.id === indicator.id;
          return (
            <button
              key={ind.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setIndicatorId(ind.id)}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                selected
                  ? 'bg-brand-400 text-ink-950 shadow-sm'
                  : 'border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              {ind.label}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] text-white/45">{indicator.subtitle}</p>

      {/* Gráfico SVG interactivo */}
      <div className="mt-3 overflow-x-auto pb-1">
        <div style={{ minWidth: `${Math.max(660, visibleTimeline.length * 74)}px` }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full select-none"
            role="img"
            aria-label={`Evolución histórica de ${indicator.label} por presidencia`}
          >
            <defs>
              <linearGradient id={`grad-${indicator.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={indicator.color} stopOpacity="0.26" />
                <stop offset="100%" stopColor={indicator.color} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Líneas de grilla horizontales */}
            {gridTicks.map((tick) => {
              const y = mapY(tick);
              const isZero = tick === 0 && yMin < 0;
              return (
                <g key={tick}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={W - PAD_R}
                    y2={y}
                    stroke={isZero ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.07)'}
                    strokeDasharray={isZero ? undefined : '3 4'}
                  />
                  <text
                    x={PAD_L - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill="rgba(255,255,255,0.45)"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {indicator.unit === 'B' ? `$${tick}B` : `${tick}${indicator.unit}`}
                  </text>
                </g>
              );
            })}

            {/* Área y línea principal */}
            {areaPath && <path d={areaPath} fill={`url(#grad-${indicator.id})`} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={indicator.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Puntos y etiquetas cliqueables de cada presidente */}
            {points.map((pt) => {
              const isFocused = activePoint?.id === pt.id;
              const isCurrentPage = activeGestionId === pt.id;
              return (
                <g
                  key={pt.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(pt.id)}
                  onFocus={() => setHoveredId(pt.id)}
                  onClick={() => navigate(`/gestion/${pt.id}`)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Abrir gestión de ${pt.president} (${pt.period}): ${pt.datum.display}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/gestion/${pt.id}`);
                    }
                  }}
                >
                  {/* Columna invisible amplia para facilitar el clic/hover */}
                  <rect
                    x={pt.x - colWidth / 2}
                    y={PAD_T - 10}
                    width={colWidth}
                    height={plotH + PAD_B}
                    fill="transparent"
                  />

                  {/* Franja sutil si es gobierno de facto */}
                  {pt.deFacto && (
                    <rect
                      x={pt.x - colWidth / 2 + 4}
                      y={PAD_T}
                      width={colWidth - 8}
                      height={plotH}
                      rx="6"
                      fill="rgba(245,158,11,0.06)"
                    />
                  )}

                  {/* Línea vertical guía al enfocar */}
                  {isFocused && (
                    <line
                      x1={pt.x}
                      y1={PAD_T}
                      x2={pt.x}
                      y2={PAD_T + plotH}
                      stroke="rgba(255,255,255,0.2)"
                      strokeDasharray="2 3"
                    />
                  )}

                  {/* Punto */}
                  {pt.hasValue && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isFocused || isCurrentPage ? 7.5 : 5.5}
                      fill={pt.deFacto ? '#f59e0b' : indicator.color}
                      stroke="#05070d"
                      strokeWidth="2.5"
                    />
                  )}

                  {/* Valor numérico encima del punto */}
                  <text
                    x={pt.x}
                    y={Math.max(16, pt.y - 12)}
                    textAnchor="middle"
                    fill={isFocused ? '#ffffff' : 'rgba(255,255,255,0.82)'}
                    fontSize={isFocused ? '11.5' : '10'}
                    fontWeight="800"
                  >
                    {pt.datum.display}
                  </text>

                  {/* Nombre y período en eje X */}
                  <text
                    x={pt.x}
                    y={PAD_T + plotH + 22}
                    textAnchor="middle"
                    fill={
                      isFocused || isCurrentPage
                        ? '#7dd3fc'
                        : pt.deFacto
                          ? '#fcd34d'
                          : 'rgba(255,255,255,0.82)'
                    }
                    fontSize="10.5"
                    fontWeight="800"
                  >
                    {pt.shortName}
                  </text>
                  <text
                    x={pt.x}
                    y={PAD_T + plotH + 37}
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.45)"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    {pt.shortYear}
                  </text>
                  {pt.deFacto && (
                    <text
                      x={pt.x}
                      y={PAD_T + plotH + 50}
                      textAnchor="middle"
                      fill="rgba(251,191,36,0.75)"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      De facto
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Pie interactivo con detalle del presidente enfocado + botón directo */}
      {activePoint && (
        <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-white/[0.08] bg-black/35 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            {activePoint.photoUrl && (
              <img
                src={activePoint.photoUrl}
                alt={activePoint.president}
                className="h-10 w-10 shrink-0 rounded-xl border border-white/15 object-cover object-top"
              />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-white">
                  {activePoint.president} ({activePoint.period})
                </span>
                {activePoint.deFacto && (
                  <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    Gobierno de facto
                  </span>
                )}
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-extrabold text-ink-950"
                  style={{ backgroundColor: activePoint.deFacto ? '#f59e0b' : indicator.color }}
                >
                  {indicator.label}: {activePoint.datum.display}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-white/70">
                {activePoint.datum.note}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/gestion/${activePoint.id}`)}
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-brand-400/40 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-brand-400 hover:text-ink-950"
          >
            Abrir ficha <ArrowUpRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
