import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitCompareArrows,
  MessageSquareQuote,
  Play,
  Plus,
  Scissors,
  Sparkles,
  Target,
} from 'lucide-react';
import { STANDARD_AXES } from '../../shared/analysisSchema';
import { formatDateEs } from '../../shared/publishMeta';
import { isSafeHttpUrl } from '../lib/video';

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
  'Cambio de postura': 'border-rose-400/35 bg-rose-500/15 text-rose-200',
};

const PROMISE_STYLE = {
  Vigente: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
  'En curso': 'border-amber-400/35 bg-amber-400/15 text-amber-200',
  Cumplida: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
  Incumplida: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  Contradicha: 'border-rose-400/45 bg-rose-500/20 text-rose-200',
};

export function NotebookBadge({ notebook, politicianId }) {
  const hasNotebook = Boolean(
    notebook && (notebook.sourcesCount > 0 || notebook.sourcesSummary || isSafeHttpUrl(notebook.notebookUrl)),
  );

  if (!hasNotebook) {
    return (
      <div className="card mt-4 flex items-center justify-between gap-3 border-dashed border-white/15 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <BookOpen size={15} className="shrink-0 text-white/40" />
          <p className="truncate text-xs text-white/55">Sin análisis de NotebookLM</p>
        </div>
        <Link
          to={`/estudio?tab=notebooklm${politicianId ? `&p=${politicianId}` : ''}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-400/20 px-2.5 py-1.5 text-[11px] font-bold text-brand-300 transition hover:bg-brand-400/30"
        >
          <Plus size={12} /> Analizar
        </Link>
      </div>
    );
  }

  const hasUrl = isSafeHttpUrl(notebook.notebookUrl);
  return (
    <div className="card mt-4 flex items-center gap-3 border-brand-400/20 bg-brand-400/[0.06] px-3.5 py-2.5">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-400/15 text-brand-300">
        <BookOpen size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white">
          Análisis NotebookLM
          {notebook.sourcesCount > 0 && <span className="font-semibold text-brand-300"> · {notebook.sourcesCount} fuentes</span>}
        </p>
        <p className="truncate text-[11px] text-white/55">
          {notebook.sourcesSummary || (notebook.analyzedAt ? `Actualizado ${formatDateEs(notebook.analyzedAt)}` : 'Basado en fuentes')}
        </p>
      </div>
      {hasUrl && (
        <a
          href={notebook.notebookUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/10"
        >
          Fuentes <ExternalLink size={11} />
        </a>
      )}
    </div>
  );
}

function PlayClipButton({ statementId, onPlayStatement, label = 'Ver clip' }) {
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

/** Pestaña: Mapa de posturas por los 6 ejes temáticos */
export function AxesPanel({ axes = [], statementsById = {}, onPlayStatement, politicianId }) {
  const list = axes.length ? axes : STANDARD_AXES.map((a) => ({ axisId: a.id, label: a.label, clarity: 'Sin datos' }));
  return (
    <section className="animate-fade-up space-y-3 px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-white/50">Posturas verificadas sobre los 6 ejes temáticos.</p>
        <Link
          to={`/estudio?tab=notebooklm&p=${politicianId}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-brand-300 hover:bg-white/10"
        >
          <BookOpen size={12} /> Completar
        </Link>
      </div>

      {list.map((ax) => {
        const meta = AXIS_META[ax.axisId] ?? { label: ax.label || ax.axisId, color: '#38bdf8' };
        const hasData = ax.clarity !== 'Sin datos' && (ax.summary || ax.quote);
        const linkedStmt = ax.statementId && statementsById[ax.statementId] ? ax.statementId : null;
        return (
          <article key={ax.axisId} className={`card p-3.5 ${hasData ? '' : 'border-dashed opacity-80'}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.color }} />
                <h3 className="text-sm font-bold text-white">{ax.label || meta.label}</h3>
              </div>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${CLARITY_STYLE[ax.clarity] ?? CLARITY_STYLE['Sin datos']}`}>
                {ax.clarity || 'Sin datos'}
              </span>
            </div>

            {hasData ? (
              <>
                {ax.summary && <p className="mt-2 text-sm leading-snug text-white/85">{ax.summary}</p>}
                {ax.quote && (
                  <blockquote className="mt-2.5 rounded-xl border-l-2 border-white/25 bg-black/25 px-3 py-2 text-xs italic leading-relaxed text-white/75">
                    “{ax.quote}”
                  </blockquote>
                )}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/45">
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
                          <a href={ax.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline">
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
              </>
            ) : (
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <p className="text-xs text-white/40">Sin declaraciones cargadas.</p>
                <Link
                  to={`/estudio?tab=clips&p=${politicianId}&axis=${ax.axisId}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/80 hover:bg-white/10"
                >
                  <Plus size={11} /> Cargar clip
                </Link>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}

/** Pestaña: Archivo vs Presente + Verificómetro de Promesas */
export function ArchivePromisesPanel({
  archiveComparisons = [],
  promises = [],
  statementsById = {},
  onPlayStatement,
  politicianId,
}) {
  return (
    <section className="animate-fade-up space-y-6 px-4">
      {/* Archivo vs Presente */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompareArrows size={17} className="text-rose-300" />
            <h2 className="font-bold text-white">Archivo vs Presente</h2>
          </div>
          <Link
            to={`/estudio?tab=notebooklm&p=${politicianId}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-300 hover:underline"
          >
            <Plus size={12} /> Llenar
          </Link>
        </div>
        <p className="mt-0.5 text-xs text-white/50">Declaraciones contrastadas sobre un mismo tema a lo largo del tiempo.</p>

        {archiveComparisons.length === 0 ? (
          <div className="card mt-3 flex items-center justify-between gap-3 border-dashed p-4">
            <p className="text-xs text-white/45">Vacío — sin contrastes cargados.</p>
            <Link to={`/estudio?tab=notebooklm&p=${politicianId}`} className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
              <BookOpen size={13} /> NotebookLM
            </Link>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {archiveComparisons.map((cmp) => {
              const meta = AXIS_META[cmp.axisId];
              const beforeId = cmp.before?.statementId && statementsById[cmp.before.statementId] ? cmp.before.statementId : null;
              const afterId = cmp.after?.statementId && statementsById[cmp.after.statementId] ? cmp.after.statementId : null;
              return (
                <article key={cmp.id} className="card space-y-3 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">{cmp.topic}</p>
                      {meta && (
                        <p className="text-[11px] font-semibold" style={{ color: meta.color }}>
                          {meta.label}
                        </p>
                      )}
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${VERDICT_STYLE[cmp.verdict] ?? VERDICT_STYLE['Matizó postura']}`}>
                      {cmp.verdict}
                    </span>
                  </div>

                  {cmp.note && <p className="text-xs leading-relaxed text-white/65">{cmp.note}</p>}

                  <div className="space-y-2">
                    <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-white/50">
                          Antes {cmp.before?.date ? `· ${formatDateEs(cmp.before.date)}` : ''}
                        </span>
                        <PlayClipButton statementId={beforeId} onPlayStatement={onPlayStatement} label="Ver archivo" />
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/90">“{cmp.before?.quote}”</p>
                      {cmp.before?.sourceName && <p className="mt-1 text-[10px] text-white/45">{cmp.before.sourceName}</p>}
                    </div>

                    <div className="flex justify-center text-white/25">
                      <ArrowRight size={14} className="rotate-90" />
                    </div>

                    <div className="rounded-xl border border-brand-400/20 bg-brand-400/[0.06] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
                          Después {cmp.after?.date ? `· ${formatDateEs(cmp.after.date)}` : ''}
                        </span>
                        <PlayClipButton statementId={afterId} onPlayStatement={onPlayStatement} label="Ver después" />
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-white">“{cmp.after?.quote}”</p>
                      {cmp.after?.sourceName && <p className="mt-1 text-[10px] text-white/45">{cmp.after.sourceName}</p>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Verificómetro de Promesas */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target size={17} className="text-amber-300" />
            <h2 className="font-bold text-white">Verificómetro de promesas</h2>
          </div>
          <Link
            to={`/estudio?tab=notebooklm&p=${politicianId}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-300 hover:underline"
          >
            <Plus size={12} /> Llenar
          </Link>
        </div>
        <p className="mt-0.5 text-xs text-white/50">Compromisos explícitos diferenciando metas medibles de declaraciones de intención.</p>

        {promises.length === 0 ? (
          <div className="card mt-3 flex items-center justify-between gap-3 border-dashed p-4">
            <p className="text-xs text-white/45">Vacío — sin promesas cargadas.</p>
            <Link to={`/estudio?tab=notebooklm&p=${politicianId}`} className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
              <BookOpen size={13} /> NotebookLM
            </Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {promises.map((p) => {
              const meta = AXIS_META[p.axisId];
              const linkedId = p.statementId && statementsById[p.statementId] ? p.statementId : null;
              return (
                <li key={p.id} className="card p-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${PROMISE_STYLE[p.status] ?? PROMISE_STYLE.Vigente}`}>
                      {p.status}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/70">
                      {p.specificity === 'Medible' ? 'Meta medible' : 'Intención'}
                    </span>
                    {meta && (
                      <span className="text-[10px] font-semibold" style={{ color: meta.color }}>
                        · {meta.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-bold text-white">{p.title}</p>
                  {p.quote && <p className="mt-1 text-xs italic text-white/70">“{p.quote}”</p>}
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-white/45">
                    <span>
                      {p.date ? formatDateEs(p.date) : ''}
                      {p.sourceName ? `${p.date ? ' · ' : ''}${p.sourceName}` : ''}
                    </span>
                    <PlayClipButton statementId={linkedId} onPlayStatement={onPlayStatement} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

/** Pestaña: Perfil Discursivo + Clips sugeridos pendientes de producir */
export function DiscoursePanel({ discourseProfile, trajectory = [], suggestedClips = [], politicianId }) {
  const dp = discourseProfile ?? {};
  const totalPct = (dp.proposalsPct ?? 0) + (dp.critiquePct ?? 0) + (dp.diagnosisPct ?? 0);
  const hasComm = Boolean(dp.toneSummary || dp.evidenceStyle || dp.topTopics?.length > 0);
  const isAllEmpty = totalPct === 0 && !hasComm && trajectory.length === 0 && suggestedClips.length === 0;

  if (isAllEmpty) {
    return (
      <section className="animate-fade-up px-4">
        <div className="card space-y-3 border-dashed p-5 text-center">
          <MessageSquareQuote size={24} className="mx-auto text-white/35" />
          <div>
            <p className="text-sm font-bold text-white">Perfil discursivo vacío</p>
            <p className="mt-1 text-xs text-white/50">
              Todavía no se cargó el análisis discursivo ni la trayectoria desde NotebookLM.
            </p>
          </div>
          <Link to={`/estudio?tab=notebooklm&p=${politicianId}`} className="btn-primary w-full text-xs">
            <BookOpen size={14} /> Completar con NotebookLM
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="animate-fade-up space-y-4 px-4">
      {totalPct > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2">
            <MessageSquareQuote size={17} className="text-brand-400" />
            <h2 className="text-sm font-bold text-white">Composición del discurso</h2>
          </div>
          <p className="mt-0.5 text-[11px] text-white/45">Distribución estimada sobre las fuentes cargadas en NotebookLM.</p>

          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/10">
            <div style={{ width: `${dp.proposalsPct}%` }} className="bg-emerald-400 transition-all" />
            <div style={{ width: `${dp.critiquePct}%` }} className="bg-rose-400 transition-all" />
            <div style={{ width: `${dp.diagnosisPct}%` }} className="bg-sky-400 transition-all" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/[0.04] p-2">
              <p className="text-base font-extrabold text-emerald-300">{dp.proposalsPct}%</p>
              <p className="text-[10px] font-semibold uppercase text-white/50">Propuestas</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-2">
              <p className="text-base font-extrabold text-rose-300">{dp.critiquePct}%</p>
              <p className="text-[10px] font-semibold uppercase text-white/50">Crítica</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-2">
              <p className="text-base font-extrabold text-sky-300">{dp.diagnosisPct}%</p>
              <p className="text-[10px] font-semibold uppercase text-white/50">Diagnóstico</p>
            </div>
          </div>
        </div>
      )}

      {hasComm && (
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-violet-glow" />
            <h3 className="text-sm font-bold text-white">Perfil comunicacional</h3>
          </div>
          {dp.topTopics?.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Temas dominantes</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {dp.topTopics.map((t) => (
                  <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white/85">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          {dp.toneSummary && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Tono observado</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">{dp.toneSummary}</p>
            </div>
          )}
          {dp.evidenceStyle && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Tipo de respaldo que cita</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">{dp.evidenceStyle}</p>
            </div>
          )}
        </div>
      )}

      {trajectory.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-brand-400" />
            <h3 className="text-sm font-bold text-white">Trayectoria verificable</h3>
          </div>
          <ul className="mt-2.5 space-y-2 border-l border-white/15 pl-3">
            {trajectory.map((item, i) => (
              <li key={i} className="text-xs leading-relaxed text-white/75">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {suggestedClips.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scissors size={16} className="text-amber-300" />
              <h3 className="text-sm font-bold text-white">Clips pendientes de video ({suggestedClips.length})</h3>
            </div>
            <Link to={`/estudio?tab=clips&p=${politicianId}`} className="text-[11px] font-semibold text-brand-300 hover:underline">
              + Cargar clip
            </Link>
          </div>
          <p className="mt-0.5 text-[11px] text-white/45">Detectados por NotebookLM; falta cargar su URL de video en el Estudio.</p>
          <ul className="mt-3 space-y-2">
            {suggestedClips.map((c, idx) => (
              <li key={c.id || idx} className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 font-bold text-amber-200">{c.angle}</span>
                  {(c.startTime || c.endTime) && (
                    <span className="inline-flex items-center gap-1 text-white/55">
                      <Clock size={10} /> {c.startTime || '00:00'}–{c.endTime || '—'}
                    </span>
                  )}
                </div>
                {c.hook && <p className="mt-1 text-xs font-bold text-white">{c.hook}</p>}
                <p className="mt-1 text-xs italic text-white/70">“{c.quote}”</p>
                {c.sourceName && <p className="mt-1 text-[10px] text-white/45">{c.sourceName}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
