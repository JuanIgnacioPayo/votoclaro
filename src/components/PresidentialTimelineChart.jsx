import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, CloudLightning, History, LineChart } from 'lucide-react';
import {
  EXTERNAL_SHOCKS_BY_PERIOD,
  PRESIDENTIAL_TIMELINE,
  TIMELINE_INDICATORS,
} from '../data/presidentialHistory';
import { computeIndicatorRankMap } from './PresidentScorecardChart';

/**
 * Gráfico interactivo en línea de tiempo (eje X: presidencias, eje Y: indicador seleccionable).
 * Soporta series dobles (ej. Deuda Bruta vs. Neta y Reservas Brutas vs. Netas),
 * título grande con flechas Anterior/Siguiente y clic directo a `/gestion/:id`.
 */
export default function PresidentialTimelineChart({
  activeGestionId = '',
  selectedIndicatorId,
  onSelectIndicator,
}) {
  const navigate = useNavigate();
  const [localIndicatorIdx, setLocalIndicatorIdx] = useState(0);
  const controlledIdx =
    selectedIndicatorId != null
      ? TIMELINE_INDICATORS.findIndex((i) => i.id === selectedIndicatorId)
      : -1;
  const indicatorIdx = controlledIdx >= 0 ? controlledIdx : localIndicatorIdx;
  const setIndicatorIdx = (nextOrUpdater) => {
    const resolved =
      typeof nextOrUpdater === 'function' ? nextOrUpdater(indicatorIdx) : nextOrUpdater;
    const safeIdx = ((resolved % TIMELINE_INDICATORS.length) + TIMELINE_INDICATORS.length) % TIMELINE_INDICATORS.length;
    setLocalIndicatorIdx(safeIdx);
    if (typeof onSelectIndicator === 'function') {
      onSelectIndicator(TIMELINE_INDICATORS[safeIdx].id);
    }
  };
  const [hoveredId, setHoveredId] = useState(null);
  const [showShocks, setShowShocks] = useState(true);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 640px)').matches : false,
  );
  const chartScrollRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Permite scrollear horizontalmente el gráfico (ej. Desde 1900) solo pasando el cursor por arriba
  useEffect(() => {
    const el = chartScrollRef.current;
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

  const totalInd = TIMELINE_INDICATORS.length;
  const indicator = TIMELINE_INDICATORS[indicatorIdx] || TIMELINE_INDICATORS[0];
  const prevIndicator = TIMELINE_INDICATORS[(indicatorIdx - 1 + totalInd) % totalInd];
  const nextIndicator = TIMELINE_INDICATORS[(indicatorIdx + 1) % totalInd];

  const goPrev = () => setIndicatorIdx((i) => (i - 1 + totalInd) % totalInd);
  const goNext = () => setIndicatorIdx((i) => (i + 1) % totalInd);

  const visibleTimeline =
    eraMode === 'sigloXX'
      ? PRESIDENTIAL_TIMELINE
      : eraMode === 'pre1983'
        ? PRESIDENTIAL_TIMELINE.filter((p) => p.era === 'pre1983' || p.era === 'democracia')
        : PRESIDENTIAL_TIMELINE.filter((p) => p.era === 'democracia');

  // Dimensiones SVG responsivas:
  // En móvil (<=640px) compactamos el paso a ~42px por presidente para que entren 9–10 de golpe (el doble que antes)
  const W = isMobile
    ? Math.max(350, visibleTimeline.length * 42)
    : Math.max(1060, visibleTimeline.length * 108);
  const H = isMobile
    ? (showShocks ? 250 : 230)
    : (showShocks ? 320 : 295);
  const PAD_L = isMobile ? 36 : 56;
  const PAD_R = isMobile ? 16 : 30;
  const PAD_T = isMobile ? (showShocks ? 34 : 22) : (showShocks ? 52 : 32);
  const PAD_B = isMobile ? 64 : 66;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const yMin = indicator.yMin ?? 0;
  const yMax = indicator.yMax ?? 100;

  const mapY = (val) => {
    if (indicator.logScale) {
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
    const hasSecondary = datum && typeof datum.secondaryValue === 'number';
    const y = hasValue ? mapY(datum.value) : PAD_T + plotH;
    const y2 = hasSecondary ? mapY(datum.secondaryValue) : null;
    return {
      ...p,
      x,
      y,
      y2,
      hasValue,
      hasSecondary,
      datum: datum || { value: null, display: 's/d', note: 'Sin serie oficial homogénea para este período.' },
    };
  });

  const validPoints = points.filter((pt) => pt.hasValue);
  const validSecondaryPoints = points.filter((pt) => pt.hasSecondary);
  const rankMap = computeIndicatorRankMap(visibleTimeline, indicator);

  const NAME_TIER_SVG = {
    best: { bg: 'rgba(16,185,129,0.28)', stroke: '#fbbf24', strokeW: 1.7, text: '#d1fae5', line: '#34d399', dotStroke: '#fbbf24' },
    good: { bg: 'rgba(16,185,129,0.14)', stroke: '#10b981', strokeW: 1.1, text: '#6ee7b7', line: '#10b981', dotStroke: '#05070d' },
    mid: { bg: 'transparent', stroke: 'transparent', strokeW: 0, text: 'rgba(255,255,255,0.82)', line: '#38bdf8', dotStroke: '#05070d' },
    neutral: { bg: 'transparent', stroke: 'transparent', strokeW: 0, text: 'rgba(255,255,255,0.82)', line: indicator.color, dotStroke: '#05070d' },
    bad: { bg: 'rgba(244,63,94,0.14)', stroke: 'rgba(244,63,94,0.5)', strokeW: 1.1, text: '#fda4af', line: '#fb7185', dotStroke: '#05070d' },
    worst: { bg: 'rgba(220,38,38,0.34)', stroke: '#881337', strokeW: 2.0, text: '#fecaca', line: '#ef4444', dotStroke: '#881337' },
  };

  const getTierStyle = (id) => {
    const tier = rankMap[id]?.tier || (indicator.neutral ? 'neutral' : 'mid');
    return { tier, ...(NAME_TIER_SVG[tier] || NAME_TIER_SVG.mid) };
  };

  const linePath = validPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const secondaryLinePath = validSecondaryPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y2.toFixed(1)}`)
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

  const formatTick = (tick) => {
    if (indicator.unit === 'B') return `${tick < 0 ? '-' : ''}$${Math.abs(tick)}B`;
    if (indicator.unit === 'k') return `${tick > 0 ? '+' : ''}${tick}k`;
    return `${tick}${indicator.unit}`;
  };

  const activePoint =
    points.find((p) => p.id === hoveredId) ||
    points.find((p) => p.id === activeGestionId) ||
    validPoints[validPoints.length - 1] ||
    points[points.length - 1];

  const colWidth = Math.max(60, Math.floor(plotW / Math.max(1, points.length)));

  return (
    <div className="card snap-start scroll-mt-[68px] flex min-h-[calc(100svh-5.25rem)] flex-col justify-between overflow-hidden border-white/10 bg-ink-900/80 p-3.5 sm:p-5">
      {/* Fila superior: etiqueta de sección + selector de etapa histórica */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
          <LineChart size={13} /> Línea de tiempo presidencial (
          {eraMode === 'sigloXX' ? '1898–2027' : eraMode === 'pre1983' ? '1973–2027' : '1983–2027'})
          <span className="ml-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold text-white/60">
            {indicatorIdx + 1} / {totalInd}
          </span>
        </p>

        {/* Toggle de extensión histórica + contexto externo */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowShocks((v) => !v)}
            aria-pressed={showShocks}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
              showShocks
                ? 'border-violet-400/45 bg-violet-500/15 text-violet-200'
                : 'border-white/10 bg-black/30 text-white/50 hover:text-white'
            }`}
          >
            <CloudLightning size={12} /> Contexto externo
          </button>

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
      </div>

      {/* Título grande del tópico actual (limpio y centrado) */}
      <div className="mt-2.5 rounded-2xl border border-white/[0.08] bg-black/30 px-4 py-2.5 text-center sm:py-3">
        <div className="flex items-center justify-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: indicator.color }}
          />
          <h3 className="text-base font-extrabold tracking-tight text-white sm:text-xl md:text-2xl">
            {indicator.title || indicator.label}
          </h3>
        </div>
        <p className="mx-auto mt-0.5 max-w-3xl text-[11px] leading-snug text-white/60 sm:text-xs">
          {indicator.subtitle}
        </p>
      </div>

      {/* Acceso rápido por píldoras (complementario a las flechas) */}
      <div className="mt-3 flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Indicador del eje Y">
        {TIMELINE_INDICATORS.map((ind, idx) => {
          const selected = idx === indicatorIdx;
          return (
            <button
              key={ind.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setIndicatorIdx(idx)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                selected
                  ? 'bg-brand-400 text-ink-950 shadow-sm'
                  : 'border border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/10 hover:text-white'
              }`}
            >
              {ind.label}
            </button>
          );
        })}
      </div>

      {/* Leyenda doble cuando el indicador muestra 2 series simultáneas (ej. Bruta vs. Neta) */}
      {indicator.secondaryLabel && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5 text-white/85">
            <span className="inline-block h-0.5 w-5 rounded-full" style={{ backgroundColor: indicator.color }} />
            {indicator.primaryLabel || indicator.label}
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/85">
            <span
              className="inline-block h-0.5 w-5 border-t-2 border-dashed"
              style={{ borderColor: indicator.secondaryColor || '#f472b6' }}
            />
            {indicator.secondaryLabel}
          </span>
        </div>
      )}

      {/* Gráfico SVG a 100% ancho flanqueado por las 2 flechas a la altura del gráfico */}
      <div className="mt-2 flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={goPrev}
          aria-label={`Indicador anterior: ${prevIndicator.label}`}
          title={`Anterior: ${prevIndicator.label}`}
          className="hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white shadow-lg transition hover:scale-105 hover:border-brand-400/60 hover:bg-brand-400/20 hover:text-brand-200 active:scale-95 md:grid"
        >
          <ChevronLeft size={22} />
        </button>

        <div
          ref={chartScrollRef}
          className="dark-scroll min-w-0 flex-1 overflow-x-auto overscroll-x-contain pb-1"
        >
          <div
            className="w-full"
            style={{
              minWidth: isMobile
                ? `${Math.max(340, visibleTimeline.length * 40)}px`
                : `${Math.max(660, visibleTimeline.length * 76)}px`,
            }}
          >
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="block h-auto w-full select-none"
              role="img"
            aria-label={`Evolución histórica de ${indicator.title || indicator.label} por presidencia`}
          >
            <defs>
              <linearGradient id={`grad-${indicator.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={indicator.neutral ? indicator.color : '#38bdf8'} stopOpacity="0.16" />
                <stop offset="100%" stopColor={indicator.neutral ? indicator.color : '#38bdf8'} stopOpacity="0.01" />
              </linearGradient>
              {!indicator.neutral &&
                validPoints.slice(0, -1).map((pt, i) => {
                  const next = validPoints[i + 1];
                  const c1 = getTierStyle(pt.id).line;
                  const c2 = getTierStyle(next.id).line;
                  return (
                    <linearGradient
                      key={`seg-grad-${pt.id}-${next.id}`}
                      id={`seg-${indicator.id}-${i}`}
                      gradientUnits="userSpaceOnUse"
                      x1={pt.x}
                      y1={pt.y}
                      x2={next.x}
                      y2={next.y}
                    >
                      <stop offset="0%" stopColor={c1} />
                      <stop offset="100%" stopColor={c2} />
                    </linearGradient>
                  );
                })}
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
                    stroke={isZero ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.07)'}
                    strokeWidth={isZero ? '1.3' : '1'}
                    strokeDasharray={isZero ? undefined : '3 4'}
                  />
                  <text
                    x={PAD_L - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill={isZero ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)'}
                    fontSize="10"
                    fontWeight="600"
                  >
                    {formatTick(tick)}
                  </text>
                </g>
              );
            })}

            {/* Área y línea principal (coloreada por tramo según calidad, o color temático si es indicador neutro) */}
            {areaPath && <path d={areaPath} fill={`url(#grad-${indicator.id})`} />}
            {indicator.neutral ? (
              linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke={indicator.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )
            ) : (
              validPoints.slice(0, -1).map((pt, i) => {
                const next = validPoints[i + 1];
                return (
                  <line
                    key={`seg-${pt.id}-${next.id}`}
                    x1={pt.x}
                    y1={pt.y}
                    x2={next.x}
                    y2={next.y}
                    stroke={`url(#seg-${indicator.id}-${i})`}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                );
              })
            )}

            {/* Segunda línea simultánea (ej. Deuda Neta o Reservas Netas) */}
            {secondaryLinePath && (
              <path
                d={secondaryLinePath}
                fill="none"
                stroke={indicator.secondaryColor || '#f472b6'}
                strokeWidth="2.6"
                strokeDasharray="6 4"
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
                  className="cursor-pointer focus:outline-none"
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

                  {/* Etiqueta superior de acontecimiento externo (ajeno al presidente) */}
                  {showShocks && EXTERNAL_SHOCKS_BY_PERIOD[pt.id] && (() => {
                    const shock = EXTERNAL_SHOCKS_BY_PERIOD[pt.id];
                    const isTailwind = shock.direction === 'tailwind';
                    const isMixed = shock.direction === 'mixed';
                    const icon = isTailwind ? '☀' : '⚡';
                    const fill = isTailwind
                      ? 'rgba(45,212,191,0.16)'
                      : isMixed
                        ? 'rgba(251,191,36,0.14)'
                        : 'rgba(167,139,250,0.18)';
                    const stroke = isTailwind
                      ? 'rgba(45,212,191,0.5)'
                      : isMixed
                        ? 'rgba(251,191,36,0.45)'
                        : 'rgba(167,139,250,0.55)';
                    const textColor = isTailwind ? '#5eead4' : isMixed ? '#fde68a' : '#ddd6fe';

                    if (isMobile) {
                      return (
                        <g>
                          <circle cx={pt.x} cy={13} r="8" fill={fill} stroke={stroke} strokeWidth="1" />
                          <text x={pt.x} y={16.5} textAnchor="middle" fill={textColor} fontSize="8.5" fontWeight="700">
                            {icon}
                          </text>
                        </g>
                      );
                    }

                    const tagText = `${icon} ${shock.shortLabel}`;
                    const tagW = Math.min(colWidth - 2, Math.max(58, tagText.length * 5.2 + 10));
                    return (
                      <g>
                        <line
                          x1={pt.x}
                          y1={24}
                          x2={pt.x}
                          y2={PAD_T}
                          stroke={stroke}
                          strokeDasharray="2 2"
                          strokeWidth="1"
                        />
                        <rect
                          x={pt.x - tagW / 2}
                          y={6}
                          width={tagW}
                          height={18}
                          rx="6"
                          fill={fill}
                          stroke={stroke}
                          strokeWidth="1"
                        />
                        <text
                          x={pt.x}
                          y={18}
                          textAnchor="middle"
                          fill={textColor}
                          fontSize="8.3"
                          fontWeight="700"
                        >
                          {tagText.length > 17 ? `${tagText.slice(0, 16)}…` : tagText}
                        </text>
                      </g>
                    );
                  })()}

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

                  {/* Punto secundario (Neta) */}
                  {pt.hasSecondary && (
                    <>
                      <circle
                        cx={pt.x}
                        cy={pt.y2}
                        r={isFocused || isCurrentPage ? 6 : 4.5}
                        fill={indicator.secondaryColor || '#f472b6'}
                        stroke="#05070d"
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y={Math.min(PAD_T + plotH - 4, pt.y2 + 15)}
                        textAnchor="middle"
                        fill={indicator.secondaryColor || '#f472b6'}
                        fontSize={isFocused ? '10' : '9'}
                        fontWeight="800"
                      >
                        {pt.datum.secondaryDisplay || `${pt.datum.secondaryValue}${indicator.unit}`}
                      </text>
                    </>
                  )}

                  {/* Punto principal (coloreado según desempeño en el índice) */}
                  {pt.hasValue && (() => {
                    const ts = getTierStyle(pt.id);
                    return (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFocused || isCurrentPage ? 7.5 : 5.5}
                        fill={pt.deFacto && indicator.neutral ? '#f59e0b' : ts.line}
                        stroke={ts.dotStroke}
                        strokeWidth={ts.tier === 'best' || ts.tier === 'worst' ? '2.6' : '2.2'}
                      />
                    );
                  })()}

                  {/* Valor numérico encima del punto principal */}
                  <text
                    x={pt.x}
                    y={pt.hasValue ? Math.max(isMobile ? 28 : 16, pt.y - (isMobile ? 9 : 12)) : PAD_T + plotH - 8}
                    textAnchor="middle"
                    fill={
                      !pt.hasValue
                        ? 'rgba(255,255,255,0.28)'
                        : isFocused
                          ? '#ffffff'
                          : 'rgba(255,255,255,0.85)'
                    }
                    fontSize={isMobile ? (isFocused ? '8.5' : '7.6') : (!pt.hasValue ? '9' : isFocused ? '11.5' : '10')}
                    fontWeight="800"
                  >
                    {isMobile ? pt.datum.display.replace(' emp.', '').replace(' est.', '').replace('US$ ', '$') : pt.datum.display}
                  </text>

                  {/* Nombre coloreado según desempeño en el índice + período en eje X */}
                  {(() => {
                    const badgeStyle = getTierStyle(pt.id);
                    const tier = badgeStyle.tier;
                    const compactName = isMobile
                      ? pt.shortName
                          .replace('A. Fernández', 'Alberto')
                          .replace('Cristina K.', 'Cristina')
                          .replace('N. Kirchner', 'Néstor')
                          .replace('De la Rúa', 'De la Rúa')
                          .slice(0, 9)
                      : pt.shortName;
                    const labelText = tier === 'best' ? `★${isMobile ? '' : ' '}${compactName}` : compactName;

                    if (isMobile) {
                      const baseY = PAD_T + plotH + 16;
                      return (
                        <g transform={`translate(${pt.x}, ${baseY}) rotate(-38)`}>
                          {tier !== 'mid' && tier !== 'neutral' && (
                            <rect
                              x={-36}
                              y={-9}
                              width={40}
                              height={13}
                              rx="4"
                              fill={badgeStyle.bg}
                              stroke={badgeStyle.stroke}
                              strokeWidth={badgeStyle.strokeW}
                            />
                          )}
                          <text
                            x={0}
                            y={0}
                            textAnchor="end"
                            fill={
                              isCurrentPage && (tier === 'mid' || tier === 'neutral')
                                ? '#7dd3fc'
                                : badgeStyle.text
                            }
                            fontSize="8"
                            fontWeight="800"
                          >
                            {labelText}
                          </text>
                        </g>
                      );
                    }

                    const pillW = Math.max(54, Math.min(colWidth - 4, labelText.length * 6.3 + 14));
                    return (
                      <>
                        {tier !== 'mid' && tier !== 'neutral' && (
                          <rect
                            x={pt.x - pillW / 2}
                            y={PAD_T + plotH + 9}
                            width={pillW}
                            height={18}
                            rx="6"
                            fill={badgeStyle.bg}
                            stroke={badgeStyle.stroke}
                            strokeWidth={badgeStyle.strokeW}
                          />
                        )}
                        <text
                          x={pt.x}
                          y={PAD_T + plotH + 21.5}
                          textAnchor="middle"
                          fill={
                            isCurrentPage && (tier === 'mid' || tier === 'neutral')
                              ? '#7dd3fc'
                              : badgeStyle.text
                          }
                          fontSize="10"
                          fontWeight="800"
                        >
                          {labelText}
                        </text>
                      </>
                    );
                  })()}
                  {!isMobile && (
                    <text
                      x={pt.x}
                      y={PAD_T + plotH + 39}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.45)"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      {pt.shortYear}
                    </text>
                  )}
                  {!isMobile && pt.deFacto && (
                    <text
                      x={pt.x}
                      y={PAD_T + plotH + 52}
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

        <button
          type="button"
          onClick={goNext}
          aria-label={`Siguiente indicador: ${nextIndicator.label}`}
          title={`Siguiente: ${nextIndicator.label}`}
          className="hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-brand-400/60 bg-brand-400 text-ink-950 shadow-[0_0_20px_rgba(56,189,248,0.35)] transition hover:scale-105 hover:bg-brand-300 active:scale-95 md:grid"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      {/* Flechas móviles (50/50) justo debajo del gráfico */}
      <div className="mt-2 grid grid-cols-2 gap-2 md:hidden">
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white active:scale-95"
        >
          <ChevronLeft size={16} />
          <span className="truncate">{prevIndicator.label}</span>
        </button>
        <button
          type="button"
          onClick={goNext}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-brand-400/50 bg-brand-400 text-ink-950 px-3 py-2 text-xs font-bold active:scale-95"
        >
          <span className="truncate">{nextIndicator.label}</span>
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Leyenda del código de colores en línea y nombres */}
      {indicator.neutral ? (
        <p className="mt-2 text-center text-[10px] font-semibold text-white/50">
          Indicador estructural descriptivo: el tamaño del gasto público no se califica automáticamente como bueno o malo (ver <strong>Resultado fiscal</strong> para equilibrio o déficit).
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[10px] font-bold text-white/55">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded border-2 border-amber-300 bg-emerald-500/40" /> ★ Mejor
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded border border-emerald-400 bg-emerald-400/20" /> Mejores
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded bg-sky-400/70" /> Intermedio
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded border border-rose-400/60 bg-rose-500/20" /> En deuda
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded border-2 border-[#881337] bg-red-600/40" /> Peor (borde bordó)
          </span>
        </div>
      )}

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
                {(() => {
                  const activeTier = getTierStyle(activePoint.id).tier;
                  const pillClasses =
                    activeTier === 'best'
                      ? 'border border-amber-300/80 bg-emerald-500/25 text-emerald-100'
                      : activeTier === 'good'
                        ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : activeTier === 'bad'
                          ? 'border border-rose-400/60 bg-rose-500/25 text-rose-100'
                          : activeTier === 'worst'
                            ? 'border-2 border-[#881337] bg-red-600/35 text-red-100'
                            : activeTier === 'neutral'
                              ? 'border border-orange-400/45 bg-orange-500/20 text-orange-200'
                              : 'border border-sky-400/45 bg-sky-500/20 text-sky-100';
                  return (
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${pillClasses}`}>
                      {activeTier === 'best' ? '★ ' : ''}
                      {indicator.primaryLabel || indicator.label}: {activePoint.datum.display}
                    </span>
                  );
                })()}
                {activePoint.hasSecondary && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                      indicator.id === 'reservas' && activePoint.datum.secondaryValue < 0
                        ? 'border-rose-400/60 bg-rose-500/25 text-rose-100'
                        : 'border-white/20 bg-white/10 text-white/85'
                    }`}
                  >
                    {activePoint.datum.secondaryDisplay || `${activePoint.datum.secondaryValue}${indicator.unit}`}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-snug text-white/70">
                {activePoint.datum.note}
              </p>
              {showShocks && EXTERNAL_SHOCKS_BY_PERIOD[activePoint.id] && (
                <p className="mt-1.5 inline-flex items-start gap-1.5 rounded-lg border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-[11px] leading-snug text-violet-100">
                  <CloudLightning size={13} className="mt-0.5 shrink-0 text-violet-300" />
                  <span>
                    <strong className="font-bold text-violet-200">Contexto externo:</strong>{' '}
                    {EXTERNAL_SHOCKS_BY_PERIOD[activePoint.id].detail}
                  </span>
                </p>
              )}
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
