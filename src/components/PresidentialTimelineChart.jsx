import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, LineChart } from 'lucide-react';
import { PRESIDENTIAL_TIMELINE, TIMELINE_INDICATORS } from '../data/presidentialHistory';

/**
 * Gráfico interactivo en línea de tiempo (eje X: presidencias 1983–2027, eje Y: indicador seleccionable).
 * Al hacer clic sobre cualquier presidente o punto del gráfico, abre directamente su ficha `/gestion/:id`.
 */
export default function PresidentialTimelineChart({ activeGestionId = '' }) {
  const navigate = useNavigate();
  const [indicatorId, setIndicatorId] = useState('pobreza');
  const [hoveredId, setHoveredId] = useState(null);

  const indicator = TIMELINE_INDICATORS.find((i) => i.id === indicatorId) || TIMELINE_INDICATORS[0];

  // Dimensiones SVG responsivas
  const W = 900;
  const H = 290;
  const PAD_L = 56;
  const PAD_R = 34;
  const PAD_T = 34;
  const PAD_B = 64;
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

  const points = PRESIDENTIAL_TIMELINE.map((p, idx) => {
    const x = PAD_L + (idx / Math.max(1, PRESIDENTIAL_TIMELINE.length - 1)) * plotW;
    const datum = p[indicator.id] || { value: 0, display: '—', note: '' };
    const y = mapY(datum.value);
    return { ...p, x, y, datum };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`;

  const gridTicks = indicator.logScale
    ? [0, 10, 50, 200, 1000, 3000]
    : indicator.yMin < 0
      ? [-20, -10, 0, 10, 20, 30, 40]
      : [0, Math.round(yMax * 0.25), Math.round(yMax * 0.5), Math.round(yMax * 0.75), yMax];

  const activePoint =
    points.find((p) => p.id === hoveredId) ||
    points.find((p) => p.id === activeGestionId) ||
    points[points.length - 2]; // Alberto Fernández / último cerrado por defecto para invitar a explorar

  return (
    <div className="card overflow-hidden border-white/10 bg-ink-900/80 p-4 sm:p-5">
      {/* Cabecera + Selector de Indicador (Eje Y) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
            <LineChart size={12} /> Línea de tiempo democrática (1983–2027)
          </p>
          <p className="mt-0.5 text-xs text-white/60">
            Cambiá el indicador del eje Y y <strong>cliqueá sobre cualquier presidente</strong> para abrir su ficha completa.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Indicador del eje Y">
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
      </div>

      <p className="mt-2.5 text-[11px] text-white/45">{indicator.subtitle}</p>

      {/* Gráfico SVG interactivo */}
      <div className="mt-3 overflow-x-auto pb-1">
        <div className="min-w-[660px]">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full select-none"
            role="img"
            aria-label={`Evolución histórica de ${indicator.label} por presidencia (1983–2027)`}
          >
            <defs>
              <linearGradient id={`grad-${indicator.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={indicator.color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={indicator.color} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Líneas de grilla horizontales */}
            {gridTicks.map((tick) => {
              const y = mapY(tick);
              const isZero = tick === 0 && indicator.yMin < 0;
              return (
                <g key={tick}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={W - PAD_R}
                    y2={y}
                    stroke={isZero ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.07)'}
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
                    {tick}
                    {indicator.unit}
                  </text>
                </g>
              );
            })}

            {/* Área y línea principal */}
            <path d={areaPath} fill={`url(#grad-${indicator.id})`} />
            <path
              d={linePath}
              fill="none"
              stroke={indicator.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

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
                    x={pt.x - 42}
                    y={PAD_T - 10}
                    width={84}
                    height={plotH + PAD_B}
                    fill="transparent"
                  />

                  {/* Línea vertical guía al enfocar */}
                  {isFocused && (
                    <line
                      x1={pt.x}
                      y1={PAD_T}
                      x2={pt.x}
                      y2={PAD_T + plotH}
                      stroke="rgba(255,255,255,0.18)"
                      strokeDasharray="2 3"
                    />
                  )}

                  {/* Punto */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isFocused || isCurrentPage ? 7.5 : 5.5}
                    fill={indicator.color}
                    stroke="#05070d"
                    strokeWidth="2.5"
                  />

                  {/* Valor numérico encima del punto */}
                  <text
                    x={pt.x}
                    y={Math.max(16, pt.y - 12)}
                    textAnchor="middle"
                    fill={isFocused ? '#ffffff' : 'rgba(255,255,255,0.82)'}
                    fontSize={isFocused ? '11.5' : '10.5'}
                    fontWeight="800"
                  >
                    {pt.datum.display}
                  </text>

                  {/* Nombre y período en eje X */}
                  <text
                    x={pt.x}
                    y={PAD_T + plotH + 22}
                    textAnchor="middle"
                    fill={isFocused || isCurrentPage ? '#7dd3fc' : 'rgba(255,255,255,0.82)'}
                    fontSize="11"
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
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Tarjeta de detalle del presidente enfocado + botón directo */}
      {activePoint && (
        <div className="mt-2 flex flex-col items-start justify-between gap-2.5 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-white">
                {activePoint.president} ({activePoint.period})
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold text-white/70">
                {activePoint.party}
              </span>
              <span className="font-extrabold" style={{ color: indicator.color }}>
                {indicator.label}: {activePoint.datum.display}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-white/65">{activePoint.datum.note}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/gestion/${activePoint.id}`)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-brand-400/35 bg-brand-400/15 px-3 py-1.5 text-[11px] font-extrabold text-brand-200 transition hover:bg-brand-400 hover:text-ink-950"
          >
            Abrir ficha <ArrowUpRight size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
