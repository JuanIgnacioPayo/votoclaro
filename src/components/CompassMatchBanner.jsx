import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Compass } from 'lucide-react';
import {
  formatPosLabel,
  formatUserAnswerLabel,
  scoreCandidatesFromTheses,
} from '../data/akinatorEngine';
import { AKINATOR_STATE_KEY } from '../pages/CompassPage';
import BetaTrainingNotice from './BetaTrainingNotice';

function readUserAkinatorState() {
  try {
    const raw = localStorage.getItem(AKINATOR_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.answers && Object.keys(parsed.answers).length > 0) {
      return {
        answers: parsed.answers,
        weights: parsed.weights || {},
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Explica arriba de la ficha de un dirigente POR QUÉ le salió al usuario en la Brújula Adaptativa,
 * mostrando las tesis concretas donde coincidieron y dónde chocaron, con la evidencia real verificada.
 */
export default function CompassMatchBanner({ politician }) {
  const [searchParams] = useSearchParams();
  const fromCompass = searchParams.get('desde') === 'brujula';
  const [expanded, setExpanded] = useState(true);

  const userState = useMemo(() => readUserAkinatorState(), []);

  const matchInfo = useMemo(() => {
    if (!userState || !politician?.id) return null;
    const ranked = scoreCandidatesFromTheses(userState.answers, userState.weights);
    const idx = ranked.findIndex((r) => r.id === politician.id);
    if (idx === -1) return null;
    return {
      ...ranked[idx],
      rank: idx + 1,
      isTop3: idx < 3,
    };
  }, [userState, politician?.id]);

  if (!matchInfo || (!fromCompass && !matchInfo.isTop3)) return null;

  const medal =
    matchInfo.rank === 1 ? '🥇 #1' : matchInfo.rank === 2 ? '🥈 #2' : matchInfo.rank === 3 ? '🥉 #3' : `#${matchInfo.rank}`;
  const firstName = politician.name.split(' ')[0];

  return (
    <section
      aria-label="Explicación de tu resultado en el Test ¿A quién voto?"
      className="card mb-5 border-brand-400/35 bg-gradient-to-br from-brand-400/[0.10] via-ink-900/90 to-violet-500/[0.06] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-400/40 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-200">
              <Compass size={12} /> {medal} en tu Test ¿A quién voto? · {matchInfo.pct}% afinidad
            </span>
            <span className="text-[11px] font-semibold text-white/55">
              Coinciden en {matchInfo.matchedCount} de {matchInfo.documentedCount} tesis documentadas
            </span>
          </div>
          <h2 className="text-base font-extrabold text-white sm:text-lg">
            ¿Por qué {politician.name} te salió {matchInfo.isTop3 ? 'entre tus 3 ganadores' : `en el puesto #${matchInfo.rank}`}?
          </h2>
          <p className="text-xs leading-relaxed text-white/75">
            {matchInfo.matchedTheses.length > 0 ? (
              <>
                Tus respuestas coincidieron con votos y declaraciones verificadas de <strong>{politician.name}</strong> en{' '}
                <strong className="text-emerald-200">
                  {matchInfo.matchedTheses
                    .slice(0, 3)
                    .map((t) => t.short)
                    .join(', ')}
                </strong>
                {matchInfo.conflictTheses.length > 0 ? (
                  <>
                    , mientras que chocaron en{' '}
                    <strong className="text-amber-200">
                      {matchInfo.conflictTheses
                        .slice(0, 2)
                        .map((t) => t.short)
                        .join(' y ')}
                    </strong>
                    .
                  </>
                ) : (
                  ', sin choques frontales en las tesis documentadas.'
                )}
              </>
            ) : (
              <>
                {politician.name} tiene pocas definiciones propias documentadas en las tesis que respondiste ({matchInfo.documentedCount} de {matchInfo.answeredTotal}).
              </>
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
        <div className="mt-4 space-y-3 border-t border-white/[0.08] pt-3.5">
          {matchInfo.matchedTheses.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <CheckCircle2 size={13} /> Tesis concretas donde coincidiste con {politician.name}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {matchInfo.matchedTheses.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-extrabold text-emerald-200">
                        {t.emoji} {t.short}
                      </p>
                      <span className="shrink-0 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                        {formatPosLabel(t.candPos)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-white/60">
                      <strong className="text-white/80">Vos:</strong> {formatUserAnswerLabel(t.userVal)}
                    </p>
                    <p className="mt-1.5 border-t border-white/[0.06] pt-1.5 text-[11px] leading-snug text-white/80">
                      <strong className="text-brand-300">{firstName}:</strong> {t.evidence}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchInfo.conflictTheses.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                <AlertCircle size={13} /> Tesis donde se diferencian (para tener en cuenta)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {matchInfo.conflictTheses.slice(0, 4).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-extrabold text-amber-200">
                        {t.emoji} {t.short}
                      </p>
                      <span className="shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                        {formatPosLabel(t.candPos)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-white/60">
                      <strong className="text-white/80">Vos:</strong> {formatUserAnswerLabel(t.userVal)}
                    </p>
                    <p className="mt-1.5 border-t border-white/[0.06] pt-1.5 text-[11px] leading-snug text-white/80">
                      <strong className="text-amber-300">{firstName}:</strong> {t.evidence}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <BetaTrainingNotice
        compact
        featureName="El cálculo de coincidencia del Test ¿A quién voto?"
        className="mt-3.5"
      />
    </section>
  );
}
