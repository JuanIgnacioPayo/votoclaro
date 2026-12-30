import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Film, MapPin, Play, ShieldCheck, X } from 'lucide-react';
import { useData, getProfileAttributes } from '../lib/DataContext';
import Avatar from '../components/Avatar';
import AttributeChip from '../components/AttributeChip';
import VerticalFeed from '../components/VerticalFeed';
import AudioSummaryPlayer from '../components/AudioSummaryPlayer';
import {
  ArchetypeTimelinePanel,
  ArchivePromisesPanel,
  AxesPanel,
  DiscoursePanel,
  FallaciesPanel,
  SourcesSummaryBadge,
} from '../components/ProfileAnalysis';
import { formatDateEs } from '../../shared/publishMeta';
import { isSafeHttpUrl, youTubeThumb, detectVideo } from '../lib/video';
import { useModalBackClose } from '../lib/useModalBackClose';
import { usePageMeta } from '../lib/usePageMeta';
import { CANDIDATE_VOTES, KEY_LAWS, VOTE_BADGE } from '../data/legislativeVotes';
import { FAMILY_STYLE, SELF_PERCEPTION } from '../data/selfPerception';
import CompassMatchBanner from '../components/CompassMatchBanner';
import CandidateMythsSection from '../components/CandidateMythsSection';

function Thumb({ statement }) {
  const yt = statement?.youtubeId ?? detectVideo(statement?.videoUrl).youtubeId;
  return (
    <div className="relative aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-lg bg-white/5">
      {yt ? (
        <img src={youTubeThumb(yt)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <video src={`${statement?.videoUrl}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 grid place-items-center bg-black/25">
        <Play size={18} className="fill-white text-white" />
      </div>
    </div>
  );
}

const PROFILE_TABS = [
  { id: 'posturas', label: 'Posturas' },
  { id: 'falacias', label: 'Falacias y chequeos' },
  { id: 'arquetipo', label: 'Arquetipo y cronología' },
  { id: 'archivo', label: 'Críticas y archivo' },
  { id: 'videos', label: 'Videos' },
];

export default function ProfileDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { politiciansById, statements, attributesById, loading } = useData();
  const politician = politiciansById[id];
  usePageMeta({
    title: politician
      ? `${politician.name}: propuestas, postura económica, archivo y chequeos | A Quién Voto`
      : 'Perfil de dirigente | A Quién Voto',
    description: politician
      ? `${politician.name} (${politician.role || politician.party || 'Dirigente argentino'}): análisis verificable de sus 6 ejes, falacias desmontadas con datos oficiales y archivo. Sin baits, sin fakes, sin mentiras ni manipulaciones.`
      : 'Análisis político independiente con fuentes públicas y datos oficiales.',
    path: id ? `/perfiles/${id}` : '/perfiles',
    image: politician?.photoUrl || (id ? `/avatars/${id}.jpg` : '/avatars/editorial-duo.jpg'),
  });
  const [section, setSection] = useState('posturas');
  const [selected, setSelected] = useState('');
  const [player, setPlayer] = useState(null);
  const [audioEntry, setAudioEntry] = useState(null);
  const [profileVideo, setProfileVideo] = useState(null);
  const [showProfileVideoModal, setShowProfileVideoModal] = useState(false);
  const selfPerception = SELF_PERCEPTION[id]?.hasSelfDefinition ? SELF_PERCEPTION[id] : null;

  useModalBackClose(showProfileVideoModal, () => setShowProfileVideoModal(false));

  useEffect(() => {
    let active = true;
    fetch('/audio/index.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && id) {
          setAudioEntry(data[id] ?? null);
        }
      })
      .catch(() => {});
    fetch('/data/profile_videos.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && id) {
          setProfileVideo(data[id] ?? null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);

  const own = useMemo(
    () => statements.filter((s) => s.politicianId === id && Boolean(s?.videoUrl)),
    [statements, id],
  );
  const ownById = useMemo(() => Object.fromEntries(own.map((s) => [s.id, s])), [own]);
  const attrs = useMemo(() => getProfileAttributes(politician, statements, attributesById), [politician, statements, attributesById]);
  const evidence = useMemo(
    () => (selected ? own.filter((s) => (s.attributeIds ?? []).includes(selected)) : own),
    [own, selected],
  );
  const selectedAttr = selected ? attributesById[selected] : null;

  const analysis = politician?.analysis ?? null;
  const definedAxes = useMemo(
    () =>
      (analysis?.axes ?? []).filter(
        (a) => a?.clarity && a.clarity !== 'Sin datos' && (a.summary || a.stance || a.quote),
      ).length,
    [analysis],
  );
  const totalAxes = analysis?.axes?.length || 6;
  const findingsCount =
    (analysis?.fallacies?.length ?? 0) +
    (analysis?.crossAccusations?.length ?? 0) +
    (analysis?.promises?.length ?? 0) +
    (analysis?.archiveComparisons?.length ?? 0);

  useModalBackClose(Boolean(player), () => setPlayer(null));

  // En PC, Escape sin modal abierto vuelve a la página anterior (o al inicio)
  useEffect(() => {
    if (player) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (window.history.length > 1) navigate(-1);
      else navigate('/');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, navigate]);

  // Si tiene videos pero ningún eje analizado, abrir en Videos por defecto
  useEffect(() => {
    if (definedAxes === 0 && own.length > 0) setSection('videos');
    else setSection('posturas');
  }, [id, definedAxes, own.length]);

  if (loading) return <div className="grid min-h-[60dvh] place-items-center text-white/50">Cargando…</div>;
  if (!politician) {
    return (
      <div className="grid min-h-[60dvh] place-items-center px-8 text-center">
        <div>
          <p className="text-lg font-bold text-white">Candidato no encontrado</p>
          <Link to="/" className="btn-ghost mt-4">
            Volver a candidatos
          </Link>
        </div>
      </div>
    );
  }

  const onAttributeTap = (attrId, count) => {
    setSelected(attrId);
    if (count > 0) {
      const filtered = own.filter((s) => (s.attributeIds ?? []).includes(attrId));
      setPlayer({ items: filtered, index: 0, attrId });
    }
  };

  const openStatementById = (statementId) => {
    const idx = own.findIndex((s) => s.id === statementId);
    if (idx !== -1) {
      setPlayer({ items: own, index: idx, attrId: '' });
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pb-24 pt-[calc(env(safe-area-inset-top)+12px)] sm:px-5 md:pb-16 md:pt-6 lg:px-6">
      {/* Navegación superior minimalista */}
      <div className="mb-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>
      </div>

      {/* Explicación personalizada si vino desde la Brújula o está en el Top 3 del usuario */}
      <CompassMatchBanner politician={politician} />

      {/* Hero compacto full-width (sin espacio desperdiciado) */}
      <section className="card relative overflow-hidden p-4 sm:p-5">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[120%] -translate-x-1/2 rounded-full bg-gradient-to-br from-brand-500/20 via-violet-500/15 to-transparent blur-3xl" />

        {/* Fila 1: Avatar + Identidad + 3 contadores en horizontal */}
        <div className="relative flex flex-col items-center gap-4 text-center md:flex-row md:items-center md:justify-between md:text-left">
          <div className="flex flex-col items-center gap-3.5 md:flex-row md:items-center">
            <Avatar name={politician.name} src={politician.photoUrl} size={84} ring />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 md:justify-start">
                <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl md:text-3xl">{politician.name}</h1>
                {politician.district && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/55">
                    <MapPin size={11} /> {politician.district}
                  </span>
                )}
                {!politician.isOfficialCandidate && (
                  <span
                    className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-semibold text-white/50"
                    title="Dirigente analizado por relevancia pública; no implica candidatura electoral oficializada"
                  >
                    Referente público · Sin candidatura oficializada
                  </span>
                )}
              </div>
              {(politician.role || politician.party) && (
                <p className="mt-0.5 text-xs font-medium text-white/65 sm:text-sm">
                  {[politician.role, politician.party].filter(Boolean).join(' · ')}
                </p>
              )}
              {politician.bio && <p className="mt-1.5 text-xs leading-relaxed text-white/75 sm:text-sm">{politician.bio}</p>}
            </div>
          </div>

          <div className="grid w-full shrink-0 grid-cols-3 gap-2 md:w-auto">
            {[
              { k: `${definedAxes}/${totalAxes}`, l: 'Ejes' },
              { k: own.length, l: 'Videos' },
              { k: findingsCount, l: 'Chequeos' },
            ].map((s) => (
              <div key={s.l} className="rounded-xl border border-white/[0.08] bg-black/25 px-3 py-2 text-center md:min-w-[96px]">
                <p className="text-base font-extrabold leading-tight text-white">{s.k}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/45">{s.l}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fila 2: ¿Cómo se autopercibe? + Resumen ejecutivo + Video Radiografía 50/50 + Audio extendido + Fuentes */}
        {(selfPerception || analysis?.executiveSummary || profileVideo?.youtubeId || analysis?.summaryAudioUrl || audioEntry?.global?.url || analysis?.notebook) && (
          <div className="relative mt-4 space-y-3 border-t border-white/[0.07] pt-3.5">
            {selfPerception && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-white/50">
                    ¿Cómo se autopercibe?
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                      FAMILY_STYLE[selfPerception.family] || 'border-brand-400/35 bg-brand-400/10 text-brand-200'
                    }`}
                  >
                    {selfPerception.label}
                  </span>
                </div>
                {selfPerception.quote && (
                  <p className="mt-1.5 text-xs italic text-white/85">
                    “{selfPerception.quote}”
                  </p>
                )}
                {selfPerception.trajectory && (
                  <p className="mt-1 text-[11px] leading-relaxed text-white/60">
                    {selfPerception.trajectory}
                  </p>
                )}
              </div>
            )}
            {analysis?.executiveSummary && (
              <p className="rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5 text-left text-xs leading-relaxed text-white/80 sm:text-[13px]">
                {analysis.executiveSummary}
              </p>
            )}
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex w-full flex-1 flex-col gap-2.5 sm:flex-row sm:items-stretch">
                {profileVideo?.youtubeId && (
                  <button
                    type="button"
                    onClick={() => setShowProfileVideoModal(true)}
                    className="group flex items-center gap-3 rounded-2xl border border-rose-400/35 bg-gradient-to-r from-rose-500/[0.14] via-white/[0.04] to-transparent p-3 text-left transition hover:border-rose-400/65 hover:bg-rose-500/[0.18] sm:min-w-[270px]"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-500 text-white shadow-md transition group-hover:scale-105">
                      <Play size={18} className="ml-0.5 fill-current" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                        <Film size={13} className="shrink-0 text-rose-300" />
                        Ver Radiografía 50/50 en video
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-white/65">
                        Documentary Collage · {Math.round(profileVideo.durationSec || 60)}s · Voz argentina
                      </span>
                    </span>
                  </button>
                )}
                {(analysis?.summaryAudioUrl || audioEntry?.global?.url) && (
                  <div className="w-full flex-1">
                    <AudioSummaryPlayer
                      src={analysis?.summaryAudioUrl || audioEntry?.global?.url}
                      durationHint={analysis?.summaryAudioDurationSec || audioEntry?.global?.durationSec || 0}
                      title={
                        profileVideo?.youtubeId
                          ? `Escuchar debate extendido de ${politician.name}`
                          : `Escuchar resumen completo de ${politician.name}`
                      }
                      subtitle="Debate 50/50 a dos voces · Español rioplatense · A Quién Voto"
                      variant="hero"
                    />
                  </div>
                )}
              </div>
              <div className="flex shrink-0 justify-center lg:justify-end">
                <SourcesSummaryBadge notebook={analysis?.notebook} />
              </div>
            </div>
          </div>
        )}

        {/* Pestañas */}
        <div className="no-scrollbar relative mt-4 flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
          {PROFILE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition md:text-sm ${
                section === t.id ? 'bg-white text-ink-950 shadow' : 'text-white/60 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Qué se dice de este dirigente: Mitos y realidades verificables */}
      <CandidateMythsSection politician={politician} />

      {/* Contenido de cada pestaña */}
      <div className="mt-6">
        {section === 'posturas' && (
          <div className="space-y-6">
            <AxesPanel
              axes={analysis?.axes ?? []}
              statementsById={ownById}
              onPlayStatement={openStatementById}
              audioByAxis={audioEntry?.axes ?? {}}
              politicianId={politician.id}
              politicianName={politician.name}
            />

            {CANDIDATE_VOTES[politician.id] && (
              <section className="card space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-white sm:text-base">
                      Hechos y votos reales en leyes clave
                    </h2>
                    <p className="text-[11px] text-white/50">
                      Diferenciando voto efectivo en banca o acto del Ejecutivo de postura pública sin banca.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/mapa"
                      className="rounded-lg border border-brand-400/35 bg-brand-400/10 px-2.5 py-1 text-[11px] font-bold text-brand-200 hover:bg-brand-400/20"
                    >
                      Ver mapa ideológico →
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {KEY_LAWS.map((law) => {
                    const entry = CANDIDATE_VOTES[politician.id]?.[law.id];
                    if (!entry) return null;
                    const badge = VOTE_BADGE[entry.code] || VOTE_BADGE.abstencion;
                    return (
                      <div
                        key={law.id}
                        className="rounded-xl border border-white/[0.07] bg-black/25 p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-white">
                            {law.title} <span className="font-normal text-white/45">({law.year})</span>
                          </p>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-white/65">{entry.note}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {section === 'videos' && (
          <div className="animate-fade-up space-y-6">
            {attrs.length > 0 && (
              <section>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={17} className="text-brand-400" />
                  <h2 className="text-sm font-bold text-white">Filtrar por tema</h2>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {attrs.map((a) => (
                    <AttributeChip
                      key={a.id}
                      attribute={a}
                      count={a.count}
                      active={selected === a.id}
                      onClick={() => onAttributeTap(a.id, a.count)}
                      className={a.count === 0 ? 'border-dashed opacity-60' : ''}
                    />
                  ))}
                </div>
              </section>
            )}

            <section>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white">
                  {selectedAttr ? (
                    <>
                      Videos sobre <span style={{ color: selectedAttr.color }}>{selectedAttr.label}</span>
                    </>
                  ) : (
                    'Declaraciones en video'
                  )}
                </h2>
                {selected && (
                  <button type="button" onClick={() => setSelected('')} className="inline-flex items-center gap-1 text-xs text-white/55 hover:text-white">
                    <X size={14} /> Quitar filtro
                  </button>
                )}
              </div>

              {evidence.length === 0 ? (
                <div className="card mt-3 p-6 text-center text-sm text-white/50">
                  {selected
                    ? 'No hay videos publicados para este tema.'
                    : 'Todavía no hay videos publicados para este candidato.'}
                </div>
              ) : (
                <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {evidence.map((s, i) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setPlayer({ items: evidence, index: i, attrId: selected })}
                        className="card flex h-full w-full gap-3.5 p-3 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
                      >
                        <Thumb statement={s} />
                        <div className="min-w-0 flex-1 py-0.5">
                          {s.angle && (
                            <span className="mb-1 inline-block rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/75">
                              {s.angle}
                            </span>
                          )}
                          <p className="line-clamp-3 text-sm font-medium text-white">“{s.quote}”</p>
                          {s.date && (
                            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-white/50">
                              <CalendarDays size={11} /> {formatDateEs(s.date)}
                            </p>
                          )}
                          {s.sourceName && (
                            <p className="mt-0.5 truncate text-[11px] text-white/45">
                              Fuente:{' '}
                              {isSafeHttpUrl(s.sourceUrl) ? (
                                <a
                                  href={s.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  onClick={(e) => e.stopPropagation()}
                                  className="underline hover:text-white"
                                >
                                  {s.sourceName}
                                </a>
                              ) : (
                                s.sourceName
                              )}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {section === 'falacias' && (
          <FallaciesPanel
            fallacies={analysis?.fallacies ?? []}
            crossAccusations={analysis?.crossAccusations ?? []}
            politicianId={politician.id}
            politicianName={politician.name}
          />
        )}

        {section === 'arquetipo' && (
          <ArchetypeTimelinePanel
            keyPoints={analysis?.keyPoints ?? []}
            axes={analysis?.axes ?? []}
            timeline={analysis?.timeline ?? []}
            archiveComparisons={analysis?.archiveComparisons ?? []}
            statements={own}
          />
        )}

        {section === 'archivo' && (
          <ArchivePromisesPanel
            archiveComparisons={analysis?.archiveComparisons ?? []}
            promises={analysis?.promises ?? []}
            crossAccusations={analysis?.crossAccusations ?? []}
            statementsById={ownById}
            onPlayStatement={openStatementById}
            politicianId={politician.id}
            politicianName={politician.name}
          />
        )}

        {section === 'discurso' && (
          <DiscoursePanel
            discourseProfile={analysis?.discourseProfile}
            trajectory={analysis?.trajectory ?? []}
          />
        )}
      </div>

      {/* Modal reproductor 9:16 */}
      {player && (
        <div
          className="animate-pop fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-0 backdrop-blur-md md:p-6"
          onClick={() => setPlayer(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Reproductor de ${politician.name}`}
        >
          <div
            className="relative h-full w-full overflow-hidden bg-black md:h-[min(86dvh,780px)] md:w-auto md:aspect-[9/16] md:rounded-3xl md:border md:border-white/15 md:shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{politician.name}</p>
                {player.attrId && attributesById[player.attrId] && (
                  <p className="truncate text-xs font-semibold" style={{ color: attributesById[player.attrId].color }}>
                    {attributesById[player.attrId].label}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPlayer(null)}
                aria-label="Cerrar reproductor"
                className="grid h-10 w-10 place-items-center rounded-full bg-black/60 backdrop-blur transition hover:bg-black/80"
              >
                <X size={20} />
              </button>
            </div>
            <VerticalFeed
              items={player.items}
              politiciansById={politiciansById}
              attributesById={attributesById}
              activeAttributeId={player.attrId}
              onAttributeClick={(attrId) => {
                setSelected(attrId);
                const filtered = own.filter((s) => (s.attributeIds ?? []).includes(attrId));
                if (filtered.length) setPlayer({ items: filtered, index: 0, attrId });
              }}
              bottomOffset={8}
              initialIndex={Math.min(player.index, Math.max(0, player.items.length - 1))}
              resetKey={`${player.attrId}|${player.index}|${player.items.length}`}
            />
          </div>
        </div>
      )}

      {showProfileVideoModal && profileVideo?.youtubeId && (
        <div
          className="animate-pop fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md md:p-6"
          onClick={() => setShowProfileVideoModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Radiografía en video de ${politician.name}`}
        >
          <div
            className={`relative overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl ${
              profileVideo.aspect === '16:9'
                ? 'aspect-video w-full max-w-4xl'
                : 'aspect-[9/16] h-[min(86dvh,780px)] w-auto max-w-full'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowProfileVideoModal(false)}
              aria-label="Cerrar video"
              className="absolute right-3 top-3 z-40 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-black"
            >
              <X size={18} />
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${profileVideo.youtubeId}?autoplay=1&rel=0`}
              title={profileVideo.title || `Radiografía 50/50 de ${politician.name}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
