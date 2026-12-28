import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitCompareArrows,
  MessageSquareQuote,
  Play,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { STANDARD_AXES } from '../../shared/analysisSchema';
import { formatDateEs } from '../../shared/publishMeta';
import { isSafeHttpUrl } from '../lib/video';
import AudioSummaryPlayer from './AudioSummaryPlayer';
import ClaimFeedbackBar from './ClaimFeedbackBar';

const AXIS_META = Object.fromEntries(STANDARD_AXES.map((a) => [a.id, a]));

const CLARITY_STYLE = {
  Clara: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
  Ambigua: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  'En evolución': 'border-sky-400/35 bg-sky-400/15 text-sky-200',
  'Sin datos': 'border-white/10 bg-white/5 text-white/45',
};

const VERDICT_STYLE = {
  Consistente: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
  'Matizó postura': 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  Matizó: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  'Cambio de postura': 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  Contradicción: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
};

const PROMISE_STYLE = {
  Vigente: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
  'En curso': 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  Parcial: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  Cumplida: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
  Incumplida: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  Contradicha: 'border-rose-400/45 bg-rose-500/20 text-rose-200',
  'Sin datos': 'border-white/15 bg-white/5 text-white/55',
};

export function SourcesSummaryBadge({ notebook }) {
  const count = Number(notebook?.sourcesCount ?? notebook?.sourceCount ?? 0);
  const hasSources = Boolean(notebook && (count > 0 || notebook.analyzedAt));
  if (!hasSources) return null;

  const hasUrl = isSafeHttpUrl(notebook?.notebookUrl);
  return (
    <div className="mt-3 inline-flex flex-wrap items-center gap-2 text-xs text-white/55">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">
        <ShieldCheck size={12} className="text-brand-400" />
        {count > 0 ? `${count} fuentes verificadas` : 'Fuentes verificadas'}
        {notebook.analyzedAt ? ` · ${formatDateEs(notebook.analyzedAt)}` : ''}
      </span>
      {hasUrl && (
        <a
          href={notebook.notebookUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-white/80 transition hover:bg-white/10"
        >
          Ver fuentes <ExternalLink size={11} />
        </a>
      )}
    </div>
  );
}

function PlayClipButton({ statementId, onPlayStatement, label = 'Ver video' }) {
  if (!statementId || !onPlayStatement) return null;
  return (
    <button
      type="button"
      onClick={() => onPlayStatement(statementId)}
      className="inline-flex items-center gap-1.5 rounded-full bg-brand-400/20 px-2.5 py-1 text-[11px] font-bold text-brand-300 transition hover:bg-brand-400/30 active:scale-95"
    >
      <Play size={11} className="fill-current" /> {label}
    </button>
  );
}

const MEASURE_SIGNAL_STYLE = {
  favorable: {
    dot: 'bg-emerald-400',
    badge: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
    label: 'A favor',
  },
  mixto: {
    dot: 'bg-amber-400',
    badge: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    label: 'En debate',
  },
  alerta: {
    dot: 'bg-rose-400',
    badge: 'border-rose-400/30 bg-rose-500/15 text-rose-200',
    label: 'Alerta',
  },
};

const GENERIC_WORDS = new Set([
  'para', 'como', 'entre', 'sobre', 'desde', 'hasta', 'contra', 'segun', 'durante',
  'espacio', 'propone', 'defiende', 'critica', 'rechaza', 'datos', 'real', 'anos',
  'deficit', 'superavit', 'fiscal', 'publico', 'publica', 'nacional', 'economia',
  'trabajo', 'salud', 'educacion', 'seguridad', 'estado', 'gobierno', 'pais',
]);

function normMatchText(s = '') {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractYears(s = '') {
  return [...new Set((String(s).match(/\b(19\d{2}|20\d{2})\b/g) || []))];
}

function scorePair(measureText, candidateText) {
  const mYears = extractYears(measureText);
  const cYears = extractYears(candidateText);
  // Si la tarjeta habla de un año concreto (ej. 2009) y la evidencia habla de otros años (ej. 2025/2026) sin mencionar 2009, descartar
  if (mYears.length > 0 && cYears.length > 0 && !mYears.some((y) => cYears.includes(y))) {
    return 0;
  }

  const nm = normMatchText(measureText);
  const nc = normMatchText(candidateText);
  const cWordSet = new Set(nc.split(/[^a-z0-9%,.]+/).filter(Boolean));
  const tokens = [
    ...new Set(
      nm
        .split(/[^a-z0-9%,.]+/)
        .filter((w) => (w.length >= 4 && !GENERIC_WORDS.has(w)) || (/\d/.test(w) && w.length >= 2)),
    ),
  ];

  let score = 0;
  let matchedCount = 0;
  for (const tk of tokens) {
    // Coincidencia exacta de token (evita que "3%" matchee dentro de "98,3%")
    const exactHit = cWordSet.has(tk) || (!/\d/.test(tk) && tk.length >= 6 && nc.includes(tk));
    if (!exactHit) continue;
    const isStrong = /\d/.test(tk) || tk.length >= 7;
    score += isStrong ? 3 : 1.5;
    matchedCount += 1;
  }
  // Exigir al menos 2 coincidencias independientes para garantizar que realmente habla de lo mismo
  if (matchedCount < 2) return 0;
  return score;
}

/**
 * Asigna evidencia específica a cada tarjeta SIN duplicar la misma evidencia en 2 tarjetas del mismo eje.
 * Si una tarjeta no tiene evidencia numérica directa en `evidenceList`, busca la oración exacta en `deepAnalysis`/`stance`.
 */
function buildMeasureEvidenceMap(keyMeasures = [], evidenceList = [], deepAnalysis = '', summaryText = '') {
  // 1) Asignar cada línea de `evidenceList` SOLO a la tarjeta donde mejor encaja (anti-duplicado)
  const assigned = keyMeasures.map(() => []);
  for (const ev of evidenceList) {
    let bestIdx = -1;
    let bestScore = 0;
    keyMeasures.forEach((m, idx) => {
      const s = scorePair(m.text, ev);
      if (s > bestScore) {
        bestScore = s;
        bestIdx = idx;
      }
    });
    if (bestIdx !== -1 && assigned[bestIdx].length < 2) {
      assigned[bestIdx].push(ev);
    }
  }

  // 2) Para tarjetas sin línea directa en `evidenceList`, buscar la oración más específica del análisis (también sin repetir)
  const sentences = `${deepAnalysis || ''} ${summaryText || ''}`
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40);
  const usedSentences = new Set();

  return keyMeasures.map((m, idx) => {
    if (assigned[idx].length > 0) {
      return { items: assigned[idx], contextSentence: '' };
    }
    let bestSent = '';
    let bestScore = 0;
    for (const s of sentences) {
      if (usedSentences.has(s)) continue;
      const sc = scorePair(m.text, s);
      if (sc > bestScore) {
        bestScore = sc;
        bestSent = s;
      }
    }
    if (bestSent) usedSentences.add(bestSent);
    return { items: [], contextSentence: bestSent };
  });
}

function renderHighlightedText(text = '', queryText = '') {
  if (!text) return null;
  if (!queryText) return text;
  const sentences = String(text).split(/(?<=[.!?])\s+/);
  let bestIdx = -1;
  let bestScore = 0;
  sentences.forEach((s, idx) => {
    const sc = scorePair(queryText, s);
    if (sc > bestScore) {
      bestScore = sc;
      bestIdx = idx;
    }
  });
  if (bestIdx === -1) return text;
  return sentences.map((s, idx) => (
    <span key={idx}>
      {idx === bestIdx ? (
        <mark className="rounded bg-brand-400/25 px-1 py-0.5 text-brand-100 ring-1 ring-brand-400/40">
          {s}
        </mark>
      ) : (
        s
      )}
      {idx < sentences.length - 1 ? ' ' : ''}
    </span>
  ));
}

/** Pestaña: Mapa de posturas por los 6 ejes temáticos (con punteo rápido visual + fuentes cliqueables + desarrollo extensible) */
export function AxesPanel({
  axes = [],
  statementsById = {},
  onPlayStatement,
  audioByAxis = {},
  politicianId = '',
  politicianName = '',
}) {
  const [expanded, setExpanded] = useState({});
  const [openMeasure, setOpenMeasure] = useState({});
  const [highlightByAxis, setHighlightByAxis] = useState({});
  const deepRefs = useRef({});
  const list = axes.length ? axes : STANDARD_AXES.map((a) => ({ axisId: a.id, label: a.label, clarity: 'Sin datos' }));
  const toggleExpand = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  const toggleMeasure = (mKey) => setOpenMeasure((prev) => ({ ...prev, [mKey]: !prev[mKey] }));

  const jumpToDeepWithHighlight = (axisKey, measureText) => {
    setExpanded((prev) => ({ ...prev, [axisKey]: true }));
    setHighlightByAxis((prev) => ({ ...prev, [axisKey]: measureText }));
    setTimeout(() => {
      const el = deepRefs.current[axisKey];
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
  };

  return (
    <section className="animate-fade-up grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
      {list.map((ax) => {
        const axisKey = ax.axisId || ax.id;
        const meta = AXIS_META[axisKey] ?? { label: ax.label || axisKey, color: '#38bdf8' };
        const summaryText = ax.summary || ax.stance || '';
        const evidenceList = Array.isArray(ax.evidence) ? ax.evidence.filter(Boolean) : [];
        const keyMeasures = Array.isArray(ax.keyMeasures) ? ax.keyMeasures.filter((m) => m && m.text) : [];
        const measureEvidenceMap = buildMeasureEvidenceMap(keyMeasures, evidenceList, ax.deepAnalysis, summaryText);
        const hasDeep = Boolean(ax.deepAnalysis || evidenceList.length > 0);
        const isOpen = Boolean(expanded[axisKey]);
        const hasData = ax.clarity !== 'Sin datos' && (summaryText || ax.quote || keyMeasures.length > 0);
        const linkedStmt = ax.statementId && statementsById[ax.statementId] ? ax.statementId : null;
        const axisAudio = audioByAxis[axisKey];
        const axisAudioSrc = ax.audioUrl || axisAudio?.url || '';
        const axisAudioDur = ax.audioDurationSec || axisAudio?.durationSec || 0;
        const clarityStyle = CLARITY_STYLE[ax.clarity] ?? (ax.clarity === 'Definida' ? CLARITY_STYLE.Clara : CLARITY_STYLE['Sin datos']);

        return (
          <article key={axisKey} className={`card flex flex-col justify-between p-4 ${hasData ? '' : 'opacity-65'}`}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.color }} />
                  <h3 className="text-sm font-bold text-white">{ax.label || meta.label}</h3>
                </div>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${clarityStyle}`}>
                  {ax.clarity || 'Sin datos'}
                </span>
              </div>

              {hasData ? (
                <>
                  {/* Vista rápida en punteo clasificado (cliqueable para ver fuentes y reportar) */}
                  {keyMeasures.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {keyMeasures.map((m, idx) => {
                        const sig = MEASURE_SIGNAL_STYLE[m.signal] ?? MEASURE_SIGNAL_STYLE.mixto;
                        const mKey = `${axisKey}-${idx}`;
                        const isMeasureOpen = Boolean(openMeasure[mKey]);
                        const evMatch = measureEvidenceMap[idx] || { items: [], contextSentence: '' };
                        return (
                          <li
                            key={idx}
                            className={`overflow-hidden rounded-xl border transition ${
                              isMeasureOpen
                                ? 'border-brand-400/35 bg-brand-400/[0.06]'
                                : 'border-white/[0.06] bg-black/25 hover:border-white/15 hover:bg-white/[0.04]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleMeasure(mKey)}
                              aria-expanded={isMeasureOpen}
                              className="flex w-full items-start gap-2 px-2.5 py-2 text-left text-xs leading-snug text-white/85"
                            >
                              <span
                                className={`mt-0.5 shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${sig.badge}`}
                              >
                                {sig.label}
                              </span>
                              <span className="min-w-0 flex-1">{m.text}</span>
                              <span className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-white/40">
                                {isMeasureOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                              </span>
                            </button>

                            {isMeasureOpen && (
                              <div className="space-y-2 border-t border-white/[0.07] bg-black/30 px-3 py-2.5 text-[11px] leading-relaxed text-white/75">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                                  Fuentes y respaldo verificable ({ax.label || meta.label})
                                </p>
                                {m.source && (
                                  <p className="font-semibold text-white/90">{m.source}</p>
                                )}
                                {evMatch.items.length > 0 ? (
                                  <ul className="list-disc space-y-1 pl-4 text-white/75">
                                    {evMatch.items.map((ev, i) => (
                                      <li key={i}>{ev}</li>
                                    ))}
                                  </ul>
                                ) : evMatch.contextSentence ? (
                                  <p className="text-white/80">{evMatch.contextSentence}</p>
                                ) : summaryText ? (
                                  <p className="text-white/80">{summaryText}</p>
                                ) : null}

                                {hasDeep && (
                                  <button
                                    type="button"
                                    onClick={() => jumpToDeepWithHighlight(axisKey, m.text)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-300 hover:text-brand-200 hover:underline"
                                  >
                                    Ver y resaltar en el análisis completo de {ax.label || meta.label} ↓
                                  </button>
                                )}

                                {politicianId && (
                                  <div className="pt-1">
                                    <ClaimFeedbackBar
                                      politicianId={politicianId}
                                      politicianName={politicianName}
                                      kind={`eje_${axisKey}`}
                                      claimTitle={`${ax.label || meta.label} · ${m.text.slice(0, 80)}`}
                                      claimText={m.text}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    summaryText && <p className="mt-2.5 text-sm leading-relaxed text-white/85">{summaryText}</p>
                  )}

                  {ax.quote && (
                    <blockquote className="mt-3 rounded-xl border-l-2 border-white/25 bg-black/25 px-3 py-2 text-xs italic leading-relaxed text-white/75">
                      “{ax.quote}”
                    </blockquote>
                  )}
                  {ax.context && (
                    <div className="mt-2.5 rounded-xl border border-brand-400/20 bg-brand-400/[0.06] px-3 py-2 text-[11px] leading-relaxed text-brand-100/85">
                      <span className="font-bold text-brand-300">Contexto: </span>
                      {ax.context}
                    </div>
                  )}

                  {/* Texto extensible a demanda del usuario */}
                  {(hasDeep || (keyMeasures.length > 0 && summaryText)) && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => toggleExpand(axisKey)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-400/30 bg-brand-400/10 px-2.5 py-1 text-[11px] font-bold text-brand-200 transition hover:bg-brand-400/20"
                      >
                        {isOpen ? (
                          <>
                            Ocultar desarrollo <ChevronUp size={13} />
                          </>
                        ) : (
                          <>
                            Profundizar análisis y datos <ChevronDown size={13} />
                          </>
                        )}
                      </button>

                      {isOpen && (
                        <div
                          ref={(el) => {
                            deepRefs.current[axisKey] = el;
                          }}
                          className={`mt-2.5 space-y-2.5 rounded-xl border p-3 text-xs leading-relaxed text-white/80 transition ${
                            highlightByAxis[axisKey]
                              ? 'border-brand-400/50 bg-brand-400/[0.06] ring-1 ring-brand-400/25'
                              : 'border-white/10 bg-black/30'
                          }`}
                        >
                          {keyMeasures.length > 0 && summaryText && (
                            <p className="font-medium text-white/90">
                              {renderHighlightedText(summaryText, highlightByAxis[axisKey])}
                            </p>
                          )}
                          {ax.deepAnalysis && (
                            <p className="whitespace-pre-line">
                              {renderHighlightedText(ax.deepAnalysis, highlightByAxis[axisKey])}
                            </p>
                          )}
                          {evidenceList.length > 0 && (
                            <div className="space-y-1.5 border-t border-white/[0.07] pt-2">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                                Evidencia y datos verificables
                              </p>
                              <ul className="list-disc space-y-1 pl-4 text-[11px] text-white/75">
                                {evidenceList.map((ev, i) => (
                                  <li key={i}>{ev}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {axisAudioSrc && (
                    <AudioSummaryPlayer
                      src={axisAudioSrc}
                      durationHint={axisAudioDur}
                      title={`Escuchar eje: ${ax.label || meta.label}`}
                      variant="compact"
                    />
                  )}
                </>
              ) : (
                <p className="mt-2.5 text-xs text-white/40">Sin declaraciones registradas en este eje.</p>
              )}
            </div>

            {hasData && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px] text-white/45">
                <span className="inline-flex items-center gap-1.5">
                  {ax.date && (
                    <>
                      <CalendarDays size={11} /> {formatDateEs(ax.date)}
                    </>
                  )}
                  {ax.sourceName && (
                    <span>
                      {ax.date ? ' · ' : ''}
                      {isSafeHttpUrl(ax.sourceUrl) ? (
                        <a href={ax.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline hover:text-white">
                          {ax.sourceName}
                        </a>
                      ) : (
                        ax.sourceName
                      )}
                    </span>
                  )}
                </span>
                <PlayClipButton statementId={linkedStmt} onPlayStatement={onPlayStatement} />
              </div>
            )}

            {hasData && (
              <ClaimFeedbackBar
                politicianId={politicianId}
                politicianName={politicianName}
                kind="eje"
                claimTitle={ax.label || meta.label}
                claimText={summaryText}
              />
            )}
          </article>
        );
      })}
    </section>
  );
}

/** Pestaña: Archivo vs Presente + Verificómetro de Promesas + Cruces con otros dirigentes */
export function ArchivePromisesPanel({
  archiveComparisons = [],
  promises = [],
  crossAccusations = [],
  statementsById = {},
  onPlayStatement,
  politicianId = '',
  politicianName = '',
}) {
  if (archiveComparisons.length === 0 && promises.length === 0 && crossAccusations.length === 0) {
    return (
      <section className="animate-fade-up card p-8 text-center text-sm text-white/50">
        Todavía no hay contrastes de archivo, cruces ni promesas registradas para este candidato.
      </section>
    );
  }

  return (
    <section className="animate-fade-up space-y-8">
      {crossAccusations.length > 0 && (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Scale size={17} className="text-brand-400" />
              <h2 className="text-base font-bold text-white">Críticas opositoras contrastadas con datos duros</h2>
            </div>
            <p className="text-xs text-white/50">
              Qué le cuestionan sus rivales políticos, cuál es su respuesta y qué prueban los datos oficiales.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {crossAccusations.map((item, idx) => (
              <article key={item.id || idx} className="card space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{item.topic}</h3>
                  {item.fromId ? (
                    <Link
                      to={`/perfiles/${item.fromId}`}
                      className="shrink-0 rounded-full border border-brand-400/35 bg-brand-400/10 px-2.5 py-0.5 text-[10px] font-bold text-brand-200 transition hover:bg-brand-400/20"
                    >
                      Cruce: {item.fromName}
                    </Link>
                  ) : (
                    item.fromName && (
                      <span className="shrink-0 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-white/75">
                        {item.fromName}
                      </span>
                    )
                  )}
                </div>

                {item.accusation && (
                  <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                      Crítica opositora · {item.fromName || 'Rival político'}
                    </p>
                    <p className="mt-1 leading-relaxed text-white/85">{item.accusation}</p>
                    {item.accusationSource && (
                      <p className="mt-1 text-[10px] text-white/45">{item.accusationSource}</p>
                    )}
                  </div>
                )}

                {item.response && (
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                      Respuesta / Defensa
                    </p>
                    <p className="mt-1 leading-relaxed text-white/80">{item.response}</p>
                    {item.responseSource && (
                      <p className="mt-1 text-[10px] text-white/45">{item.responseSource}</p>
                    )}
                  </div>
                )}

                {item.factCheck && (
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Contraste con datos duros
                    </p>
                    <p className="mt-1 leading-relaxed text-emerald-100/90">{item.factCheck}</p>
                    {item.factSource && (
                      <p className="mt-1 text-[10px] text-emerald-200/55">{item.factSource}</p>
                    )}
                  </div>
                )}

                <ClaimFeedbackBar
                  politicianId={politicianId}
                  politicianName={politicianName}
                  kind="critica"
                  claimTitle={item.topic || 'Cruce'}
                  claimText={item.factCheck || item.accusation || ''}
                />
              </article>
            ))}
          </div>
        </div>
      )}
      {archiveComparisons.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <GitCompareArrows size={17} className="text-brand-400" />
            <h2 className="text-base font-bold text-white">Archivo vs Presente</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {archiveComparisons.map((cmp, idx) => {
              const beforeItem = cmp.before ?? {
                date: cmp.pastDate || '',
                quote: cmp.pastQuote || '',
                sourceName: cmp.pastSource || '',
                sourceUrl: cmp.pastSourceUrl || '',
              };
              const afterItem = cmp.after ?? {
                date: cmp.presentDate || '',
                quote: cmp.presentQuote || '',
                sourceName: cmp.presentSource || '',
                sourceUrl: cmp.presentSourceUrl || '',
              };
              const beforeStmt = beforeItem?.statementId && statementsById[beforeItem.statementId] ? beforeItem.statementId : null;
              const afterStmt = afterItem?.statementId && statementsById[afterItem.statementId] ? afterItem.statementId : null;
              return (
                <article key={cmp.id || idx} className="card space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{cmp.topic}</h3>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${VERDICT_STYLE[cmp.verdict] ?? VERDICT_STYLE['Matizó postura']}`}>
                      {cmp.verdict}
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {[
                      { label: 'Antes', item: beforeItem, stmtId: beforeStmt },
                      { label: 'Después', item: afterItem, stmtId: afterStmt },
                    ].map(({ label, item, stmtId }) => (
                      <div key={label} className="rounded-xl border border-white/[0.07] bg-black/25 p-3">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-white/45">
                          <span>{label}</span>
                          <span>{item?.date ? formatDateEs(item.date) || item.date : ''}</span>
                        </div>
                        <p className="mt-1.5 text-xs italic leading-relaxed text-white/80">“{item?.quote || '—'}”</p>
                        {(item?.sourceName || stmtId) && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/45">
                            {isSafeHttpUrl(item?.sourceUrl) ? (
                              <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="truncate underline hover:text-white">
                                {item?.sourceName || 'Fuente'}
                              </a>
                            ) : (
                              <span className="truncate">{item?.sourceName || ''}</span>
                            )}
                            <PlayClipButton statementId={stmtId} onPlayStatement={onPlayStatement} label="Ver" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {cmp.source && !beforeItem?.sourceName && !afterItem?.sourceName && (
                    <p className="text-[11px] text-white/45">Fuentes: {cmp.source}</p>
                  )}

                  {cmp.note && (
                    <p className="flex items-start gap-1.5 text-xs text-white/60">
                      <ArrowRight size={13} className="mt-0.5 shrink-0 text-brand-300" />
                      {cmp.note}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {promises.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Target size={17} className="text-brand-400" />
            <h2 className="text-base font-bold text-white">Promesas registradas</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {promises.map((pr, idx) => {
              const linkedStmt = pr?.statementId && statementsById[pr.statementId] ? pr.statementId : null;
              const promiseBody = pr.quote || pr.detail || '';
              const promiseSource = pr.sourceName || pr.source || '';
              return (
                <article key={pr.id || idx} className="card flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">{pr.title}</h3>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${PROMISE_STYLE[pr.status] ?? PROMISE_STYLE.Vigente}`}>
                        {pr.status || 'Vigente'}
                      </span>
                    </div>
                    {promiseBody && (
                      <blockquote className="mt-2.5 rounded-xl border-l-2 border-white/20 bg-black/25 px-3 py-2 text-xs leading-relaxed text-white/80">
                        {pr.quote ? `“${pr.quote}”` : promiseBody}
                      </blockquote>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px] text-white/45">
                    <span>
                      {pr.specificity ? `${pr.specificity}` : ''}
                      {promiseSource ? `${pr.specificity ? ' · ' : ''}` : ''}
                      {promiseSource &&
                        (isSafeHttpUrl(pr.sourceUrl) ? (
                          <a href={pr.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline hover:text-white">
                            {promiseSource}
                          </a>
                        ) : (
                          promiseSource
                        ))}
                    </span>
                    <PlayClipButton statementId={linkedStmt} onPlayStatement={onPlayStatement} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

/** Pestaña: Perfil Discursivo + Trayectoria */
export function DiscoursePanel({ discourseProfile, trajectory = [] }) {
  const dp = discourseProfile ?? {};
  const totalPct = (dp.proposalsPct ?? 0) + (dp.critiquePct ?? 0) + (dp.diagnosisPct ?? 0);
  const hasComm = Boolean(dp.toneSummary || dp.evidenceStyle || dp.topTopics?.length > 0);

  if (totalPct === 0 && !hasComm && trajectory.length === 0) {
    return (
      <section className="animate-fade-up card p-8 text-center text-sm text-white/50">
        Todavía no hay datos de perfil discursivo para este candidato.
      </section>
    );
  }

  return (
    <section className="animate-fade-up grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
      {totalPct > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <MessageSquareQuote size={17} className="text-brand-400" />
            <h2 className="text-sm font-bold text-white">Composición del discurso</h2>
          </div>

          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-white/10">
            <div style={{ width: `${dp.proposalsPct}%` }} className="bg-emerald-400 transition-all" />
            <div style={{ width: `${dp.critiquePct}%` }} className="bg-rose-400 transition-all" />
            <div style={{ width: `${dp.diagnosisPct}%` }} className="bg-sky-400 transition-all" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/[0.04] p-2.5">
              <p className="text-base font-extrabold text-emerald-300">{dp.proposalsPct}%</p>
              <p className="text-[10px] font-semibold uppercase text-white/50">Propuestas</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-2.5">
              <p className="text-base font-extrabold text-rose-300">{dp.critiquePct}%</p>
              <p className="text-[10px] font-semibold uppercase text-white/50">Crítica</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-2.5">
              <p className="text-base font-extrabold text-sky-300">{dp.diagnosisPct}%</p>
              <p className="text-[10px] font-semibold uppercase text-white/50">Diagnóstico</p>
            </div>
          </div>
        </div>
      )}

      {hasComm && (
        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-violet-glow" />
            <h3 className="text-sm font-bold text-white">Perfil comunicacional</h3>
          </div>
          {dp.topTopics?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {dp.topTopics.map((t) => (
                <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white/85">
                  {t}
                </span>
              ))}
            </div>
          )}
          {dp.toneSummary && <p className="text-xs leading-relaxed text-white/75">{dp.toneSummary}</p>}
          {dp.evidenceStyle && <p className="text-xs leading-relaxed text-white/60">{dp.evidenceStyle}</p>}
        </div>
      )}

      {trajectory.length > 0 && (
        <div className="card p-5 md:col-span-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-brand-400" />
            <h3 className="text-sm font-bold text-white">Trayectoria verificable</h3>
          </div>
          <ul className="mt-3 space-y-2 border-l border-white/15 pl-3.5">
            {trajectory.map((item, i) => (
              <li key={i} className="text-xs leading-relaxed text-white/75">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const KEY_POINT_STATUS_STYLE = {
  Estable: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  Matizado: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  Modificado: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
};

const IMPACT_BADGE_STYLE = {
  'Confirma arquetipo': 'border-white/15 bg-white/5 text-white/70',
  'Matiza punto clave': 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  'Modifica punto clave': 'border-rose-400/35 bg-rose-400/10 text-rose-200',
};

/** Pestaña: Arquetipo persistente (Puntos clave) + Línea de tiempo cronológica de novedades */
export function ArchetypeTimelinePanel({
  keyPoints = [],
  axes = [],
  timeline = [],
  archiveComparisons = [],
  statements = [],
}) {
  // Si aún no hay `keyPoints` persistidos, derivamos el arquetipo estructural desde los ejes definidos
  const effectiveKeyPoints =
    keyPoints.length > 0
      ? keyPoints
      : axes
          .filter((a) => (a.stance || a.summary) && a.clarity !== 'Sin datos')
          .map((a) => ({
            id: a.axisId || a.id,
            label: a.label || a.axisId || a.id,
            position: a.stance || a.summary,
            status: 'Estable',
            lastReviewedAt: a.date || '',
            history: [],
          }));

  // Unifica línea de tiempo automática + eventos cronológicos existentes (ordenados del más reciente al más antiguo)
  const combinedTimeline = [
    ...timeline.map((t, idx) => ({
      id: t.id || `tl-${idx}`,
      date: t.date || '',
      title: t.title || t.summary || 'Declaración registrada',
      summary: t.summary || '',
      quote: t.quote || '',
      sourceName: t.sourceName || '',
      sourceUrl: t.sourceUrl || '',
      impact: t.impact || 'Confirma arquetipo',
    })),
    ...archiveComparisons
      .filter((c) => c.presentDate || c.after?.date)
      .map((c, idx) => ({
        id: `arc-${c.id || idx}`,
        date: c.after?.date || c.presentDate || '',
        title: c.topic || 'Contraste de archivo',
        summary: c.note || c.presentQuote || c.after?.quote || '',
        quote: c.after?.quote || c.presentQuote || '',
        sourceName: c.after?.sourceName || c.source || '',
        sourceUrl: c.after?.sourceUrl || '',
        impact:
          String(c.verdict || '').toLowerCase().includes('contrad') ||
          String(c.verdict || '').toLowerCase().includes('camb')
            ? 'Modifica punto clave'
            : String(c.verdict || '').toLowerCase().includes('matiz')
              ? 'Matiza punto clave'
              : 'Confirma arquetipo',
      })),
    ...statements
      .filter((s) => s.date || s.createdAt)
      .map((s) => ({
        id: `st-${s.id}`,
        date: s.date || '',
        title: s.angle || 'Video verificable',
        summary: s.quote || '',
        quote: s.quote || '',
        sourceName: s.sourceName || 'YouTube · A Quién Voto',
        sourceUrl: s.sourceUrl || s.videoUrl || '',
        impact: 'Confirma arquetipo',
      })),
  ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  return (
    <section className="animate-fade-up space-y-8">
      {/* 1. Arquetipo · Puntos clave persistentes */}
      <div className="space-y-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-brand-400" />
            <h2 className="text-base font-bold text-white">Arquetipo · Puntos clave persistentes</h2>
          </div>
          <p className="text-xs text-white/50">
            Estructura central que se mantiene en el tiempo y se revisa automáticamente si una declaración nueva la modifica.
          </p>
        </div>

        {effectiveKeyPoints.length === 0 ? (
          <div className="card p-6 text-center text-sm text-white/50">
            Todavía no hay puntos clave estructurales registrados para este dirigente.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {effectiveKeyPoints.map((kp, idx) => {
              const badgeCls = KEY_POINT_STATUS_STYLE[kp.status] || KEY_POINT_STATUS_STYLE.Estable;
              return (
                <article key={kp.id || idx} className="card space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{kp.label}</h3>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                      {kp.status || 'Estable'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-white/80">{kp.position}</p>
                  {kp.lastReviewedAt && (
                    <p className="text-[10px] text-white/40">Última revisión: {formatDateEs(kp.lastReviewedAt) || kp.lastReviewedAt}</p>
                  )}
                  {Array.isArray(kp.history) && kp.history.length > 0 && (
                    <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-2.5 text-[11px]">
                      <p className="font-bold text-amber-200">Cambio registrado ({kp.history[0].changedAt})</p>
                      <p className="mt-0.5 text-white/70">Antes: {kp.history[0].previousPosition}</p>
                      {kp.history[0].reason && <p className="mt-0.5 text-white/55">Motivo: {kp.history[0].reason}</p>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Línea de tiempo cronológica */}
      <div className="space-y-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CalendarDays size={17} className="text-brand-400" />
            <h2 className="text-base font-bold text-white">Línea de tiempo cronológica</h2>
          </div>
          <p className="text-xs text-white/50">
            Declaraciones y novedades recabadas en orden cronológico (de lo más reciente a lo más antiguo).
          </p>
        </div>

        {combinedTimeline.length === 0 ? (
          <div className="card p-6 text-center text-sm text-white/50">
            Aún no hay eventos cronológicos registrados. El radar 24/7 incorporará nuevas declaraciones automáticamente.
          </div>
        ) : (
          <ol className="relative space-y-4 border-l border-white/15 pl-5">
            {combinedTimeline.map((ev) => {
              const impactCls = IMPACT_BADGE_STYLE[ev.impact] || IMPACT_BADGE_STYLE['Confirma arquetipo'];
              return (
                <li key={ev.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-ink-950 bg-brand-400" />
                  <article className="card space-y-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-brand-300">
                        {ev.date ? formatDateEs(ev.date) || ev.date : 'Fecha reciente'}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${impactCls}`}>
                        {ev.impact}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{ev.title}</h3>
                    {ev.summary && ev.summary !== ev.title && (
                      <p className="text-xs leading-relaxed text-white/75">{ev.summary}</p>
                    )}
                    {ev.sourceName && (
                      <p className="text-[11px] text-white/45">
                        Fuente:{' '}
                        {isSafeHttpUrl(ev.sourceUrl) ? (
                          <a
                            href={ev.sourceUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="underline hover:text-white"
                          >
                            {ev.sourceName}
                          </a>
                        ) : (
                          ev.sourceName
                        )}
                      </p>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

const FALLACY_BADGE_STYLE = {
  'Afirmación falsa': 'border-rose-400/40 bg-rose-500/15 text-rose-200',
  Engañoso: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  Contradicción: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  'Dato incompleto': 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  'Contexto omitido': 'border-amber-400/35 bg-amber-400/15 text-amber-200',
};

/** Pestaña: Falacias y afirmaciones engañosas desmontadas con desarrollo extensible a demanda */
export function FallaciesPanel({
  fallacies = [],
  crossAccusations = [],
  politicianId = '',
  politicianName = '',
}) {
  const [expanded, setExpanded] = useState({});
  const toggle = (k) => setExpanded((prev) => ({ ...prev, [k]: !prev[k] }));

  // Si aún no tiene `fallacies` cargadas, muestra las críticas contrastadas con datos duros como respaldo
  const items =
    fallacies.length > 0
      ? fallacies
      : crossAccusations.map((c, idx) => ({
          id: c.id || `cr-${idx}`,
          title: c.topic || 'Afirmación contrastada',
          fallacyType: 'Dato incompleto',
          claim: c.accusation || '',
          shortDebunk: c.factCheck || '',
          deepAnalysis: c.response ? `Respuesta del dirigente: ${c.response}` : '',
          dataPoints: [],
          source: c.factSource || c.accusationSource || '',
        }));

  if (items.length === 0) {
    return (
      <section className="animate-fade-up card p-8 text-center text-sm text-white/50">
        Todavía no hay falacias o chequeos de datos cargados para {politicianName || 'este dirigente'}.
      </section>
    );
  }

  return (
    <section className="animate-fade-up space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <AlertTriangle size={17} className="text-rose-400" />
          <h2 className="text-base font-bold text-white">Falacias y afirmaciones desmontadas con datos duros</h2>
        </div>
        <p className="text-xs text-white/50">
          Tocá «Ver desarrollo completo» en cualquier punto para desplegar la metodología y las cifras oficiales.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {items.map((f, idx) => {
          const key = f.id || `fal-${idx}`;
          const isOpen = Boolean(expanded[key]);
          const badgeCls = FALLACY_BADGE_STYLE[f.fallacyType] || FALLACY_BADGE_STYLE['Dato incompleto'];
          const dataPoints = Array.isArray(f.dataPoints) ? f.dataPoints.filter(Boolean) : [];
          const hasDeep = Boolean(f.deepAnalysis || dataPoints.length > 0);

          return (
            <article key={key} className="card space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white sm:text-base">{f.title}</h3>
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                  {f.fallacyType || 'Chequeo'}
                </span>
              </div>

              {f.claim && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-3 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                    Lo que afirma / el relato
                  </p>
                  <p className="mt-1 leading-relaxed text-white/85">“{f.claim}”</p>
                </div>
              )}

              {f.shortDebunk && (
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Chequeo con datos duros
                  </p>
                  <p className="mt-1 leading-relaxed text-emerald-100/95">{f.shortDebunk}</p>
                </div>
              )}

              {hasDeep && (
                <div>
                  <button
                    type="button"
                    onClick={() => toggle(key)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-brand-400/20"
                  >
                    {isOpen ? (
                      <>
                        Ocultar desarrollo completo <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        Ver desarrollo completo y datos oficiales <ChevronDown size={14} />
                      </>
                    )}
                  </button>

                  {isOpen && (
                    <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-black/35 p-3.5 text-xs leading-relaxed text-white/85">
                      {f.deepAnalysis && <p className="whitespace-pre-line">{f.deepAnalysis}</p>}
                      {dataPoints.length > 0 && (
                        <div className="space-y-1.5 border-t border-white/[0.07] pt-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                            Cifras y metodología oficial
                          </p>
                          <ul className="list-disc space-y-1 pl-4 text-white/80">
                            {dataPoints.map((dp, i) => (
                              <li key={i}>{dp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {f.source && (
                        <p className="border-t border-white/[0.06] pt-2 text-[11px] text-white/50">
                          Fuentes: {f.source}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <ClaimFeedbackBar
                politicianId={politicianId}
                politicianName={politicianName}
                kind="falacia"
                claimTitle={f.title || 'Chequeo'}
                claimText={`${f.claim || ''} — ${f.shortDebunk || ''}`}
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}
