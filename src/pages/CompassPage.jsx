import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Download,
  RotateCcw,
  Scale,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { COMPASS_QUESTIONS, computeCompassMatches } from '../data/compassData';
import { generateCompassCardBlob } from '../lib/compassShareCard';
import { useData } from '../lib/DataContext';
import { useIdeologyOverrides } from '../lib/useIdeologyOverrides';
import { usePageMeta } from '../lib/usePageMeta';

const AXIS_LABEL = Object.fromEntries(COMPASS_QUESTIONS.map((q) => [q.id, q.axis]));

export default function CompassPage() {
  usePageMeta({
    title: 'Brújula ¿A quién voto? Test político independiente | VotoClaro',
    description:
      'Respondé 8 preguntas concretas sobre economía, trabajo, tarifas, educación y seguridad para ver con qué dirigentes argentinos coincidís más según sus posturas verificadas. Sin baits, sin fakes, sin mentiras ni manipulaciones.',
    path: '/brujula',
  });

  const navigate = useNavigate();
  const { politiciansById } = useData();
  const overrides = useIdeologyOverrides();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [weights, setWeights] = useState({});
  const [showWeights, setShowWeights] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);

  const current = COMPASS_QUESTIONS[step];
  const answeredCount = Object.keys(answers).filter((k) => typeof answers[k] === 'number').length;

  const matches = useMemo(() => {
    if (!done) return [];
    return computeCompassMatches(answers, overrides, weights).map((m) => ({
      ...m,
      pol: politiciansById?.[m.id] || { id: m.id, name: m.id, role: '' },
    }));
  }, [done, answers, overrides, weights, politiciansById]);

  const handleChoose = (val) => {
    const nextAnswers = { ...answers, [current.id]: val };
    setAnswers(nextAnswers);
    try {
      localStorage.setItem('vc_compass_answers_v1', JSON.stringify(nextAnswers));
    } catch {
      // ignore
    }
    if (step + 1 < COMPASS_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      setDone(true);
    }
  };

  const handleSkip = () => {
    const nextAnswers = { ...answers };
    delete nextAnswers[current.id];
    setAnswers(nextAnswers);
    if (step + 1 < COMPASS_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      setDone(true);
    }
  };

  const reset = () => {
    setAnswers({});
    setWeights({});
    setStep(0);
    setDone(false);
    setShowAll(false);
    setShowWeights(false);
    setCopied(false);
  };

  const handleDownloadCard = async () => {
    if (downloadingCard || matches.length === 0) return;
    setDownloadingCard(true);
    try {
      const blob = await generateCompassCardBlob({
        matches,
        answeredCount,
        axisLabels: AXIS_LABEL,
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

  const top1 = matches[0];
  const top2 = matches[1];
  const shareText = top1
    ? `Hice la brújula de aquienvoto.com.ar (sin baits ni fakes) y mis mayores coincidencias fueron: 1° ${top1.pol.name} (${top1.pct}%)${top2 ? `, 2° ${top2.pol.name} (${top2.pct}%)` : ''}. Probalo acá: https://aquienvoto.com.ar/brujula`
    : 'Probá la brújula política independiente de aquienvoto.com.ar: https://aquienvoto.com.ar/brujula';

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
        // user cancelled or unavailable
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
          to="/comparar"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:border-brand-400/40 hover:text-white"
        >
          <Scale size={14} /> Comparar cara a cara
        </Link>
      </div>

      {/* Cabecera */}
      <header className="mb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          <Compass size={13} /> Brújula ciudadana · 8 preguntas
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          ¿A quién voto?
        </h1>
        <p className="mt-1.5 text-xs text-white/60 sm:text-sm">
          Sin baits, sin fakes, sin mentiras ni manipulaciones. Cruzamos tus respuestas con las posturas públicas verificadas de los 18 dirigentes.
        </p>
      </header>

      {!done ? (
        <section className="card space-y-5 p-5 sm:p-7">
          {/* Barra de progreso */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-white/55">
              <span className="text-brand-300">{current.axis}</span>
              <span>
                Pregunta {step + 1} de {COMPASS_QUESTIONS.length}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-brand-400 transition-all duration-300"
                style={{ width: `${((step + 1) / COMPASS_QUESTIONS.length) * 100}%` }}
              />
            </div>
          </div>

          <h2 className="text-base font-extrabold leading-snug text-white sm:text-xl">
            {current.question}
          </h2>

          <div className="space-y-2.5">
            {current.options.map((opt) => {
              const selected = answers[current.id] === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleChoose(opt.value)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs leading-relaxed transition sm:text-sm ${
                    selected
                      ? 'border-brand-400 bg-brand-400/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/85 hover:border-brand-400/50 hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                      selected ? 'border-brand-400 bg-brand-400 text-ink-950' : 'border-white/25'
                    }`}
                  >
                    {selected && <Check size={10} />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="btn-ghost py-2 text-xs disabled:opacity-30"
            >
              Anterior
            </button>
            <button type="button" onClick={handleSkip} className="btn-ghost py-2 text-xs text-white/55">
              Me da igual / Saltar <ArrowRight size={13} />
            </button>
          </div>
        </section>
      ) : (
        <section className="space-y-5">
          {answeredCount === 0 ? (
            <div className="card p-6 text-center">
              <p className="text-sm text-white/75">Saltaste todas las preguntas. Respondé al menos una para calcular coincidencias.</p>
              <button type="button" onClick={reset} className="btn-primary mt-4 text-xs">
                <RotateCcw size={13} /> Empezar de nuevo
              </button>
            </div>
          ) : (
            <>
              <div className="card border-brand-400/25 bg-gradient-to-br from-brand-400/[0.08] via-white/[0.02] to-violet-500/[0.06] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-brand-300">
                      Tus mayores coincidencias ({answeredCount}/8 respuestas)
                    </p>
                    <h2 className="mt-0.5 text-lg font-extrabold text-white sm:text-xl">
                      Top 3 según tus posturas
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadCard}
                      disabled={downloadingCard}
                      className="btn-primary py-2 text-xs"
                    >
                      <Download size={13} />
                      {downloadingCard ? 'Generando…' : 'Tarjeta PNG'}
                    </button>
                    <button type="button" onClick={handleShare} className="btn-ghost py-2 text-xs">
                      {copied ? <Check size={13} /> : <Share2 size={13} />}
                      {copied ? 'Copiado' : 'Compartir texto'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowWeights((v) => !v)}
                      className={`btn-ghost py-2 text-xs ${showWeights ? 'border-brand-400/50 text-brand-200' : ''}`}
                    >
                      <SlidersHorizontal size={13} /> Prioridades
                    </button>
                    <button type="button" onClick={reset} className="btn-ghost py-2 text-xs">
                      <RotateCcw size={13} /> Rehacer
                    </button>
                  </div>
                </div>

                {/* Peso temático opcional (metodología Vote Compass) */}
                {showWeights && (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-3.5">
                    <p className="text-[11px] font-bold text-brand-200">
                      ¿Qué temas pesan más en tu voto? (recalcula tu afinidad al instante)
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {COMPASS_QUESTIONS.filter((q) => typeof answers[q.id] === 'number').map((q) => {
                        const w = weights[q.id] ?? 1;
                        return (
                          <div
                            key={q.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-1.5"
                          >
                            <span className="truncate text-[11px] font-semibold text-white/80">{q.axis}</span>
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

                <div className="mt-5 space-y-3">
                  {(showAll ? matches : matches.slice(0, 3)).map((m, idx) => (
                    <div
                      key={m.id}
                      className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/35 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-5 text-center text-xs font-extrabold text-white/45">
                          #{idx + 1}
                        </span>
                        <img
                          src={`/avatars/${m.id}.jpg?v=2`}
                          alt={m.pol.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-white/15 object-cover object-top"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/perfiles/${m.id}`}
                            className="text-sm font-extrabold text-white hover:text-brand-300"
                          >
                            {m.pol.name}
                          </Link>
                          {m.pol.role && (
                            <p className="truncate text-[11px] text-white/55">
                              {m.pol.role}
                              {m.sourcesCount > 0 ? ` · ${m.sourcesCount} fuentes` : ''}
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
                          to={`/perfiles/${m.id}`}
                          className="shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-bold text-white/85 hover:border-brand-400/50 hover:text-white"
                        >
                          Ver ficha
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAll((v) => !v)}
                    className="text-xs font-bold text-brand-300 hover:text-brand-200"
                  >
                    {showAll ? 'Mostrar solo el Top 3' : `Ver afinidad con los ${matches.length} dirigentes`}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/mapa"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-400 hover:text-ink-950"
                    >
                      Ver mi punto en el Mapa 2D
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
                Nota metodológica: esta brújula no recomienda votos ni califica ideas. Solo mide distancia matemática entre tus respuestas y las posturas públicas documentadas en las fichas verificables de cada dirigente.
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
