import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChevronDown, ChevronUp, Compass, AlertCircle } from 'lucide-react';
import { COMPASS_QUESTIONS, computeCompassMatches } from '../data/compassData';
import { IDEOLOGY_MODEL } from '../data/ideologyModel.generated';
import { useIdeologyOverrides } from '../lib/useIdeologyOverrides';

const COMPASS_STATE_KEY = 'vc_compass_state_v2';
const QUESTION_BY_ID = Object.fromEntries(COMPASS_QUESTIONS.map((q) => [q.id, q]));

function readUserCompass() {
  try {
    const raw = localStorage.getItem(COMPASS_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed.multiSelections || {}).length > 0) {
        const answers = {};
        for (const [k, vals] of Object.entries(parsed.multiSelections)) {
          if (Array.isArray(vals) && vals.length > 0) {
            answers[k] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
          }
        }
        return { answers, multiSelections: parsed.multiSelections, weights: parsed.weights || {}, done: Boolean(parsed.done) };
      }
    }
    const legacyRaw = localStorage.getItem('vc_compass_answers_v1');
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy && typeof legacy === 'object' && Object.keys(legacy).length > 0) {
        const multiSelections = {};
        for (const [k, v] of Object.entries(legacy)) {
          if (typeof v === 'number') multiSelections[k] = [v];
        }
        return { answers: legacy, multiSelections, weights: {}, done: true };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function describeUserChoice(qId, multiSelections, avgVal) {
  const q = QUESTION_BY_ID[qId];
  if (!q) return '';
  const picked = multiSelections?.[qId];
  if (Array.isArray(picked) && picked.length > 0) {
    const labels = picked
      .map((v) => q.options.find((o) => o.value === v)?.label)
      .filter(Boolean);
    if (labels.length > 0) return labels.join(' + ');
  }
  // Fallback por cercanía al promedio
  let best = q.options[0];
  let bestDiff = Infinity;
  for (const o of q.options) {
    const d = Math.abs(o.value - avgVal);
    if (d < bestDiff) {
      bestDiff = d;
      best = o;
    }
  }
  return best?.label || '';
}

/**
 * Explica arriba de la ficha de un dirigente POR QUÉ le salió al usuario en su Brújula
 * (comparando sus respuestas exactas contra los hechos, votos y posturas del dirigente).
 */
export default function CompassMatchBanner({ politician }) {
  const [searchParams] = useSearchParams();
  const overrides = useIdeologyOverrides();
  const fromCompass = searchParams.get('desde') === 'brujula';
  const [expanded, setExpanded] = useState(true);

  const userCompass = useMemo(() => readUserCompass(), []);

  const matchInfo = useMemo(() => {
    if (!politician?.id || !userCompass || !userCompass.done) return null;
    const ranked = computeCompassMatches(userCompass.answers, overrides, userCompass.weights);
    const rankIdx = ranked.findIndex((r) => r.id === politician.id);
    if (rankIdx === -1) return null;

    // Mostrar siempre si vino desde /brujula o si está en el Top 3 del usuario
    if (!fromCompass && rankIdx >= 3) return null;

    const entry = ranked[rankIdx];
    const modelEntry = IDEOLOGY_MODEL?.[politician.id];
    const breakdown = modelEntry?.breakdown || {};

    // Construir detalle eje por eje
    const axisDetails = Object.entries(userCompass.answers).map(([qId, userVal]) => {
      const ovVal = overrides?.[politician.id]?.[qId];
      const candVal =
        typeof ovVal === 'number'
          ? ovVal
          : typeof modelEntry?.scores?.[qId] === 'number'
            ? modelEntry.scores[qId]
            : 0;
      const diff = Math.abs(userVal - candVal);
      const q = QUESTION_BY_ID[qId];
      const bd = breakdown[qId] || {};
      return {
        qId,
        axisLabel: q?.axis || qId,
        diff,
        userChoiceText: describeUserChoice(qId, userCompass.multiSelections, userVal),
        candExcerpt: bd.excerpt || '',
        voteEvidence: bd.voteEvidence || [],
      };
    });

    axisDetails.sort((a, b) => a.diff - b.diff);
    const strongestMatches = axisDetails.slice(0, 3);
    const biggestGaps = [...axisDetails].reverse().filter((x) => x.diff >= 1.2).slice(0, 2);

    return {
      rank: rankIdx + 1,
      isTop3: rankIdx < 3,
      pct: entry.pct,
      agreedCount: entry.agreedCount,
      answeredTotal: entry.answeredTotal,
      strongestMatches,
      biggestGaps,
    };
  }, [politician?.id, userCompass, overrides, fromCompass]);

  if (!matchInfo) return null;

  const medal =
    matchInfo.rank === 1 ? '🥇 #1' : matchInfo.rank === 2 ? '🥈 #2' : matchInfo.rank === 3 ? '🥉 #3' : `#${matchInfo.rank}`;

  return (
    <section
      aria-label="Explicación de tu resultado en la Brújula"
      className="card mb-5 border-brand-400/35 bg-gradient-to-br from-brand-400/[0.10] via-ink-900/90 to-violet-500/[0.06] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-400/40 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-200">
              <Compass size={12} /> {medal} en tu Brújula · {matchInfo.pct}% afinidad
            </span>
            <span className="text-[11px] font-semibold text-white/55">
              Coinciden en {matchInfo.agreedCount} de {matchInfo.answeredTotal} temas
            </span>
          </div>
          <h2 className="text-base font-extrabold text-white sm:text-lg">
            ¿Por qué {politician.name} te salió {matchInfo.isTop3 ? 'entre tus 3 ganadores' : `en el puesto #${matchInfo.rank}`}?
          </h2>
          <p className="text-xs leading-relaxed text-white/75">
            Tus respuestas en la Brújula se acercaron a las posturas y votos documentados de{' '}
            <strong>{politician.name}</strong> especialmente en{' '}
            <strong className="text-emerald-200">
              {matchInfo.strongestMatches.map((m) => m.axisLabel).join(', ')}
            </strong>
            {matchInfo.biggestGaps.length > 0 ? (
              <>
                , mientras que la principal diferencia aparece en{' '}
                <strong className="text-amber-200">
                  {matchInfo.biggestGaps.map((g) => g.axisLabel).join(' y ')}
                </strong>
                .
              </>
            ) : (
              '.'
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/brujula"
            className="rounded-xl border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-bold text-white/80 hover:border-brand-400/45 hover:text-white"
          >
            ← Volver a mi podio
          </Link>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-[11px] font-bold text-white/70 hover:text-white"
          >
            {expanded ? (
              <>
                Ocultar detalle <ChevronUp size={13} />
              </>
            ) : (
              <>
                Ver detalle <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3 border-t border-white/[0.08] pt-4">
          {/* Coincidencias concretas */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 size={13} /> Puntos donde más coincidiste con {politician.name}
            </p>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {matchInfo.strongestMatches.map((m) => (
                <div
                  key={m.qId}
                  className="rounded-xl border border-emerald-400/20 bg-black/35 p-3 text-xs"
                >
                  <p className="text-[11px] font-extrabold text-emerald-200">{m.axisLabel}</p>
                  <p className="mt-1.5 text-[11px] leading-snug text-white/85">
                    <span className="font-bold text-white/55">Vos elegiste: </span>
                    {m.userChoiceText}
                  </p>
                  {m.candExcerpt && (
                    <p className="mt-1.5 border-t border-white/[0.06] pt-1.5 text-[11px] leading-snug text-white/65">
                      <span className="font-bold text-brand-300">{politician.name.split(' ')[0]}: </span>
                      {m.candExcerpt}
                    </p>
                  )}
                  {m.voteEvidence.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.voteEvidence.map((ve) => (
                        <span
                          key={ve.lawId}
                          className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-white/70"
                        >
                          {ve.lawTitle}: <strong>{ve.badge}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Diferencias a tener en cuenta */}
          {matchInfo.biggestGaps.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                <AlertCircle size={13} /> Dónde se diferencian (para tener en cuenta)
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {matchInfo.biggestGaps.map((g) => (
                  <div
                    key={g.qId}
                    className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-xs"
                  >
                    <p className="text-[11px] font-extrabold text-amber-200">{g.axisLabel}</p>
                    <p className="mt-1 text-[11px] leading-snug text-white/80">
                      <span className="font-bold text-white/55">Vos elegiste: </span>
                      {g.userChoiceText}
                    </p>
                    {g.candExcerpt && (
                      <p className="mt-1 border-t border-white/[0.06] pt-1 text-[11px] leading-snug text-white/65">
                        <span className="font-bold text-amber-300">{politician.name.split(' ')[0]}: </span>
                        {g.candExcerpt}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
