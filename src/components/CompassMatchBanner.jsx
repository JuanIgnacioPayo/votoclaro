import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Compass } from 'lucide-react';
import { COMPASS_QUESTIONS, computeCompassMatches } from '../data/compassData';
import { IDEOLOGY_MODEL } from '../data/ideologyModel.generated';
import { useIdeologyOverrides } from '../lib/useIdeologyOverrides';
import BetaTrainingNotice from './BetaTrainingNotice';

const COMPASS_STATE_KEY = 'vc_compass_state_v3';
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

/** Traduce un puntaje (-2..+2) a la descripción exacta de la opción correspondiente de ESE mismo eje. */
function describeStanceOnAxis(qId, val) {
  const q = QUESTION_BY_ID[qId];
  if (!q) return '';
  if (Math.abs(val) < 0.35) {
    return 'Postura intermedia / pragmática según el contexto de cada medida.';
  }
  let best = q.options[0];
  let bestDiff = Infinity;
  for (const o of q.options) {
    const d = Math.abs(o.value - val);
    if (d < bestDiff) {
      bestDiff = d;
      best = o;
    }
  }
  return best?.label || '';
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
  return describeStanceOnAxis(qId, avgVal);
}

/**
 * Explica arriba de la ficha de un dirigente POR QUÉ le salió al usuario en su Brújula,
 * comparando sus respuestas exactas contra la postura documentada y los votos reales del dirigente en CADA eje.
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

    if (!fromCompass && rankIdx >= 3) return null;

    const entry = ranked[rankIdx];
    const modelEntry = IDEOLOGY_MODEL?.[politician.id];
    const breakdown = modelEntry?.breakdown || {};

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
      const hasEvidence = typeof ovVal === 'number' || bd.hasEvidence !== false;
      const sameSide = userVal * candVal > 0.05 || (Math.abs(userVal) < 0.35 && Math.abs(candVal) < 0.35);
      return {
        qId,
        axisLabel: q?.axis || qId,
        diff,
        candVal,
        hasEvidence,
        sameSide,
        quote: bd.quote || '',
        userChoiceText: describeUserChoice(qId, userCompass.multiSelections, userVal),
        candStanceText: hasEvidence
          ? describeStanceOnAxis(qId, candVal)
          : 'Sin definiciones programáticas propias documentadas en las fuentes públicas sobre este tema.',
        voteEvidence: bd.voteEvidence || [],
      };
    });

    const strongestMatches = axisDetails
      .filter((x) => x.hasEvidence && x.sameSide)
      .sort((a, b) => a.diff - b.diff)
      .slice(0, 3);
    const biggestGaps = axisDetails
      .filter((x) => !x.hasEvidence || x.diff >= 1.1)
      .sort((a, b) => b.diff - a.diff)
      .slice(0, 2);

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
  const firstName = politician.name.split(' ')[0];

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
            Al cruzar tus respuestas con los votos y posturas documentadas de <strong>{politician.name}</strong>, sus mayores coincidencias aparecen en{' '}
            <strong className="text-emerald-200">
              {matchInfo.strongestMatches.map((m) => m.axisLabel).join(', ')}
            </strong>
            {matchInfo.biggestGaps.length > 0 ? (
              <>
                , mientras que las principales diferencias surgen en{' '}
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
          {/* Coincidencias concretas en el mismo idioma de la Brújula + hechos verificables */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 size={13} /> En qué coincidiste con {politician.name}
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
                  <p className="mt-1.5 border-t border-white/[0.06] pt-1.5 text-[11px] leading-snug text-white/75">
                    <span className="font-bold text-brand-300">Postura de {firstName}: </span>
                    {m.candStanceText}
                  </p>
                  {m.quote && (
                    <p className="mt-1.5 italic text-[10px] leading-snug text-white/55">
                      «{m.quote}»
                    </p>
                  )}
                  {m.voteEvidence.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-white/[0.06] pt-1.5">
                      {m.voteEvidence.map((ve) => (
                        <p key={ve.lawId} className="text-[10px] leading-snug text-white/60">
                          <strong className="text-white/80">{ve.lawTitle} ({ve.badge}):</strong> {ve.note}
                        </p>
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
                    <p className="mt-1 text-[11px] leading-snug text-white/85">
                      <span className="font-bold text-white/55">Vos elegiste: </span>
                      {g.userChoiceText}
                    </p>
                    <p className="mt-1.5 border-t border-white/[0.06] pt-1.5 text-[11px] leading-snug text-white/75">
                      <span className="font-bold text-amber-300">Postura de {firstName}: </span>
                      {g.candStanceText}
                    </p>
                    {g.voteEvidence.length > 0 && (
                      <p className="mt-1.5 text-[10px] leading-snug text-white/60">
                        <strong className="text-white/80">
                          {g.voteEvidence[0].lawTitle} ({g.voteEvidence[0].badge}):
                        </strong>{' '}
                        {g.voteEvidence[0].note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <BetaTrainingNotice
        compact
        featureName="El cálculo de coincidencia de la Brújula"
        className="mt-3.5"
      />
    </section>
  );
}
