import { useMemo, useState } from 'react';
import { AlertOctagon, Award, Compass } from 'lucide-react';
import {
  CloudLightning,
} from 'lucide-react';
import {
  EXTERNAL_SHOCKS_BY_PERIOD,
  PRESIDENTIAL_TIMELINE,
  TIMELINE_INDICATORS,
} from '../data/presidentialHistory';

/**
 * Calcula el ranking y el nivel de calidad (mejor/bueno/intermedio/malo/peor/neutral)
 * de un valor frente a todas las presidencias comparables en un indicador.
 */
export function computeIndicatorRankMap(points, indicator) {
  const valid = points.filter((p) => p && p[indicator.id] && typeof p[indicator.id].value === 'number');
  if (valid.length < 2) return {};

  if (indicator.neutral) {
    const vals = valid.map((p) => p[indicator.id].value);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const sortedDesc = [...valid].sort((a, b) => b[indicator.id].value - a[indicator.id].value);
    const map = {};
    sortedDesc.forEach((p, idx) => {
      const v = p[indicator.id].value;
      const pct = maxV > minV ? Math.round(28 + ((v - minV) / (maxV - minV)) * 66) : 55;
      map[p.id] = { rank: idx + 1, total: sortedDesc.length, tier: 'neutral', pct };
    });
    return map;
  }

  const sorted = [...valid].sort((a, b) => {
    const va = a[indicator.id].value;
    const vb = b[indicator.id].value;
    return indicator.higherIsBetter ? vb - va : va - vb;
  });

  const n = sorted.length;
  const topCutoff = Math.max(1, Math.min(3, Math.ceil(n * 0.28)));
  const bottomCutoff = Math.max(1, Math.min(3, Math.ceil(n * 0.28)));

  const map = {};
  sorted.forEach((p, idx) => {
    const rank = idx + 1;
    const datum = p[indicator.id];
    const val = datum.value;

    let tier = 'mid';
    if (idx === 0) tier = 'best';
    else if (idx === n - 1) tier = 'worst';
    else if (idx < topCutoff) tier = 'good';
    else if (idx >= n - bottomCutoff) tier = 'bad';

    // Salvaguardas absolutas de calidad (aplicadas con la misma vara a TODOS los presidentes)
    if (typeof indicator.badThreshold === 'number') {
      const isAbsolutelyBad = indicator.higherIsBetter
        ? val <= indicator.badThreshold
        : val >= indicator.badThreshold;
      if (isAbsolutelyBad && tier !== 'worst') {
        tier = 'bad';
      }
    }
    if (typeof indicator.noGoodAbove === 'number' && val >= indicator.noGoodAbove) {
      if (tier === 'good') tier = 'mid';
    }
    if (indicator.id === 'reservas' && typeof datum.secondaryValue === 'number' && datum.secondaryValue < 0) {
      if (tier !== 'worst') tier = 'bad';
    }

    let pct = n > 1 ? Math.round(22 + ((n - 1 - idx) / (n - 1)) * 78) : 55;
    if (tier === 'bad') pct = Math.min(pct, 42);
    if (tier === 'worst') pct = Math.min(pct, 26);

    map[p.id] = { rank, total: n, tier, pct };
  });

  return map;
}

const TIER_META = {
  best: {
    fill: 'url(#polar-best-grad)',
    stroke: '#fbbf24',
    strokeW: 2.2,
    valColor: '#fde68a',
    badge: 'border-amber-300/80 bg-emerald-500/25 text-emerald-100 ring-1 ring-amber-300/40',
    panelBorder: 'border-amber-400/45 bg-emerald-500/[0.08]',
    dot: 'border-2 border-amber-300 bg-emerald-400',
    label: '★ Mejor',
  },
  good: {
    fill: 'rgba(16, 185, 129, 0.72)',
    stroke: '#34d399',
    strokeW: 1.5,
    valColor: '#6ee7b7',
    badge: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200',
    panelBorder: 'border-emerald-400/30 bg-emerald-500/[0.05]',
    dot: 'bg-emerald-400',
    label: 'Destacado',
  },
  mid: {
    fill: 'rgba(14, 165, 233, 0.56)',
    stroke: '#38bdf8',
    strokeW: 1.4,
    valColor: '#7dd3fc',
    badge: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
    panelBorder: 'border-sky-400/25 bg-sky-500/[0.04]',
    dot: 'bg-sky-400',
    label: 'Intermedio',
  },
  neutral: {
    fill: 'rgba(249, 115, 22, 0.45)',
    stroke: '#fb923c',
    strokeW: 1.4,
    valColor: '#fdba74',
    badge: 'border-orange-400/35 bg-orange-400/15 text-orange-200',
    panelBorder: 'border-orange-400/25 bg-orange-500/[0.04]',
    dot: 'bg-orange-400',
    label: 'Descriptivo',
  },
  bad: {
    fill: 'rgba(244, 63, 94, 0.68)',
    stroke: '#fb7185',
    strokeW: 1.6,
    valColor: '#fda4af',
    badge: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    panelBorder: 'border-rose-500/30 bg-rose-500/[0.05]',
    dot: 'bg-rose-400',
    label: 'En deuda',
  },
  worst: {
    fill: 'rgba(220, 38, 38, 0.84)',
    stroke: '#881337',
    strokeW: 2.8,
    valColor: '#fecaca',
    badge: 'border-[#881337] bg-red-600/30 text-red-100 ring-1 ring-[#9f1239]',
    panelBorder: 'border-[#881337] bg-red-950/35',
    dot: 'border-2 border-[#881337] bg-red-600',
    label: 'Peor',
  },
};

function polarToXY(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describePetalPath(cx, cy, rInner, rOuter, startAngle, endAngle) {
  const p1 = polarToXY(cx, cy, rOuter, startAngle);
  const p2 = polarToXY(cx, cy, rOuter, endAngle);
  const p3 = polarToXY(cx, cy, rInner, endAngle);
  const p4 = polarToXY(cx, cy, rInner, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    `L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter.toFixed(2)} ${rOuter.toFixed(2)} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner.toFixed(2)} ${rInner.toFixed(2)} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * Radiografía integral de un presidente en un ÚNICO gráfico de Rueda de Pétalos (Polar Chart):
 * cada pétalo representa un indicador oficial, escalado y coloreado según su desempeño histórico.
 */
export default function PresidentScorecardChart({
  gestionId,
  selectedIndicatorId,
  onSelectIndicator,
}) {
  const [localSelectedId, setLocalSelectedId] = useState(null);
  const selectedId = selectedIndicatorId ?? localSelectedId;
  const setSelectedId = (id) => {
    setLocalSelectedId(id);
    if (typeof onSelectIndicator === 'function') {
      onSelectIndicator(id);
    }
  };

  const presidentEntry = useMemo(
    () => PRESIDENTIAL_TIMELINE.find((p) => p.id === gestionId) || null,
    [gestionId],
  );

  const peerGroup = useMemo(() => {
    if (!presidentEntry) return [];
    if (presidentEntry.era === 'democracia') {
      return PRESIDENTIAL_TIMELINE.filter((p) => p.era === 'democracia');
    }
    return PRESIDENTIAL_TIMELINE;
  }, [presidentEntry]);

  const rows = useMemo(() => {
    if (!presidentEntry) return [];
    return TIMELINE_INDICATORS.map((ind) => {
      const datum = presidentEntry[ind.id];
      if (!datum || typeof datum.value !== 'number') return null;
      const rankMap = computeIndicatorRankMap(peerGroup, ind);
      const info = rankMap[presidentEntry.id] || { rank: 1, total: 1, tier: 'mid', pct: 55 };
      return { ind, datum, info };
    }).filter(Boolean);
  }, [presidentEntry, peerGroup]);

  if (!presidentEntry || rows.length === 0) return null;

  const activeRow = rows.find((r) => r.ind.id === selectedId) || rows[0];
  const activeMeta = TIER_META[activeRow.info.tier] || TIER_META.mid;

  const counts = rows.reduce(
    (acc, r) => {
      if (r.info.tier === 'neutral') return acc;
      if (r.info.tier === 'best' || r.info.tier === 'good') acc.strong += 1;
      else if (r.info.tier === 'bad' || r.info.tier === 'worst') acc.weak += 1;
      else acc.mid += 1;
      return acc;
    },
    { strong: 0, mid: 0, weak: 0 },
  );

  const scopeLabel =
    presidentEntry.era === 'democracia'
      ? `entre ${peerGroup.length} presidencias democráticas (1983–2027)`
      : `en la serie histórica (${peerGroup.length} períodos)`;

  // Geometría de la rueda de pétalos
  const SIZE = 560;
  const CX = SIZE / 2;
  const CY = SIZE / 2;
  const R_INNER = 48;
  const R_MAX = 186;
  const sliceDeg = 360 / rows.length;
  const gapDeg = rows.length > 10 ? 2.2 : 3.0;

  return (
    <section
      aria-label={`Radiografía integral de ${presidentEntry.president}`}
      className="card snap-start scroll-mt-[68px] flex min-h-[calc(100svh-5.25rem)] flex-col justify-between overflow-hidden border-white/10 bg-ink-900/85 p-3.5 sm:p-5"
    >
      <div>
        {/* Cabecera */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
              <Compass size={12} /> Rueda de gestión · Todos los indicadores en un solo gráfico
            </p>
            <h2 className="mt-0.5 text-base font-extrabold tracking-tight text-white sm:text-lg">
              Radiografía de {presidentEntry.president} ({presidentEntry.period})
            </h2>
            <p className="mt-0.5 text-[11px] text-white/55">
              Cuanto más grande y verde el pétalo, mejor su desempeño relativo {scopeLabel}. Tocá cualquier pétalo para ver detalle y fuente.
            </p>
          </div>

          {/* Resumen rápido por color */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-0.5 text-emerald-200">
              <Award size={12} /> {counts.strong} fuertes
            </span>
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-white/75">
              {counts.mid} intermedios
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-rose-200">
              <AlertOctagon size={12} /> {counts.weak} en deuda
            </span>
          </div>
        </div>

        {/* Factores externos ajenos al presidente */}
        {EXTERNAL_SHOCKS_BY_PERIOD[presidentEntry.id] && (() => {
          const shock = EXTERNAL_SHOCKS_BY_PERIOD[presidentEntry.id];
          const isTailwind = shock.direction === 'tailwind';
          return (
            <div
              className={`mt-2.5 flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-snug ${
                isTailwind
                  ? 'border-teal-400/30 bg-teal-500/10 text-teal-100'
                  : 'border-violet-400/30 bg-violet-500/10 text-violet-100'
              }`}
            >
              <CloudLightning
                size={15}
                className={`mt-0.5 shrink-0 ${isTailwind ? 'text-teal-300' : 'text-violet-300'}`}
              />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-white/75">
                  Factores externos · {shock.shortLabel}:{' '}
                </span>
                <span>{shock.detail}</span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Cuerpo principal: Rueda de Pétalos (izq) + Panel de detalle interactivo (der) */}
      <div className="my-3 grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
        {/* Rueda SVG */}
        <div className="flex justify-center lg:col-span-7">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="h-auto max-h-[42vh] w-auto max-w-full select-none overflow-visible sm:max-h-[50vh] lg:max-h-[54vh]"
            role="img"
            aria-label={`Rueda de indicadores oficiales de ${presidentEntry.president}`}
          >
            <defs>
              <radialGradient id="polar-best-grad" cx="50%" cy="50%" r="50%">
                <stop offset="25%" stopColor="#059669" stopOpacity="0.88" />
                <stop offset="72%" stopColor="#34d399" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.95" />
              </radialGradient>
              <clipPath id={`hub-clip-${presidentEntry.id}`}>
                <circle cx={CX} cy={CY} r={R_INNER - 4} />
              </clipPath>
            </defs>

            {/* Anillos guía concéntricos */}
            {[0.25, 0.5, 0.75, 1].map((frac) => (
              <circle
                key={frac}
                cx={CX}
                cy={CY}
                r={R_INNER + frac * (R_MAX - R_INNER)}
                fill="none"
                stroke={frac === 1 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)'}
                strokeDasharray={frac === 1 ? undefined : '3 4'}
              />
            ))}

            {/* Pétalos */}
            {rows.map((row, idx) => {
              const startAngle = -90 + idx * sliceDeg + gapDeg / 2;
              const endAngle = -90 + (idx + 1) * sliceDeg - gapDeg / 2;
              const midAngle = (startAngle + endAngle) / 2;
              const isSelected = activeRow.ind.id === row.ind.id;

              const rOuter = R_INNER + (row.info.pct / 100) * (R_MAX - R_INNER) + (isSelected ? 5 : 0);
              const pathD = describePetalPath(CX, CY, R_INNER + 3, rOuter, startAngle, endAngle);
              const meta = TIER_META[row.info.tier] || TIER_META.mid;

              // Posición de la etiqueta exterior
              const labelPos = polarToXY(CX, CY, R_MAX + 22, midAngle);
              const normAngle = ((midAngle % 360) + 360) % 360;
              let anchor = 'middle';
              if (normAngle > 280 || normAngle < 80) anchor = 'start';
              else if (normAngle > 100 && normAngle < 260) anchor = 'end';

              // Ajuste fino en 12 y 6 en punto
              const isTop = normAngle >= 255 && normAngle <= 285;
              const isBottom = normAngle >= 75 && normAngle <= 105;
              if (isTop || isBottom) anchor = 'middle';

              const lineTickStart = polarToXY(CX, CY, rOuter + 2, midAngle);
              const lineTickEnd = polarToXY(CX, CY, R_MAX + 12, midAngle);

              return (
                <g
                  key={row.ind.id}
                  className="cursor-pointer transition-opacity"
                  onMouseEnter={() => setSelectedId(row.ind.id)}
                  onClick={() => setSelectedId(row.ind.id)}
                  onFocus={() => setSelectedId(row.ind.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${row.ind.label}: ${row.datum.display} (${meta.label})`}
                >
                  {/* Línea guía fina hacia la etiqueta */}
                  <line
                    x1={lineTickStart.x}
                    y1={lineTickStart.y}
                    x2={lineTickEnd.x}
                    y2={lineTickEnd.y}
                    stroke={isSelected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.12)'}
                    strokeWidth={isSelected ? '1.3' : '0.8'}
                  />

                  {/* Pétalo principal */}
                  <path
                    d={pathD}
                    fill={meta.fill}
                    stroke={isSelected ? '#ffffff' : meta.stroke}
                    strokeWidth={isSelected ? Math.max(2.4, meta.strokeW) : meta.strokeW}
                    opacity={isSelected ? 1 : 0.86}
                  />

                  {/* Etiqueta exterior: nombre + valor (tamaño fijo para evitar temblequeo) */}
                  <text
                    x={labelPos.x}
                    y={labelPos.y - 3}
                    textAnchor={anchor}
                    fill={isSelected ? '#ffffff' : 'rgba(255,255,255,0.82)'}
                    fontSize="10.5"
                    fontWeight="800"
                  >
                    {row.ind.label}
                  </text>
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 11}
                    textAnchor={anchor}
                    fill={meta.valColor}
                    fontSize="10"
                    fontWeight="900"
                  >
                    {row.datum.display}
                  </text>
                </g>
              );
            })}

            {/* Centro de la rueda: retrato del presidente o iniciales */}
            <circle
              cx={CX}
              cy={CY}
              r={R_INNER}
              fill="#0a0f1c"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
            />
            {presidentEntry.photoUrl ? (
              <image
                href={presidentEntry.photoUrl}
                x={CX - (R_INNER - 4)}
                y={CY - (R_INNER - 4)}
                width={(R_INNER - 4) * 2}
                height={(R_INNER - 4) * 2}
                preserveAspectRatio="xMidYMin slice"
                clipPath={`url(#hub-clip-${presidentEntry.id})`}
              />
            ) : (
              <text
                x={CX}
                y={CY + 4}
                textAnchor="middle"
                fill="rgba(255,255,255,0.85)"
                fontSize="11"
                fontWeight="800"
              >
                {presidentEntry.shortName}
              </text>
            )}
          </svg>
        </div>

        {/* Panel derecho: detalle del pétalo seleccionado + lista rápida clickeable */}
        <div className="space-y-2.5 lg:col-span-5">
          {/* Tarjeta destacada del pétalo activo (altura fija estable para cero layout shift) */}
          <div className={`flex min-h-[168px] flex-col justify-between rounded-2xl border p-3.5 transition-colors ${activeMeta.panelBorder}`}>
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                    Indicador seleccionado
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 min-h-[2.4rem] text-sm font-extrabold leading-snug text-white sm:text-base">
                    {activeRow.ind.title || activeRow.ind.label}
                  </h3>
                </div>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${activeMeta.badge}`}>
                  {activeMeta.label}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                <span className="text-xl font-black tabular-nums text-white sm:text-2xl">
                  {activeRow.datum.display}
                </span>
                {typeof activeRow.datum.secondaryValue === 'number' && (
                  <span className="rounded-lg border border-white/15 bg-black/40 px-2 py-0.5 text-[11px] font-bold text-white/85">
                    {activeRow.datum.secondaryDisplay || `${activeRow.datum.secondaryValue}${activeRow.ind.unit}`}
                  </span>
                )}
                {!activeRow.ind.neutral && (
                  <span className="text-[11px] font-bold text-white/50">
                    · Puesto #{activeRow.info.rank} de {activeRow.info.total}
                  </span>
                )}
              </div>
            </div>

            <p className="mt-1.5 line-clamp-3 min-h-[2.9rem] text-[11px] leading-snug text-white/80">
              {activeRow.datum.note}
            </p>
          </div>

          {/* Índice compacto clickeable de todos los pétalos */}
          <div className="rounded-2xl border border-white/[0.08] bg-black/30 p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-white/45">
              Tocá un indicador para resaltarlo en la rueda
            </p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {rows.map((r) => {
                const m = TIER_META[r.info.tier] || TIER_META.mid;
                const isSel = activeRow.ind.id === r.ind.id;
                return (
                  <button
                    key={r.ind.id}
                    type="button"
                    onClick={() => setSelectedId(r.ind.id)}
                    onMouseEnter={() => setSelectedId(r.ind.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition ${
                      isSel
                        ? 'border-white/30 bg-white/10 text-white'
                        : 'border-transparent bg-white/[0.02] text-white/70 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${m.dot}`} />
                      <span className="truncate font-semibold">{r.ind.label}</span>
                    </span>
                    <span className="shrink-0 font-extrabold tabular-nums text-white">
                      {r.datum.display}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Leyenda de colores */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 border-t border-white/[0.07] pt-2.5 text-[10px] font-bold text-white/60">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-300 bg-emerald-400" /> ★ Mejor del ranking
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Entre los mejores
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Intermedio
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> En deuda
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[#881337] bg-red-600" /> Peor del ranking
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-400" /> Descriptivo (gasto)
        </span>
      </div>
    </section>
  );
}
