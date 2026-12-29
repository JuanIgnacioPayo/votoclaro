import { useMemo } from 'react';
import { BarChart3, Award, AlertOctagon, CloudLightning } from 'lucide-react';
import {
  EXTERNAL_SHOCKS_BY_PERIOD,
  PRESIDENTIAL_TIMELINE,
  TIMELINE_INDICATORS,
} from '../data/presidentialHistory';

/**
 * Calcula el ranking y el nivel de calidad (mejor/bueno/intermedio/malo/peor)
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
      const pct = maxV > minV ? Math.round(22 + ((v - minV) / (maxV - minV)) * 74) : 55;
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

    // Salvaguardas absolutas de calidad (aplicadas con la misma vara a TODOS los presidentes):
    // Evita pintar de celeste ("intermedio") o verde ("destacado") caídas severas reales
    // solo porque otros gobiernos también tuvieron malos resultados.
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
    // En Reservas BCRA, si las reservas NETAS son negativas (< 0), nunca puede ser "destacado" ni "intermedio" positivo
    if (indicator.id === 'reservas' && typeof datum.secondaryValue === 'number' && datum.secondaryValue < 0) {
      if (tier !== 'worst') tier = 'bad';
    }

    // Score 14..100 para longitud visual de barra (limitado si cayó en salvaguarda 'bad')
    let pct = n > 1 ? Math.round(14 + ((n - 1 - idx) / (n - 1)) * 86) : 55;
    if (tier === 'bad') pct = Math.min(pct, 36);
    if (tier === 'worst') pct = Math.min(pct, 18);

    map[p.id] = { rank, total: n, tier, pct };
  });

  return map;
}

const TIER_STYLES = {
  best: {
    bar: 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-300',
    badge: 'border-amber-300/80 bg-emerald-500/25 text-emerald-100 ring-1 ring-amber-300/40',
    rowBorder: 'border-amber-400/45 bg-emerald-500/[0.08]',
    label: 'Mejor',
  },
  good: {
    bar: 'bg-gradient-to-r from-emerald-600 to-emerald-400',
    badge: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200',
    rowBorder: 'border-emerald-400/20 bg-emerald-400/[0.03]',
    label: 'Destacado',
  },
  mid: {
    bar: 'bg-gradient-to-r from-sky-600/80 to-sky-400/80',
    badge: 'border-white/15 bg-white/[0.06] text-white/75',
    rowBorder: 'border-white/[0.07] bg-black/25',
    label: 'Intermedio',
  },
  neutral: {
    bar: 'bg-gradient-to-r from-orange-500/80 to-amber-400/80',
    badge: 'border-white/15 bg-white/[0.06] text-white/70',
    rowBorder: 'border-white/[0.07] bg-black/25',
    label: 'Descriptivo',
  },
  bad: {
    bar: 'bg-gradient-to-r from-rose-600 to-rose-400',
    badge: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    rowBorder: 'border-rose-500/25 bg-rose-500/[0.04]',
    label: 'En deuda',
  },
  worst: {
    bar: 'bg-gradient-to-r from-red-800 to-red-500',
    badge: 'border-[#881337] bg-red-600/30 text-red-100 ring-1 ring-[#9f1239]',
    rowBorder: 'border-[#881337] bg-red-950/35',
    label: 'Peor',
  },
};

/**
 * Radiografía integral de un presidente: reúne todos sus indicadores oficiales
 * juntos y colorea cada barra según su desempeño relativo histórico.
 */
export default function PresidentScorecardChart({ gestionId }) {
  const presidentEntry = useMemo(
    () => PRESIDENTIAL_TIMELINE.find((p) => p.id === gestionId) || null,
    [gestionId],
  );

  // Comparamos contra el universo de la misma era (democracia 1983-2027 si es democrático, o serie completa si es pre-1983)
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
      ? `comparado entre ${peerGroup.length} presidencias democráticas (1983–2027)`
      : `comparado en la serie histórica (${peerGroup.length} períodos)`;

  return (
    <section
      aria-label={`Radiografía integral de ${presidentEntry.president}`}
      className="card overflow-hidden border-white/10 bg-ink-900/80 p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
            <BarChart3 size={13} /> Radiografía completa del mandato
          </p>
          <h2 className="mt-1 text-base font-extrabold tracking-tight text-white sm:text-xl">
            Todos los indicadores de {presidentEntry.president} ({presidentEntry.period})
          </h2>
          <p className="mt-0.5 text-xs text-white/55">
            Cada barra muestra su desempeño relativo {scopeLabel}.
          </p>
        </div>

        {/* Resumen rápido por color */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-1 text-emerald-200">
            <Award size={12} /> {counts.strong} fuertes
          </span>
          <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-white/75">
            {counts.mid} intermedios
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-rose-200">
            <AlertOctagon size={12} /> {counts.weak} en deuda
          </span>
        </div>
      </div>

      {/* Acontecimientos externos que condicionaron el mandato */}
      {EXTERNAL_SHOCKS_BY_PERIOD[presidentEntry.id] && (() => {
        const shock = EXTERNAL_SHOCKS_BY_PERIOD[presidentEntry.id];
        const isTailwind = shock.direction === 'tailwind';
        return (
          <div
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-snug ${
              isTailwind
                ? 'border-teal-400/30 bg-teal-500/10 text-teal-100'
                : 'border-violet-400/30 bg-violet-500/10 text-violet-100'
            }`}
          >
            <CloudLightning
              size={16}
              className={`mt-0.5 shrink-0 ${isTailwind ? 'text-teal-300' : 'text-violet-300'}`}
            />
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/70">
                Factores externos ajenos al presidente · {shock.shortLabel}
              </p>
              <p className="mt-0.5">{shock.detail}</p>
            </div>
          </div>
        );
      })()}

      {/* Barras horizontales con color según calidad */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {rows.map(({ ind, datum, info }) => {
          const st = TIER_STYLES[info.tier] || TIER_STYLES.mid;
          return (
            <div
              key={ind.id}
              className={`rounded-xl border p-3 transition ${st.rowBorder}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-white">
                    {ind.label}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-white/45">
                    Puesto #{info.rank} de {info.total}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                  <span className="text-sm font-black tabular-nums text-white">
                    {datum.display}
                  </span>
                  {typeof datum.secondaryValue === 'number' && (
                    <span className="rounded-md border border-white/15 bg-black/40 px-1.5 py-0.5 text-[10px] font-bold text-white/80">
                      {datum.secondaryDisplay || `${datum.secondaryValue}${ind.unit}`}
                    </span>
                  )}
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${st.badge}`}>
                    {info.tier === 'best' ? '★ Mejor' : st.label}
                  </span>
                </div>
              </div>

              {/* Barra visual */}
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-black/50 ring-1 ring-white/[0.06]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${st.bar}`}
                  style={{ width: `${info.pct}%` }}
                />
              </div>

              {datum.note && (
                <p className="mt-1.5 text-[11px] leading-snug text-white/65">
                  {datum.note}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Leyenda de colores */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-white/[0.07] pt-3 text-[10px] font-bold text-white/60">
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
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> En deuda / entre los peores
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[#881337] bg-red-600" /> Peor del ranking
        </span>
      </div>
    </section>
  );
}
