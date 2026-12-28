import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  RotateCcw,
  Scale,
  Share2,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { useData } from '../lib/DataContext';
import { usePageMeta } from '../lib/usePageMeta';
import { generateCompassCardBlob } from '../lib/compassShareCard';
import BetaTrainingNotice from '../components/BetaTrainingNotice';
import { THESES_BANK, THESIS_BY_ID } from '../data/thesesBank';
import {
  ACTIVE_THESES,
  ANSWER_OPTIONS,
  computeAkinatorArchetype,
  computeOracleConfidence,
  formatPosLabel,
  formatUserAnswerLabel,
  pickNextAdaptiveThesis,
  scoreCandidatesFromTheses,
} from '../data/akinatorEngine';

export const AKINATOR_STATE_KEY = 'vc_akinator_state_v1';
const INITIAL_TARGET_ROUNDS = 12;
const REFINE_STEP_ROUNDS = 5;
const THESIS_SHORT_LABELS = Object.fromEntries(THESES_BANK.map((t) => [t.id, t.short]));

const TONE_BTN = {
  emerald:
    'border-emerald-400/35 bg-emerald-500/[0.10] text-emerald-100 hover:border-emerald-400 hover:bg-emerald-500/20',
  teal: 'border-teal-400/30 bg-teal-500/[0.08] text-teal-100 hover:border-teal-400 hover:bg-teal-500/18',
  neutral: 'border-white/15 bg-white/[0.04] text-white/75 hover:border-white/35 hover:bg-white/10',
  amber: 'border-amber-400/30 bg-amber-500/[0.08] text-amber-100 hover:border-amber-400 hover:bg-amber-500/18',
  rose: 'border-rose-400/35 bg-rose-500/[0.10] text-rose-100 hover:border-rose-400 hover:bg-rose-500/20',
};

function loadSavedState() {
  try {
    const raw = localStorage.getItem(AKINATOR_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.history)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function CompassPage() {
  const navigate = useNavigate();
  const { politiciansById } = useData();

  const saved = useMemo(() => loadSavedState(), []);
  // answers: { [thesisId]: 1 | 0.5 | -0.5 | -1 }
  const [answers, setAnswers] = useState(() => saved?.answers || {});
  const [skipped, setSkipped] = useState(() => saved?.skipped || []);
  const [weights, setWeights] = useState(() => saved?.weights || {});
  const [history, setHistory] = useState(() => saved?.history || []);
  const [targetRounds, setTargetRounds] = useState(() => saved?.targetRounds || INITIAL_TARGET_ROUNDS);
  const [done, setDone] = useState(() => Boolean(saved?.done));
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState(null);
  const [pickedKey, setPickedKey] = useState(null);
  const [leaving, setLeaving] = useState(false);

  usePageMeta({
    title: 'Test ¿A quién voto? · Hacé el test para saber a quién votar | A Quién Voto',
    description:
      'Hacé el test adaptativo de 12 tesis concretas y descubrí qué dirigentes argentinos coinciden de verdad con tus ideas, con votos y citas verificables.',
    path: '/brujula',
  });

  // Ranking en vivo sobre las tesis respondidas hasta ahora
  const rawRanking = useMemo(() => scoreCandidatesFromTheses(answers, weights), [answers, weights]);

  const matches = useMemo(
    () =>
      rawRanking.map((r) => ({
        ...r,
        pol: politiciansById?.[r.id] || { id: r.id, name: r.id, role: '', party: '' },
        closestAxes: r.matchedTheses.slice(0, 3).map((t) => t.id),
      })),
    [rawRanking, politiciansById],
  );

  const answeredCount = Object.keys(answers).filter((k) => typeof answers[k] === 'number' && answers[k] !== 0).length;
  const totalStepsDone = answeredCount + skipped.length;
  const oracleConfidence = useMemo(
    () => computeOracleConfidence(rawRanking, answeredCount),
    [rawRanking, answeredCount],
  );
  const archetype = useMemo(() => computeAkinatorArchetype(answers), [answers]);

  // Selección adaptativa de la próxima tesis (Information Gain sobre el Top 4)
  const nextPick = useMemo(
    () => pickNextAdaptiveThesis(answers, skipped, rawRanking, history),
    [answers, skipped, rawRanking, history],
  );

  const currentThesis = nextPick?.thesis || null;
  const remainingCount = ACTIVE_THESES.length - new Set([...Object.keys(answers), ...skipped]).size;

  // Persistencia automática en localStorage (se conserva al volver a entrar hasta apretar Reiniciar)
  useEffect(() => {
    try {
      if (history.length > 0 || answeredCount > 0 || done) {
        localStorage.setItem(
          AKINATOR_STATE_KEY,
          JSON.stringify({ answers, skipped, weights, history, targetRounds, done }),
        );
      } else {
        localStorage.removeItem(AKINATOR_STATE_KEY);
      }
    } catch {
      // ignore
    }
  }, [answers, skipped, weights, history, targetRounds, done, answeredCount]);

  // Si ya no quedan preguntas en el banco, finalizar automáticamente
  useEffect(() => {
    if (!done && !currentThesis && answeredCount > 0) {
      setDone(true);
    }
  }, [done, currentThesis, answeredCount]);

  const handleAnswer = (opt) => {
    if (!currentThesis || leaving) return;
    const tid = currentThesis.id;
    setPickedKey(opt.key);
    setLeaving(true);

    setTimeout(() => {
      const nextHistory = [...history, tid];
      let nextAnswered = answeredCount;

      if (opt.isSkip) {
        setSkipped((prev) => (prev.includes(tid) ? prev : [...prev, tid]));
      } else {
        setAnswers((prev) => ({ ...prev, [tid]: opt.value }));
        nextAnswered += 1;
      }
      setHistory(nextHistory);

      const nextTotal = nextHistory.length;
      const moreLeft = ACTIVE_THESES.length - nextTotal > 0;
      if (nextAnswered >= targetRounds || !moreLeft) {
        setDone(true);
      }
      setPickedKey(null);
      setLeaving(false);
    }, 190);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const lastId = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[lastId];
      return next;
    });
    setSkipped((prev) => prev.filter((id) => id !== lastId));
    setDone(false);
  };

  const toggleDoubleWeight = () => {
    if (!currentThesis) return;
    const tid = currentThesis.id;
    setWeights((prev) => ({ ...prev, [tid]: prev[tid] === 2 ? 1 : 2 }));
  };

  const handleRefineMore = () => {
    if (remainingCount <= 0) return;
    setTargetRounds((prev) => prev + Math.min(REFINE_STEP_ROUNDS, remainingCount));
    setDone(false);
  };

  const handleReset = () => {
    setAnswers({});
    setSkipped([]);
    setWeights({});
    setHistory([]);
    setTargetRounds(INITIAL_TARGET_ROUNDS);
    setDone(false);
    setExpandedCardId(null);
    try {
      localStorage.removeItem(AKINATOR_STATE_KEY);
    } catch {
      // ignore
    }
  };

  // Atajos de teclado 1–5 para responder rápido
  useEffect(() => {
    if (done || !currentThesis) return undefined;
    const onKey = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < ANSWER_OPTIONS.length) {
        handleAnswer(ANSWER_OPTIONS[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const top3 = matches.slice(0, 3);
  const winner = top3[0] || null;
  const opposite = matches.length > 3 ? matches[matches.length - 1] : null;
  const duelNames = (nextPick?.duelIds || []).map(
    (id) => politiciansById?.[id]?.name?.split(' ')[0] || id,
  );

  const shareText = winner
    ? `Hice el Test ¿A quién voto? (${answeredCount} tesis verificadas): mi perfil es ${archetype.title} y mi #1 fue ${winner.pol.name} (${winner.pct}%). Hacelo gratis en https://aquienvoto.com.ar/brujula`
    : 'Hacé el Test para ver a quién votar en https://aquienvoto.com.ar/brujula';

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Mi resultado en A Quién Voto', text: shareText, url: 'https://aquienvoto.com.ar/brujula' });
        return;
      } catch {
        // ignore
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadCard = async () => {
    if (!winner || downloading) return;
    setDownloading(true);
    try {
      const blob = await generateCompassCardBlob({
        matches: top3,
        answeredCount,
        axisLabels: THESIS_SHORT_LABELS,
        archetype,
      });
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aquienvoto-brujula-${winner.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
      {/* Navegación superior */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-rose-400/40 hover:text-rose-200"
            >
              <RotateCcw size={13} /> Reiniciar
            </button>
          )}
          <Link
            to="/mapa"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:border-brand-400/40 hover:text-white"
          >
            <Scale size={14} /> Espectro y votos
          </Link>
        </div>
      </div>

      {/* Cabecera */}
      <header className="mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          <Compass size={13} /> Test adaptativo · {ACTIVE_THESES.length} tesis verificadas · Beta
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Test: ¿A quién voto?
        </h1>
        <p className="mt-1 text-xs text-white/60 sm:text-sm">
          Sin baits, sin fakes, sin mentiras ni manipulaciones. Cada pregunta se adapta en tiempo real para desempatar entre tus candidatos según sus <strong>votos y dichos verificables</strong>.
        </p>
      </header>

      <BetaTrainingNotice featureName="El Test ¿A quién voto?" />

      {!done && currentThesis ? (
        <div className="space-y-3.5">
          {/* Barra de Certeza del Oráculo + Hint estilo Akinator */}
          <div className="card border-brand-400/25 bg-gradient-to-r from-brand-400/[0.07] via-ink-900/90 to-violet-500/[0.07] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 font-extrabold text-brand-200">
                <Sparkles size={14} className="text-amber-300" />
                {duelNames.length === 2 ? (
                  <span>
                    Desempatando entre <strong className="text-white">{duelNames[0]}</strong> y{' '}
                    <strong className="text-white">{duelNames[1]}</strong>…
                  </span>
                ) : answeredCount === 0 ? (
                  <span>Respondé con sinceridad: el oráculo afina las preguntas según tus respuestas</span>
                ) : (
                  <span>Afinando tu perfil ciudadano…</span>
                )}
              </div>
              <span className="font-mono text-[11px] font-bold text-brand-300">
                Certeza {oracleConfidence}%
              </span>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-400 via-sky-300 to-emerald-400 transition-all duration-500"
                style={{ width: `${Math.max(4, oracleConfidence)}%` }}
              />
            </div>

            {/* Carrera en vivo Top 3 */}
            {answeredCount > 0 && top3.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/60">
                  <Flame size={13} className="text-amber-300" /> Liderando ahora:
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {top3.map((m, idx) => (
                    <div
                      key={m.id}
                      className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                        idx === 0
                          ? 'border-brand-400/50 bg-brand-400/15 text-white'
                          : 'border-white/10 bg-black/35 text-white/75'
                      }`}
                    >
                      {m.pol.photoUrl && (
                        <img
                          src={m.pol.photoUrl}
                          alt={m.pol.name}
                          className="h-4 w-4 rounded-full object-cover object-top"
                        />
                      )}
                      <span>{m.pol.name.split(' ')[0]}</span>
                      <span className={idx === 0 ? 'text-brand-300' : 'text-white/50'}>{m.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tarjeta principal de la Tesis Atómica con transición clara al responder */}
          <div
            key={currentThesis.id}
            className={`card overflow-hidden border-white/15 bg-ink-900/95 p-5 transition-all duration-200 sm:p-6 ${
              leaving
                ? 'pointer-events-none -translate-x-5 scale-[0.98] opacity-0'
                : 'compass-card-enter translate-x-0 scale-100 opacity-100'
            }`}
          >
            {/* Barra superior de progreso de rondas */}
            <div className="-mx-5 -mt-5 mb-4 h-1 bg-white/[0.06] sm:-mx-6 sm:-mt-6">
              <div
                className="h-full bg-brand-400 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round(((answeredCount + 1) / targetRounds) * 100))}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-bold text-brand-200">
                <span>{currentThesis.emoji}</span>
                <span>{currentThesis.category}</span>
              </span>
              <span className="rounded-full border border-brand-400/25 bg-brand-400/10 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-200">
                Pregunta {answeredCount + 1} de {targetRounds}
              </span>
            </div>

            <h2 className="mt-4 text-lg font-extrabold leading-snug text-white sm:text-xl">
              «{currentThesis.statement}»
            </h2>

            <p className="mt-1.5 text-[11px] text-white/45">
              Postura documentada en {currentThesis.stats.covered} de 18 dirigentes con votos o fuentes verificables.
            </p>

            {/* 5 botones estilo Akinator */}
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-5">
              {ANSWER_OPTIONS.map((opt) => {
                const isPicked = pickedKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={leaving}
                    onClick={() => handleAnswer(opt)}
                    className={`group flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs font-extrabold transition-all duration-150 active:scale-[0.96] sm:flex-col sm:items-center sm:justify-center sm:py-3.5 sm:text-center ${
                      isPicked
                        ? 'scale-[0.97] border-brand-300 bg-brand-400/30 text-white ring-2 ring-brand-400/70'
                        : TONE_BTN[opt.tone]
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {isPicked && <Check size={13} className="shrink-0 text-brand-200" />}
                      {opt.label}
                    </span>
                    <span className="rounded border border-white/15 bg-black/25 px-1.5 py-0.5 font-mono text-[10px] text-white/60 sm:mt-1.5">
                      {opt.key}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Controles inferiores: Importa doble, Anterior y Ver resultado anticipado */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-35"
                >
                  ← Anterior
                </button>
                <button
                  type="button"
                  onClick={toggleDoubleWeight}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    weights[currentThesis.id] === 2
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-amber-400/40 hover:text-amber-200'
                  }`}
                >
                  <Star size={12} className={weights[currentThesis.id] === 2 ? 'fill-amber-300 text-amber-300' : ''} />
                  {weights[currentThesis.id] === 2 ? 'Importa doble (×2)' : 'Tema decisivo (×2)'}
                </button>
              </div>

              {answeredCount >= 6 && (
                <button
                  type="button"
                  onClick={() => setDone(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-brand-400/40 bg-brand-400/15 px-3 py-1.5 text-xs font-extrabold text-brand-200 hover:bg-brand-400/25"
                >
                  Ver mi resultado ya →
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-[11px] text-white/40">
            Atajo rápido en PC: usá las teclas <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono">1</kbd> a{' '}
            <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono">5</kbd>. Tu progreso se guarda automáticamente.
          </p>
        </div>
      ) : (
        /* Pantalla de Revelación estilo Akinator + Podio Verificable */
        <div className="space-y-5">
          {winner ? (
            <>
              {/* Banner de Revelación del Oráculo */}
              <section className="card border-brand-400/40 bg-gradient-to-br from-brand-400/[0.13] via-ink-900/95 to-violet-500/[0.09] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/45 bg-brand-400/15 px-3 py-1 text-[11px] font-extrabold text-brand-200">
                    <Sparkles size={13} /> ¡Creo que ya sé quién te representa! · Certeza {oracleConfidence}%
                  </span>
                  <span className="text-[11px] font-semibold text-white/55">
                    {answeredCount} tesis respondidas ({totalStepsDone} vistas)
                  </span>
                </div>

                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  {winner.pol.photoUrl && (
                    <img
                      src={winner.pol.photoUrl}
                      alt={winner.pol.name}
                      className="h-24 w-24 shrink-0 rounded-2xl border-2 border-brand-400/60 object-cover object-top shadow-lg"
                    />
                  )}
                  <div className="flex-1 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <h2 className="text-xl font-extrabold text-white sm:text-2xl">{winner.pol.name}</h2>
                      <span className="rounded-full bg-brand-400 px-2.5 py-0.5 text-xs font-black text-ink-950">
                        {winner.pct}% afinidad
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-white/60">
                      {winner.pol.role} · Coincidís en{' '}
                      <strong className="text-emerald-300">
                        {winner.matchedCount} de {winner.documentedCount}
                      </strong>{' '}
                      tesis documentadas
                      {winner.conflictCount > 0 ? ` (${winner.conflictCount} diferencia${winner.conflictCount > 1 ? 's' : ''})` : ' (sin choques frontales)'}.
                    </p>

                    {/* Arquetipo */}
                    <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 text-xs">
                      <span>{archetype.emoji}</span>
                      <span className="font-bold text-white">{archetype.title}:</span>
                      <span className="text-white/65">{archetype.tagline}</span>
                    </div>

                    {/* Botones estilo Akinator: Confirmar o Seguir afinando */}
                    <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                      <Link
                        to={`/perfiles/${winner.id}?desde=brujula`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-400 px-4 py-2 text-xs font-extrabold text-ink-950 transition hover:bg-brand-300"
                      >
                        <CheckCircle2 size={14} /> Ver ficha y explicación completa
                      </Link>
                      {remainingCount > 0 && (
                        <button
                          type="button"
                          onClick={handleRefineMore}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-400/15 px-3.5 py-2 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25"
                        >
                          <Zap size={14} /> ¿No te convence? Afiná con +{Math.min(REFINE_STEP_ROUNDS, remainingCount)} preguntas
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Podio Top 3 con evidencia expandible tesis por tesis */}
              <section className="card border-white/10 bg-ink-900/80 p-4 sm:p-5">
                <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                    <Trophy size={15} className="shrink-0 text-amber-300" /> Tu podio de coincidencias verificadas
                  </h3>
                  <span className="text-[11px] text-white/45">Tocá un dirigente para ver sus tesis</span>
                </div>
                <p className="mb-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[11px] leading-relaxed text-white/55">
                  <strong className="text-white/75">Aclaración:</strong> el test compara tus ideas con 18 dirigentes y referentes públicos de peso en Argentina. Figurar en el podio no implica que esa persona sea candidata oficializada en las próximas elecciones.
                </p>

                <div className="space-y-3">
                  {top3.map((m, idx) => {
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
                    const isOpen = expandedCardId === m.id;
                    return (
                      <div
                        key={m.id}
                        className={`overflow-hidden rounded-2xl border p-3.5 transition ${
                          idx === 0
                            ? 'border-brand-400/40 bg-brand-400/[0.06]'
                            : 'border-white/10 bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={() => setExpandedCardId(isOpen ? null : m.id)}
                            className="flex w-full min-w-0 flex-1 items-start gap-2.5 text-left sm:items-center sm:gap-3"
                          >
                            <span className="mt-1 shrink-0 text-lg sm:mt-0">{medal}</span>
                            {m.pol.photoUrl && (
                              <img
                                src={m.pol.photoUrl}
                                alt={m.pol.name}
                                className="h-11 w-11 shrink-0 rounded-xl object-cover object-top"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-extrabold text-white">{m.pol.name}</p>
                              <p className="mt-0.5 text-[11px] leading-snug text-white/55">
                                {m.pol.role} · Coinciden en {m.matchedCount}/{m.documentedCount} tesis documentadas
                              </p>
                              {m.matchedTheses.length > 0 && (
                                <p className="mt-1 text-[11px] leading-snug text-emerald-300/90">
                                  Coinciden en: {m.matchedTheses.slice(0, 2).map((t) => t.short).join(' · ')}
                                </p>
                              )}
                            </div>
                          </button>

                          <div className="flex w-full items-center justify-between gap-3 border-t border-white/[0.06] pt-2.5 sm:w-auto sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
                            <div className="flex items-center gap-2 sm:block sm:text-right">
                              <span className="text-sm font-black text-brand-300">{m.pct}%</span>
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10 sm:mt-0.5 sm:w-16">
                                <div className="h-full rounded-full bg-brand-400" style={{ width: `${m.pct}%` }} />
                              </div>
                            </div>
                            <Link
                              to={`/perfiles/${m.id}?desde=brujula`}
                              className="shrink-0 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-bold text-white/85 hover:border-brand-400/50 hover:text-white"
                            >
                              Ver ficha
                            </Link>
                          </div>
                        </div>

                        {/* Detalle expandible tesis por tesis */}
                        {isOpen && (
                          <div className="mt-3 space-y-2 border-t border-white/[0.08] pt-3">
                            {m.matchedTheses.slice(0, 4).map((t) => (
                              <div key={t.id} className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-2.5 text-[11px]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-emerald-200">
                                    <CheckCircle2 size={11} className="mr-1 inline" /> {t.short}
                                  </span>
                                  <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                                    {formatPosLabel(t.candPos)}
                                  </span>
                                </div>
                                <p className="mt-1 text-white/75">{t.evidence}</p>
                              </div>
                            ))}
                            {m.conflictTheses.slice(0, 2).map((t) => (
                              <div key={t.id} className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-2.5 text-[11px]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-amber-200">
                                    <AlertCircle size={11} className="mr-1 inline" /> Choque: {t.short}
                                  </span>
                                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                                    Vos: {formatUserAnswerLabel(t.userVal)} · Él/Ella: {formatPosLabel(t.candPos)}
                                  </span>
                                </div>
                                <p className="mt-1 text-white/75">{t.evidence}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Polo opuesto + Compartir */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {opposite && (
                  <div className="card flex items-center justify-between gap-3 border-rose-400/25 bg-rose-500/[0.06] p-3.5">
                    <div className="flex items-center gap-2.5">
                      {opposite.pol.photoUrl && (
                        <img
                          src={opposite.pol.photoUrl}
                          alt={opposite.pol.name}
                          className="h-10 w-10 rounded-full object-cover object-top"
                        />
                      )}
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                          Tu polo opuesto ({opposite.pct}%)
                        </p>
                        <p className="text-xs font-extrabold text-white">{opposite.pol.name}</p>
                      </div>
                    </div>
                    <Link
                      to={`/comparar/${winner.id}-vs-${opposite.id}`}
                      className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-100 hover:bg-rose-500/25"
                    >
                      Ver choque →
                    </Link>
                  </div>
                )}

                <div className="card flex flex-wrap items-center justify-between gap-2 border-white/10 bg-white/[0.03] p-3.5">
                  <button
                    type="button"
                    onClick={handleDownloadCard}
                    disabled={downloading}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-400 px-3 py-2 text-xs font-extrabold text-ink-950 hover:bg-brand-300 disabled:opacity-50"
                  >
                    <Download size={14} /> {downloading ? 'Generando…' : 'Bajar tarjeta PNG'}
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-bold text-white/85 hover:bg-white/10"
                  >
                    {copied ? <Check size={14} /> : <Share2 size={14} />}
                    {copied ? 'Copiado' : 'Compartir'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="card p-6 text-center">
              <p className="text-sm text-white/75">No respondiste suficientes tesis para calcular tu podio.</p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-3 rounded-xl bg-brand-400 px-4 py-2 text-xs font-extrabold text-ink-950"
              >
                Empezar de nuevo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
