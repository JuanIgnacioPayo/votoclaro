import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Gavel,
  Landmark,
  Play,
  X,
} from 'lucide-react';
import { GESTIONES, GESTION_BY_ID, CURRENT_GESTION } from '../data/gestiones';
import { useData } from '../lib/DataContext';
import { detectVideo, youTubeThumb } from '../lib/video';
import { useModalBackClose } from '../lib/useModalBackClose';
import { usePageMeta } from '../lib/usePageMeta';
import ClaimFeedbackBar from '../components/ClaimFeedbackBar';
import PresidentialTimelineChart from '../components/PresidentialTimelineChart';
import PresidentScorecardChart from '../components/PresidentScorecardChart';

const LOCAL_THUMB_BY_YT = {
  PD31h4F2140: '/thumbs/milei-ep01-superavit.jpg',
  IV0PaZGO2do: '/thumbs/milei-ep02-canasta-ipc.jpg',
  VjDSgteYTmo: '/thumbs/milei-ep03-economia-dual.jpg',
  hcyVdfUu07k: '/thumbs/milei-ep04-sector-externo.jpg',
  GB0spdH2cB4: '/thumbs/milei-ep05-industria-pymes.jpg',
};

const SIGNAL_STYLE = {
  favorable: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  mixto: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  alerta: 'border-rose-400/30 bg-rose-500/15 text-rose-200',
};

const SIGNAL_LABEL = {
  favorable: 'A favor',
  mixto: 'En debate',
  alerta: 'Alerta',
};

export default function GestionPage() {
  const { period } = useParams();
  const navigate = useNavigate();
  const { statements } = useData();
  const gestion = (period && GESTION_BY_ID[period]) || CURRENT_GESTION;

  usePageMeta({
    title: `${gestion.title} · Análisis económico y datos oficiales | A Quién Voto`,
    description: `${gestion.subtitle} Sin baits, sin fakes, sin mentiras ni manipulaciones. Datos oficiales de INDEC, BCRA, OPC, FMI y SIPA.`,
    path: `/gestion/${gestion.id}`,
  });

  const [expanded, setExpanded] = useState({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState('pobreza');
  const [player, setPlayer] = useState(null);
  const sidebarNavRef = useRef(null);
  useModalBackClose(Boolean(player), () => setPlayer(null));

  // Permite scrollear la barra lateral con la rueda del mouse solo pasando el cursor por arriba (sin cliquear)
  useEffect(() => {
    const el = sidebarNavRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (el.scrollHeight <= el.clientHeight + 2) return;
      const atTop = el.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0;
      if (!atTop && !atBottom) {
        e.preventDefault();
        el.scrollTop += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const toggle = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  // Videos asociados a esta gestión (ej: gestion-2023-2027)
  const gestionVideos = useMemo(() => {
    const tagId = `gestion-${gestion.id}`;
    return (statements ?? [])
      .filter((s) => Boolean(s?.videoUrl) && (s.politicianId === tagId || s.gestionId === gestion.id))
      .map((s) => {
        const yt = s?.youtubeId ?? detectVideo(s?.videoUrl).youtubeId;
        const thumbSrc = s?.thumbUrl || (yt ? LOCAL_THUMB_BY_YT[yt] : '') || (yt ? youTubeThumb(yt) : '');
        return { ...s, _yt: yt, _thumbSrc: thumbSrc };
      });
  }, [statements, gestion.id]);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pb-16 pt-4 sm:px-5 sm:pt-6 lg:px-6">
      {/* Navegación móvil compacta: Volver + menú vertical desplegable de presidencias */}
      <div className="mb-4 flex items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200"
        >
          <Landmark size={13} />
          <span>{gestion.period} · {gestion.shortName || gestion.president}</span>
          {mobileMenuOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Selector vertical de presidencias"
          className="card mb-4 max-h-72 space-y-1 overflow-y-auto border-white/10 bg-ink-900/95 p-2 lg:hidden"
        >
          {GESTIONES.map((g) => (
            <Link
              key={g.id}
              to={`/gestion/${g.id}`}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                g.id === gestion.id
                  ? 'bg-brand-400 text-ink-950'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {g.photoUrl ? (
                <img
                  src={g.photoUrl}
                  alt={g.president || g.period}
                  className="h-5 w-5 shrink-0 rounded-full object-cover object-top"
                />
              ) : (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/10 text-[9px] font-black">
                  {(g.shortName || g.period).slice(0, 2)}
                </span>
              )}
              <span className="truncate">
                {g.period} · {g.shortName || g.president}
              </span>
            </Link>
          ))}
        </nav>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Barra lateral vertical fija a la izquierda (escritorio) */}
        <aside
          aria-label="Navegación vertical de presidencias"
          className="hidden w-56 shrink-0 lg:sticky lg:top-[74px] lg:block"
        >
          <div className="card border-white/10 bg-ink-900/80 p-2.5">
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
              className="mb-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={14} /> Volver
            </button>

            <Link
              to="/justicia"
              className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
            >
              <Gavel size={13} /> Expediente Judicial
            </Link>

            <p className="mb-2 px-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
              Presidencias ({GESTIONES.length})
            </p>

            <nav
              ref={sidebarNavRef}
              className="dark-scroll relative z-20 max-h-[calc(100vh-11rem)] space-y-1 overflow-y-auto overscroll-contain pr-1"
            >
              {GESTIONES.map((g) => {
                const isActive = g.id === gestion.id;
                return (
                  <Link
                    key={g.id}
                    to={`/gestion/${g.id}`}
                    className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition ${
                      isActive
                        ? 'bg-brand-400 text-ink-950 shadow-sm'
                        : 'border border-transparent text-white/70 hover:border-white/10 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {g.photoUrl ? (
                      <img
                        src={g.photoUrl}
                        alt={g.president || g.period}
                        className="h-6 w-6 shrink-0 rounded-full border border-white/15 object-cover object-top"
                      />
                    ) : (
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-black ${
                          isActive ? 'bg-ink-950/20 text-ink-950' : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {(g.shortName || g.period).slice(0, 2)}
                      </span>
                    )}
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-[11px] font-extrabold">
                        {g.shortName || g.president}
                      </p>
                      <p
                        className={`text-[10px] font-semibold ${
                          isActive ? 'text-ink-950/75' : 'text-white/45'
                        }`}
                      >
                        {g.period}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Columna principal de contenido */}
        <div className="min-w-0 flex-1">

      {/* Hero de la gestión */}
      <section className="card snap-start scroll-mt-[68px] relative overflow-hidden border-brand-400/20 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.02] to-violet-500/[0.05] p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {gestion.photoUrl && (
            <img
              src={gestion.photoUrl}
              alt={gestion.president || gestion.title}
              className="h-16 w-16 shrink-0 rounded-2xl border border-white/15 object-cover object-top sm:h-20 sm:w-20"
            />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-200">
                <Landmark size={12} /> {gestion.isCurrent ? 'Actualidad del país' : 'Historial de presidencias'}
              </span>
              <span className="text-[11px] font-semibold text-white/45">
                {gestion.president} · Métricas oficiales verificables
              </span>
            </div>

            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
              {gestion.title}
            </h1>
            <p className="mt-1 text-xs text-white/65 sm:text-sm">{gestion.subtitle}</p>
          </div>
        </div>

        {gestion.heritageSummary && (
          <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs leading-relaxed text-white/80">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
              Punto de partida y herencia recibida
            </p>
            <p className="mt-1">{gestion.heritageSummary}</p>
          </div>
        )}

        {gestion.highlights?.length > 0 && (
          <ul className="mt-4 space-y-2">
            {gestion.highlights.map((h, i) => (
              <li
                key={i}
                className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2 text-xs leading-snug text-white/85"
              >
                <span
                  className={`mt-0.5 shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    SIGNAL_STYLE[h.signal] || SIGNAL_STYLE.mixto
                  }`}
                >
                  {SIGNAL_LABEL[h.signal] || 'Dato'}
                </span>
                <span>{h.text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Radiografía integral de este presidente (todos los indicadores juntos con colores de calidad) */}
      <div className="mt-6">
        <PresidentScorecardChart
          gestionId={gestion.id}
          selectedIndicatorId={selectedIndicatorId}
          onSelectIndicator={setSelectedIndicatorId}
        />
      </div>

      {/* Comparador histórico en línea de tiempo (1983–2027) */}
      <section aria-label="Línea de tiempo presidencial comparada" className="mt-6">
        <PresidentialTimelineChart
          activeGestionId={gestion.id}
          selectedIndicatorId={selectedIndicatorId}
          onSelectIndicator={setSelectedIndicatorId}
        />
      </section>

      {/* Tablero visual: Termómetro de bolsillo y macro */}
      {gestion.metrics?.length > 0 && (
        <section aria-label="Indicadores clave de bolsillo y macro" className="mt-6 snap-start scroll-mt-[68px] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-white/85 sm:text-base">
              Termómetro de bolsillo y macro ({gestion.period})
            </h2>
            <span className="text-[11px] text-white/45">
              Indicadores oficiales en 5 segundos
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {gestion.metrics.map((m, idx) => (
              <div
                key={idx}
                className="card flex flex-col justify-between gap-2 border-white/[0.08] bg-white/[0.03] p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                      {m.label}
                    </p>
                    <span
                      className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        SIGNAL_STYLE[m.signal] || SIGNAL_STYLE.mixto
                      }`}
                    >
                      {SIGNAL_LABEL[m.signal] || 'Dato'}
                    </span>
                  </div>
                  <p className="text-lg font-extrabold tracking-tight text-white tabular-nums sm:text-xl">
                    {m.value}
                  </p>
                  <p className="text-[11px] font-semibold text-brand-300/90">{m.delta}</p>
                </div>
                <div className="space-y-1 border-t border-white/[0.06] pt-2">
                  <p className="text-[11px] leading-snug text-white/65">{m.note}</p>
                  <p className="text-[10px] font-medium text-white/40">Fuente: {m.source}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Análisis profundos y chequeos de la gestión */}
      <section className="mt-8 snap-start scroll-mt-[68px] space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <AlertTriangle size={17} className="text-brand-400" />
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              Análisis y chequeos de la gestión ({gestion.analyses.length})
            </h2>
          </div>
          <p className="text-xs text-white/50">
            Evaluación basada en indicadores oficiales (INDEC, BCRA, FMI, OPC, SIPA, SRT) contemplando herencia, resultados y costos.
          </p>
        </div>

        {gestion.analyses.length === 0 ? (
          <div className="card p-8 text-center text-sm text-white/55">
            El archivo de análisis profundos para la gestión <strong>{gestion.period}</strong> está en preparación.
          </div>
        ) : (
          <div className="space-y-4">
            {gestion.analyses.map((a) => {
              const isOpen = Boolean(expanded[a.id]);
              return (
                <article key={a.id} className="card space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                        {a.category}
                      </p>
                      <h3 className="mt-0.5 text-sm font-extrabold text-white sm:text-base">
                        {a.title}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {a.badge}
                    </span>
                  </div>

                  {a.claim && (
                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-3 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                        Relato / planteo en debate
                      </p>
                      <p className="mt-1 leading-relaxed text-white/85">{a.claim}</p>
                    </div>
                  )}

                  {a.shortDebunk && (
                    <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        Contraste con datos duros
                      </p>
                      <p className="mt-1 leading-relaxed text-emerald-100/95">{a.shortDebunk}</p>
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      onClick={() => toggle(a.id)}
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
                        <p className="whitespace-pre-line">{a.deepAnalysis}</p>
                        {a.dataPoints?.length > 0 && (
                          <div className="space-y-1.5 border-t border-white/[0.07] pt-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                              Cifras y metodología oficial
                            </p>
                            <ul className="list-disc space-y-1 pl-4 text-white/80">
                              {a.dataPoints.map((dp, idx) => (
                                <li key={idx}>{dp}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {a.source && (
                          <p className="border-t border-white/[0.06] pt-2 text-[11px] text-white/50">
                            Fuentes: {a.source}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <ClaimFeedbackBar
                    politicianId={`gestion-${gestion.id}`}
                    politicianName={gestion.title}
                    kind="gestion"
                    claimTitle={a.title}
                    claimText={`${a.claim} — ${a.shortDebunk}`}
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Videos documentales de la gestión */}
      {gestionVideos.length > 0 && (
        <section className="mt-10 space-y-4">
          <h2 className="text-base font-extrabold text-white sm:text-lg">
            Informes en video de la gestión ({gestionVideos.length})
          </h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3">
            {gestionVideos.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setPlayer({ items: gestionVideos, index: idx })}
                className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 text-left transition hover:-translate-y-0.5 hover:border-brand-400/50"
              >
                {v._thumbSrc ? (
                  <img
                    src={v._thumbSrc}
                    alt={v.angle || v.quote}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-white/30">
                    <Film size={24} />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/25 to-black/15" />
                {typeof v.views === 'number' && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-bold tabular-nums text-white/85 backdrop-blur-md">
                    <Eye size={10} className="text-brand-300" /> {new Intl.NumberFormat('es-AR').format(v.views)}
                  </span>
                )}
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/55 text-white shadow-lg backdrop-blur-md transition group-hover:scale-110 group-hover:bg-brand-400 group-hover:text-ink-950">
                    <Play size={16} className="ml-0.5 fill-current" />
                  </div>
                </div>
                <div className="absolute inset-x-2.5 bottom-2.5">
                  <p className="line-clamp-2 text-xs font-bold leading-snug text-white drop-shadow">
                    {v.angle || v.quote}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Reproductor modal 16:9 */}
      {player && (() => {
        const active = player.items[player.index];
        if (!active) return null;
        const ytId = active._yt;
        const watchUrl = ytId ? `https://www.youtube.com/watch?v=${ytId}` : active.videoUrl;
        const canPrev = player.index > 0;
        const canNext = player.index + 1 < player.items.length;

        return createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/85 p-3 backdrop-blur-md sm:p-6"
            onClick={() => setPlayer(null)}
            role="dialog"
            aria-modal="true"
            aria-label={active.angle || 'Video de gestión'}
          >
            <div
              className="my-auto max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-ink-950 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
                <p className="truncate text-sm font-bold text-white">{active.angle || active.quote}</p>
                <div className="flex shrink-0 items-center gap-2">
                  {watchUrl && (
                    <a
                      href={watchUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/85 hover:text-white"
                    >
                      YouTube <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPlayer(null)}
                    aria-label="Cerrar"
                    className="grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-white/75 hover:bg-white/15 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="relative aspect-video w-full bg-black">
                {ytId ? (
                  <iframe
                    key={ytId}
                    src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                    title={active.angle || 'Video A Quién Voto'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <video src={active.videoUrl} controls autoPlay className="h-full w-full" />
                )}
              </div>
              {player.items.length > 1 && (
                <div className="flex items-center justify-end gap-1.5 border-t border-white/[0.06] px-4 py-2.5">
                  <button
                    type="button"
                    disabled={!canPrev}
                    onClick={() => canPrev && setPlayer({ ...player, index: player.index - 1 })}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-white disabled:opacity-30"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-1 text-[11px] font-semibold text-white/45">
                    {player.index + 1}/{player.items.length}
                  </span>
                  <button
                    type="button"
                    disabled={!canNext}
                    onClick={() => canNext && setPlayer({ ...player, index: player.index + 1 })}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-white disabled:opacity-30"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        );
      })()}
        </div>
      </div>
    </div>
  );
}
