import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BetaTrainingNotice from '../components/BetaTrainingNotice';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Download,
  Flame,
  RotateCcw,
  Scale,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { COMPASS_QUESTIONS, computeCompassMatches } from '../data/compassData';
import { generateCompassCardBlob } from '../lib/compassShareCard';
import { useData } from '../lib/DataContext';
import { useIdeologyOverrides } from '../lib/useIdeologyOverrides';
import { usePageMeta } from '../lib/usePageMeta';

const AXIS_LABEL = Object.fromEntries(COMPASS_QUESTIONS.map((q) => [q.id, q.axis]));
const COMPASS_STATE_KEY = 'vc_compass_state_v3';

function loadSavedCompassState() {
  try {
    const raw = localStorage.getItem(COMPASS_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed.multiSelections || {}).length > 0) {
        return parsed;
      }
    }
    // Migración automática desde la versión anterior (`vc_compass_answers_v1`)
    const legacyRaw = localStorage.getItem('vc_compass_answers_v1');
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy && typeof legacy === 'object' && Object.keys(legacy).length > 0) {
        const multiSelections = {};
        for (const [k, v] of Object.entries(legacy)) {
          if (typeof v === 'number') multiSelections[k] = [v];
        }
        return {
          step: COMPASS_QUESTIONS.length - 1,
          multiSelections,
          done: Object.keys(multiSelections).length > 0,
          weights: {},
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

const AXIS_EMOJI = {
  estado: '🏛️',
  industria: '🏭',
  trabajo: '🛠️',
  tarifas: '💡',
  educacion: '🎓',
  seguridad: '🛡️',
  exterior: '🌎',
  deuda: '💵',
};

/** Calcula un arquetipo ciudadano divertido y respetuoso según las respuestas del jugador. */
function computeArchetype(answers) {
  const econKeys = ['estado', 'industria', 'trabajo', 'tarifas', 'deuda'];
  const econVals = econKeys.map((k) => answers[k]).filter((v) => typeof v === 'number');
  const econAvg = econVals.length ? econVals.reduce((a, b) => a + b, 0) / econVals.length : 0;
  const seg = typeof answers.seguridad === 'number' ? answers.seguridad : 0;
  const ind = typeof answers.industria === 'number' ? answers.industria : econAvg;

  // Chequeo de mezcla transversal (posturas de ambos polos)
  const allVals = Object.values(answers).filter((v) => typeof v === 'number');
  const hasStrongPos = allVals.some((v) => v >= 1.5);
  const hasStrongNeg = allVals.some((v) => v <= -1.5);

  if (econAvg >= 1.35) {
    return {
      emoji: '⚡',
      title: 'Liberal de Shock',
      tagline: 'Estado mínimo, desregulación rápida y precios libres.',
      desc: 'Priorizás achicar el gasto público, abrir la economía y terminar con las regulaciones estatales.',
    };
  }
  if (econAvg >= 0.55) {
    return {
      emoji: '🧭',
      title: 'Pragmático de Mercado',
      tagline: 'Orden fiscal, reglas claras y apertura ordenada.',
      desc: 'Buscás equilibrio en las cuentas y protagonismo privado, pero con reformas graduales e institucionales.',
    };
  }
  if (econAvg <= -1.35 && seg <= -0.5) {
    return {
      emoji: '✊',
      title: 'Progresista de Derechos',
      tagline: 'Estado garante, salario protegido y derechos ampliados.',
      desc: 'Ponés el acento en la educación y salud públicas, la redistribución del ingreso y el control civil.',
    };
  }
  if (ind <= -1 && seg >= 0.5) {
    return {
      emoji: '🏭',
      title: 'Industrialista con Orden',
      tagline: 'Producción nacional, cuidado PyME y firmeza en la calle.',
      desc: 'Combinás defensa fuerte de la industria local y el mercado interno con una postura firme en seguridad.',
    };
  }
  if (hasStrongPos && hasStrongNeg) {
    return {
      emoji: '🧩',
      title: 'Votante Inclasiﬁcable',
      tagline: 'Rompés la grieta: mezclás ideas de distintos polos.',
      desc: 'No te casa ninguna etiqueta partidaria: elegís soluciones distintas según cada problema concreto.',
    };
  }
  if (econAvg <= -0.5) {
    return {
      emoji: '🏗️',
      title: 'Desarrollista Social',
      tagline: 'Estado activo, mercado interno y obra pública.',
      desc: 'Creés que el Estado debe impulsar la producción, cuidar las tarifas y sostener el poder adquisitivo.',
    };
  }
  return {
    emoji: '⚖️',
    title: 'Centro Equilibrado',
    tagline: 'Ni extremos ni recetas rígidas: buscás consensos.',
    desc: 'Preferís soluciones intermedias que combinen responsabilidad fiscal con contención social.',
  };
}

export default function CompassPage() {
  usePageMeta({
    title: 'Brújula ¿A quién voto? Juego político interactivo | A Quién Voto',
    description:
      'Jugá la brújula de 8 rondas sobre economía, trabajo, tarifas, educación y seguridad. Mirá el radar en vivo, descubrí tu arquetipo de votante y compartí tu tarjeta PNG. Sin baits, sin fakes, sin mentiras ni manipulaciones.',
    path: '/brujula',
  });

  const navigate = useNavigate();
  const { politiciansById } = useData();
  const overrides = useIdeologyOverrides();
  const initialSaved = useMemo(() => loadSavedCompassState(), []);
  const [step, setStep] = useState(() => Number(initialSaved?.step) || 0);
  // multiSelections: { [questionId]: number[] } — permite elegir 1 o más opciones por ronda
  const [multiSelections, setMultiSelections] = useState(() => initialSaved?.multiSelections || {});
  const [done, setDone] = useState(() => Boolean(initialSaved?.done));
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [weights, setWeights] = useState(() => initialSaved?.weights || {});
  const [showWeights, setShowWeights] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);

  // Guardar automáticamente el estado completo de la Brújula para que persista al salir y volver
  useEffect(() => {
    try {
      localStorage.setItem(
        COMPASS_STATE_KEY,
        JSON.stringify({ step, multiSelections, done, weights }),
      );
    } catch {
      // ignore
    }
  }, [step, multiSelections, done, weights]);

  const current = COMPASS_QUESTIONS[step];

  // Convierte selecciones múltiples en un puntaje promedio por eje (-2..+2) para Radar, Podio y Mapa
  const answers = useMemo(() => {
    const out = {};
    for (const [qId, vals] of Object.entries(multiSelections)) {
      if (Array.isArray(vals) && vals.length > 0) {
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        out[qId] = Math.round(avg * 100) / 100;
      }
    }
    return out;
  }, [multiSelections]);

  const currentSelected = multiSelections[current?.id] || [];
  const answeredCount = Object.keys(answers).length;

  // Radar en vivo: calcula el Top 3 parcial mientras jugás (¡carrera en tiempo real!)
  const liveMatches = useMemo(() => {
    if (answeredCount === 0) return [];
    return computeCompassMatches(answers, overrides, weights).map((m) => ({
      ...m,
      pol: politiciansById?.[m.id] || { id: m.id, name: m.id, role: '' },
    }));
  }, [answers, answeredCount, overrides, weights, politiciansById]);

  const matches = done ? liveMatches : [];
  const archetype = useMemo(() => (done ? computeArchetype(answers) : null), [done, answers]);
  const opposite = matches.length >= 2 ? matches[matches.length - 1] : null;

  const persistAnswers = (nextMulti) => {
    const out = {};
    for (const [qId, vals] of Object.entries(nextMulti)) {
      if (Array.isArray(vals) && vals.length > 0) {
        out[qId] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      }
    }
    try {
      localStorage.setItem('vc_compass_answers_v1', JSON.stringify(out));
    } catch {
      // ignore
    }
  };

  const handleToggleOption = (val) => {
    const prev = multiSelections[current.id] || [];
    const exists = prev.includes(val);
    const nextVals = exists ? prev.filter((v) => v !== val) : [...prev, val];
    const nextMulti = { ...multiSelections, [current.id]: nextVals };
    if (nextVals.length === 0) delete nextMulti[current.id];
    setMultiSelections(nextMulti);
    persistAnswers(nextMulti);
  };

  const handleNext = () => {
    if (step + 1 < COMPASS_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      setDone(true);
    }
  };

  const handleSkip = () => {
    const nextMulti = { ...multiSelections };
    delete nextMulti[current.id];
    setMultiSelections(nextMulti);
    persistAnswers(nextMulti);
    handleNext();
  };

  // Atajos de teclado 1–4 para marcar/desmarcar y Enter para avanzar
  useEffect(() => {
    if (done || !current) return undefined;
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (e.key === 'Enter' && (multiSelections[current.id]?.length || 0) > 0) {
        e.preventDefault();
        handleNext();
        return;
      }
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && current.options[idx]) {
        e.preventDefault();
        handleToggleOption(current.options[idx].value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reset = () => {
    setMultiSelections({});
    setWeights({});
    setStep(0);
    setDone(false);
    setShowAll(false);
    setShowWeights(false);
    setCopied(false);
    try {
      localStorage.removeItem(COMPASS_STATE_KEY);
      localStorage.removeItem('vc_compass_answers_v1');
    } catch {
      // ignore
    }
  };

  const top1 = matches[0];
  const top2 = matches[1];
  const shareText = top1
    ? `${archetype?.emoji || '🧭'} Me salió "${archetype?.title || 'Mi Brújula'}" en aquienvoto.com.ar (sin baits ni fakes). Top coincidencias: 1° ${top1.pol.name} (${top1.pct}%)${top2 ? `, 2° ${top2.pol.name} (${top2.pct}%)` : ''}${opposite ? ` · Polo opuesto: ${opposite.pol.name} (${opposite.pct}%)` : ''}. ¿A vos quién te sale? https://aquienvoto.com.ar/brujula`
    : 'Probá la brújula política interactiva de aquienvoto.com.ar: https://aquienvoto.com.ar/brujula';

  const handleDownloadCard = async () => {
    if (downloadingCard || matches.length === 0) return;
    setDownloadingCard(true);
    try {
      const blob = await generateCompassCardBlob({
        matches,
        answeredCount,
        axisLabels: AXIS_LABEL,
        archetype,
      });
      if (!blob) return;
      const file = new File([blob], 'mi-brujula-aquienvoto.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Mi resultado en aquienvoto.com.ar',
            text: shareText,
          });
          return;
        } catch {
          // fallback a descarga directa
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mi-brujula-aquienvoto.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setDownloadingCard(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mi resultado en la Brújula ¿A quién voto?',
          text: shareText,
          url: 'https://aquienvoto.com.ar/brujula',
        });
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

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
      <div className="mb-5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <Link
          to="/mapa"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:border-brand-400/40 hover:text-white"
        >
          <Scale size={14} /> Espectro y votos
        </Link>
      </div>

      {/* Cabecera */}
      <header className="mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          <Compass size={13} /> Desafío ciudadano · 8 rondas · Beta
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          ¿A quién voto?
        </h1>
        <p className="mt-1 text-xs text-white/60 sm:text-sm">
          Sin baits, sin fakes, sin mentiras ni manipulaciones. Elegí tu postura en cada tema y mirá quién lidera tu radar en tiempo real.
        </p>
      </header>

      <BetaTrainingNotice featureName="La Brújula ciudadana" />

      {!done ? (
        <div className="space-y-3.5">
          {/* Radar en vivo (carrera en tiempo real mientras respondés) */}
          <div className="card flex flex-wrap items-center justify-between gap-2 border-brand-400/20 bg-brand-400/[0.05] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-brand-200">
              <Flame size={14} className="text-amber-300" />
              <span>{answeredCount === 0 ? 'Radar en vivo' : 'Liderando tu afinidad ahora:'}</span>
            </div>

            {answeredCount === 0 ? (
              <span className="text-[11px] text-white/50">Respondé la ronda 1 para ver quién pica en punta</span>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {liveMatches.slice(0, 3).map((m, i) => (
                  <div
                    key={m.id}
                    className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold transition-all ${
                      i === 0
                        ? 'border-brand-400/50 bg-brand-400/15 text-white'
                        : 'border-white/10 bg-black/35 text-white/75'
                    }`}
                  >
                    <img
                      src={`/avatars/${m.id}.jpg?v=2`}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover object-top"
                    />
                    <span>{m.pol.name.split(' ').slice(-1)[0]}</span>
                    <span className="tabular-nums text-brand-300">{m.pct}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tarjeta de la ronda actual */}
          <section key={current.id} className="card animate-fade-up space-y-5 p-5 sm:p-7">
            {/* Progreso por rondas con emojis */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-1">
                {COMPASS_QUESTIONS.map((q, idx) => {
                  const isDone = typeof answers[q.id] === 'number';
                  const isCurr = idx === step;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setStep(idx)}
                      title={q.axis}
                      className={`flex h-7 flex-1 items-center justify-center rounded-lg border text-xs transition ${
                        isCurr
                          ? 'border-brand-400 bg-brand-400/20 text-white scale-105'
                          : isDone
                            ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200'
                            : 'border-white/[0.08] bg-white/[0.02] text-white/40 hover:text-white/75'
                      }`}
                    >
                      <span>{AXIS_EMOJI[q.id] || idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-white/55">
                <span className="text-brand-300">
                  {AXIS_EMOJI[current.id]} {current.axis}
                </span>
                <span>
                  Ronda {step + 1} de {COMPASS_QUESTIONS.length}
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-base font-extrabold leading-snug text-white sm:text-xl">
                {current.question}
              </h2>
              <p className="mt-1 text-[11px] font-medium text-white/50">
                Podés elegir una o varias opciones si coincidís con más de una.
              </p>
            </div>

            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                const selected = currentSelected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleToggleOption(opt.value)}
                    aria-pressed={selected}
                    className={`group flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs leading-relaxed transition active:scale-[0.99] sm:text-sm ${
                      selected
                        ? 'border-brand-400 bg-brand-400/15 text-white shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                        : 'border-white/10 bg-white/[0.03] text-white/85 hover:border-brand-400/50 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border font-mono text-[10px] font-bold transition ${
                        selected
                          ? 'border-brand-400 bg-brand-400 text-ink-950'
                          : 'border-white/20 bg-black/30 text-white/55 group-hover:border-brand-400/60 group-hover:text-brand-200'
                      }`}
                    >
                      {selected ? <Check size={11} /> : idx + 1}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="btn-ghost py-2 text-xs disabled:opacity-30"
              >
                Anterior
              </button>
              <span className="hidden text-[10px] text-white/35 sm:inline">
                Teclas 1–4 para marcar · Enter para seguir
              </span>
              {currentSelected.length > 0 ? (
                <button type="button" onClick={handleNext} className="btn-primary py-2 text-xs">
                  {step + 1 < COMPASS_QUESTIONS.length ? 'Siguiente ronda' : 'Ver mi resultado'}{' '}
                  <ArrowRight size={13} />
                </button>
              ) : (
                <button type="button" onClick={handleSkip} className="btn-ghost py-2 text-xs text-white/55">
                  Me da igual / Saltar <ArrowRight size={13} />
                </button>
              )}
            </div>
          </section>
        </div>
      ) : (
        <section className="animate-fade-up space-y-5">
          {answeredCount === 0 ? (
            <div className="card p-6 text-center">
              <p className="text-sm text-white/75">Saltaste todas las rondas. Respondé al menos una para calcular tu resultado.</p>
              <button type="button" onClick={reset} className="btn-primary mt-4 text-xs">
                <RotateCcw size={13} /> Empezar de nuevo
              </button>
            </div>
          ) : (
            <>
              {/* Tarjeta revelación: Tu Arquetipo de Votante */}
              {archetype && (
                <div className="card relative overflow-hidden border-brand-400/35 bg-gradient-to-br from-brand-400/[0.14] via-violet-500/[0.08] to-black/50 p-5 text-center sm:p-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/40 bg-black/40 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand-200">
                    <Sparkles size={12} /> Tu perfil ciudadano ({answeredCount}/8 rondas)
                  </span>
                  <p className="mt-3 text-4xl">{archetype.emoji}</p>
                  <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {archetype.title}
                  </h2>
                  <p className="mt-1 text-xs font-bold text-brand-200 sm:text-sm">{archetype.tagline}</p>
                  <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-white/75">{archetype.desc}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadCard}
                      disabled={downloadingCard}
                      className="btn-primary py-2 text-xs"
                    >
                      <Download size={13} />
                      {downloadingCard ? 'Generando…' : 'Descargar tarjeta PNG'}
                    </button>
                    <button type="button" onClick={handleShare} className="btn-ghost py-2 text-xs">
                      {copied ? <Check size={13} /> : <Share2 size={13} />}
                      {copied ? 'Copiado para WhatsApp/X' : 'Desafiar amigos'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowWeights((v) => !v)}
                      className={`btn-ghost py-2 text-xs ${showWeights ? 'border-brand-400/50 text-brand-200' : ''}`}
                    >
                      <SlidersHorizontal size={13} /> Prioridades
                    </button>
                    <button type="button" onClick={reset} className="btn-ghost py-2 text-xs">
                      <RotateCcw size={13} /> Jugar otra vez
                    </button>
                  </div>
                </div>
              )}

              {/* Podio Top 3 + Prioridades */}
              <div className="card border-white/12 bg-white/[0.03] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <Trophy size={16} className="text-amber-300" />
                  <h3 className="text-base font-extrabold text-white sm:text-lg">
                    Tu podio de coincidencias
                  </h3>
                </div>

                {/* Peso temático opcional */}
                {showWeights && (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-3.5">
                    <p className="text-[11px] font-bold text-brand-200">
                      ¿Qué temas pesan más en tu voto? (recalcula tu podio al instante)
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {COMPASS_QUESTIONS.filter((q) => typeof answers[q.id] === 'number').map((q) => {
                        const w = weights[q.id] ?? 1;
                        return (
                          <div
                            key={q.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-1.5"
                          >
                            <span className="truncate text-[11px] font-semibold text-white/80">
                              {AXIS_EMOJI[q.id]} {q.axis}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              {[
                                { v: 0.5, l: 'Poco' },
                                { v: 1, l: 'Normal' },
                                { v: 2, l: 'Clave' },
                              ].map((opt) => (
                                <button
                                  key={opt.v}
                                  type="button"
                                  onClick={() => setWeights((prev) => ({ ...prev, [q.id]: opt.v }))}
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                                    w === opt.v
                                      ? 'bg-brand-400 text-ink-950'
                                      : 'bg-white/[0.05] text-white/55 hover:text-white'
                                  }`}
                                >
                                  {opt.l}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-4 space-y-3">
                  {(showAll ? matches : matches.slice(0, 3)).map((m, idx) => (
                    <div
                      key={m.id}
                      className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        idx === 0
                          ? 'border-brand-400/45 bg-brand-400/[0.08]'
                          : 'border-white/10 bg-black/35'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-center text-sm font-black text-amber-300">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                        </span>
                        <img
                          src={`/avatars/${m.id}.jpg?v=2`}
                          alt={m.pol.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-white/15 object-cover object-top"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/perfiles/${m.id}?desde=brujula`}
                            className="text-sm font-extrabold text-white hover:text-brand-300"
                          >
                            {m.pol.name}
                          </Link>
                          {m.pol.role && (
                            <p className="truncate text-[11px] text-white/55">
                              {m.pol.role}
                              {typeof m.agreedCount === 'number'
                                ? ` · Coinciden en ${m.agreedCount}/${m.answeredTotal} temas`
                                : ''}
                            </p>
                          )}
                          <p className="mt-1 text-[10px] text-white/55">
                            <span className="font-semibold text-emerald-300">Coinciden en:</span>{' '}
                            <span className="text-white/80">
                              {m.closestAxes.map((a) => AXIS_LABEL[a] || a).join(' · ')}
                            </span>
                          </p>
                          {m.furthestAxis && m.furthestDiff >= 1.5 && (
                            <p className="mt-0.5 text-[10px] text-white/50">
                              <span className="font-semibold text-amber-300">Mayor diferencia:</span>{' '}
                              {AXIS_LABEL[m.furthestAxis] || m.furthestAxis}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="w-28 sm:w-32">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-white/50">Afinidad</span>
                            <span className="tabular-nums text-brand-300">{m.pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-brand-400"
                              style={{ width: `${m.pct}%` }}
                            />
                          </div>
                        </div>
                        <Link
                          to={`/perfiles/${m.id}?desde=brujula`}
                          className="shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-bold text-white/85 hover:border-brand-400/50 hover:text-white"
                        >
                          Ver ficha
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tu polo opuesto (lo que más genera charla y debate) */}
                {opposite && !showAll && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/[0.06] p-3.5">
                    <div className="flex items-center gap-3">
                      <Zap size={16} className="shrink-0 text-rose-300" />
                      <img
                        src={`/avatars/${opposite.id}.jpg?v=2`}
                        alt={opposite.pol.name}
                        className="h-10 w-10 shrink-0 rounded-full border border-rose-400/40 object-cover object-top"
                      />
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                          Tu polo opuesto ({opposite.pct}% afinidad)
                        </p>
                        <p className="text-xs font-bold text-white">{opposite.pol.name}</p>
                      </div>
                    </div>
                    {top1 && (
                      <Link
                        to={`/comparar/${top1.id}-vs-${opposite.id}`}
                        className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                      >
                        Ver choque vs. {top1.pol.name.split(' ')[0]} →
                      </Link>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAll((v) => !v)}
                    className="text-xs font-bold text-brand-300 hover:text-brand-200"
                  >
                    {showAll ? 'Mostrar solo el podio' : `Ver ranking completo (${matches.length} dirigentes)`}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/mapa"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-400 hover:text-ink-950"
                    >
                      Ver mi punto en el Espectro
                    </Link>
                    {top1 && top2 && (
                      <Link
                        to={`/comparar/${top1.id}-vs-${top2.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200 hover:bg-brand-400 hover:text-ink-950"
                      >
                        <Scale size={13} /> Comparar {top1.pol.name.split(' ')[0]} vs. {top2.pol.name.split(' ')[0]}
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-center text-[11px] leading-relaxed text-white/45">
                Nota metodológica: esta brújula no recomienda votos ni califica ideas. Solo mide distancia matemática entre tus respuestas y las posturas públicas documentadas en las fichas verificables y votos en leyes clave.
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
