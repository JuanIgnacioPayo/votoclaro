import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Film, Pause, Play, Volume2 } from 'lucide-react';
import { useData } from '../lib/DataContext';
import VerticalFeed from '../components/VerticalFeed';
import { detectVideo, youTubeThumb } from '../lib/video';

const BASE_TOP9 = [
  { id: 'javier-milei', displayOrder: 1, name: 'Javier Milei', role: 'Presidente de la Nación' },
  { id: 'axel-kicillof', displayOrder: 2, name: 'Axel Kicillof', role: 'Gobernador de Buenos Aires' },
  { id: 'cristina-fernandez-de-kirchner', displayOrder: 3, name: 'Cristina Fernández de Kirchner', role: 'Expresidenta · PJ' },
  { id: 'mauricio-macri', displayOrder: 4, name: 'Mauricio Macri', role: 'Expresidente · PRO' },
  { id: 'victoria-villarruel', displayOrder: 5, name: 'Victoria Villarruel', role: 'Vicepresidenta de la Nación' },
  { id: 'patricia-bullrich', displayOrder: 6, name: 'Patricia Bullrich', role: 'Ministra de Seguridad' },
  { id: 'guillermo-moreno', displayOrder: 7, name: 'Guillermo Moreno', role: 'Exsecretario de Comercio' },
  { id: 'juan-grabois', displayOrder: 8, name: 'Juan Grabois', role: 'Patria Grande' },
  { id: 'myriam-bregman', displayOrder: 9, name: 'Myriam Bregman', role: 'Frente de Izquierda' },
];

// Horarios de estreno (UTC) para los Shorts programados de hoy 26/12/2026
const SCHEDULED_RELEASE_UTC = {
  IV0PaZGO2do: '2026-12-26T16:00:00Z', // 13:00 ART
  VjDSgteYTmo: '2026-12-26T22:00:00Z', // 19:00 ART
  hcyVdfUu07k: '2026-12-27T00:00:00Z', // 21:00 ART
  GB0spdH2cB4: '2026-12-27T02:00:00Z', // 23:00 ART
};

const LOCAL_THUMB_BY_YT = {
  PD31h4F2140: '/thumbs/milei-ep01-superavit.jpg',
  IV0PaZGO2do: '/thumbs/milei-ep02-canasta-ipc.jpg',
  VjDSgteYTmo: '/thumbs/milei-ep03-economia-dual.jpg',
  hcyVdfUu07k: '/thumbs/milei-ep04-sector-externo.jpg',
  GB0spdH2cB4: '/thumbs/milei-ep05-industria-pymes.jpg',
};

function getOrder(pol) {
  const explicit = Number(pol?.displayOrder);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const found = BASE_TOP9.find((b) => b.id === pol?.id);
  return found ? found.displayOrder : 99;
}

function getInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (typeof val?.toDate === 'function') return val.toDate().getTime();
  const parsed = Date.parse(String(val));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatArtHour(isoUtc) {
  try {
    return new Date(isoUtc).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Argentina/Buenos_Aires',
    });
  } catch {
    return '';
  }
}

/** Home ultra minimalista: grilla 3×3 siempre completa + Play de audio en esquina + fila scrolleable de videos. */
export default function HomePage() {
  const { politicians, politiciansById, statements, loading } = useData();
  const [player, setPlayer] = useState(null);
  const [audioIndex, setAudioIndex] = useState({});
  const [playingId, setPlayingId] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const audioRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/audio/index.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setAudioIndex(data);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const toggleCandidateAudio = async (e, polId, audioUrl) => {
    e.preventDefault();
    e.stopPropagation();
    if (!audioUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('ended', () => setPlayingId(''));
    }
    const el = audioRef.current;
    if (playingId === polId && !el.paused) {
      el.pause();
      setPlayingId('');
      return;
    }
    if (el.src !== new URL(audioUrl, window.location.origin).href) {
      el.src = audioUrl;
    }
    try {
      await el.play();
      setPlayingId(polId);
    } catch {
      setPlayingId('');
    }
  };

  // Combinar Firestore con BASE_TOP9 para que la grilla 3×3 SIEMPRE muestre las 9 fotos ordenadas
  const ordered = useMemo(() => {
    const byId = new Map();
    for (const b of BASE_TOP9) {
      byId.set(b.id, { ...b, _placeholder: true });
    }
    for (const p of politicians ?? []) {
      if (!p?.id) continue;
      const base = byId.get(p.id) ?? {};
      byId.set(p.id, { ...base, ...p, _placeholder: false });
    }
    return [...byId.values()]
      .sort((a, b) => {
        const diff = getOrder(a) - getOrder(b);
        if (diff !== 0) return diff;
        return String(a?.name ?? '').localeCompare(String(b?.name ?? ''), 'es');
      })
      .slice(0, 9);
  }, [politicians]);

  // Videos: primero los ya públicos/estrenados, luego los programados del día (scrolleables)
  const latestVideos = useMemo(() => {
    const now = Date.now();
    return [...(statements ?? [])]
      .filter((s) => Boolean(s?.videoUrl))
      .map((s) => {
        const yt = s?.youtubeId ?? detectVideo(s?.videoUrl).youtubeId;
        const schedIso = s?.publishAt || (yt ? SCHEDULED_RELEASE_UTC[yt] : '');
        const isScheduled = Boolean(schedIso && Date.parse(schedIso) > now);
        const thumbSrc = s?.thumbUrl || (yt ? LOCAL_THUMB_BY_YT[yt] : '') || (yt ? youTubeThumb(yt) : '');
        return { ...s, _yt: yt, _schedIso: schedIso, _isScheduled: isScheduled, _thumbSrc: thumbSrc };
      })
      .sort((a, b) => {
        // Públicos disponibles SIEMPRE primero
        if (a._isScheduled !== b._isScheduled) return a._isScheduled ? 1 : -1;
        // Entre programados, el que estrena antes primero
        if (a._isScheduled && b._isScheduled) {
          return Date.parse(a._schedIso) - Date.parse(b._schedIso);
        }
        return toTimestampMs(b?.createdAt || b?.date) - toTimestampMs(a?.createdAt || a?.date);
      });
  }, [statements]);

  const playableVideos = useMemo(
    () => latestVideos.filter((v) => !v._isScheduled),
    [latestVideos],
  );

  const handleVideoClick = (video) => {
    if (video._isScheduled) {
      const hr = formatArtHour(video._schedIso);
      setToastMsg(`Este video se estrena hoy a las ${hr} hs en YouTube.`);
      window.setTimeout(() => setToastMsg(''), 3500);
      return;
    }
    const idx = playableVideos.findIndex((v) => v.id === video.id);
    setPlayer({ items: playableVideos, index: idx >= 0 ? idx : 0 });
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-3 pb-16 pt-6 sm:px-6 sm:pt-10">
      {/* 1. Grilla 3×3 de dirigentes */}
      <div className="mb-5 text-center sm:mb-7">
        <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-2xl">
          Dirigentes
        </h1>
        <p className="mt-1 text-xs text-white/45 sm:text-sm">
          Tocá un perfil para ver posturas y fuentes, o el botón de play para escuchar su resumen.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.04]"
            />
          ))}
        </div>
      ) : (
        <section aria-label="Grilla de dirigentes" className="grid grid-cols-3 gap-2.5 sm:gap-5">
          {ordered.map((pol) => {
            const definedAxes = (pol?.analysis?.axes ?? []).filter(
              (a) => a.clarity && a.clarity !== 'Sin datos',
            ).length;
            const hasFullMaterial = definedAxes >= 3;
            const imgSrc = `/avatars/${pol.id}.jpg`;
            const globalAudioUrl = pol?.analysis?.summaryAudioUrl || audioIndex?.[pol.id]?.global?.url || '';
            const isPlaying = playingId === pol.id;

            const cardInner = (
              <>
                <img
                  src={imgSrc}
                  alt={pol.name}
                  loading="lazy"
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (el.dataset.fallbackDone) {
                      el.style.display = 'none';
                      return;
                    }
                    el.dataset.fallbackDone = '1';
                    if (pol.photoUrl && !pol.photoUrl.endsWith(imgSrc)) {
                      el.src = pol.photoUrl;
                    } else {
                      el.style.display = 'none';
                    }
                  }}
                  className={`h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03] ${
                    hasFullMaterial ? '' : 'opacity-75 grayscale-[25%]'
                  }`}
                />
                <div className="pointer-events-none absolute inset-0 -z-10 grid place-items-center bg-gradient-to-br from-ink-800 to-ink-950 text-xl font-black text-white/30 sm:text-3xl">
                  {getInitials(pol.name)}
                </div>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/25 to-transparent" />

                {/* Estado arriba a la derecha */}
                {hasFullMaterial ? (
                  <span
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                    title="Análisis verificado completo"
                  />
                ) : (
                  <span className="absolute right-1.5 top-1.5 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[9px] font-bold tracking-wide text-white/75 backdrop-blur-md sm:right-2.5 sm:top-2.5 sm:text-[10px]">
                    En análisis
                  </span>
                )}

                {/* Nombre + rol (dejando espacio a la derecha para el botón de audio) */}
                <div className="absolute bottom-2 left-2 right-10 sm:bottom-3.5 sm:left-3.5 sm:right-12">
                  <p className="line-clamp-2 text-[11px] font-extrabold leading-tight text-white drop-shadow sm:text-sm">
                    {pol.name}
                  </p>
                  {pol.role && (
                    <p className="mt-0.5 hidden truncate text-[11px] font-medium text-white/65 sm:block">
                      {pol.role}
                    </p>
                  )}
                </div>

                {/* Botón Play de resumen de audio en esquina inferior derecha */}
                {globalAudioUrl && (
                  <button
                    type="button"
                    onClick={(e) => toggleCandidateAudio(e, pol.id, globalAudioUrl)}
                    aria-label={isPlaying ? `Pausar resumen de ${pol.name}` : `Escuchar resumen de ${pol.name}`}
                    title={isPlaying ? 'Pausar resumen' : 'Escuchar resumen de audio'}
                    className={`absolute bottom-2 right-2 z-10 grid h-7 w-7 place-items-center rounded-full border shadow-lg backdrop-blur-md transition active:scale-95 sm:bottom-3 sm:right-3 sm:h-8 sm:w-8 ${
                      isPlaying
                        ? 'border-brand-300 bg-brand-400 text-ink-950 ring-2 ring-brand-400/50'
                        : 'border-white/25 bg-black/65 text-white hover:border-brand-400 hover:bg-brand-400 hover:text-ink-950'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause size={12} className="fill-current sm:h-3.5 sm:w-3.5" />
                    ) : (
                      <Play size={12} className="ml-0.5 fill-current sm:h-3.5 sm:w-3.5" />
                    )}
                  </button>
                )}
              </>
            );

            return pol._placeholder ? (
              <div
                key={pol.id}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900"
              >
                {cardInner}
              </div>
            ) : (
              <Link
                key={pol.id}
                to={`/perfiles/${pol.id}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                {cardInner}
              </Link>
            );
          })}
        </section>
      )}

      {/* Indicador discreto cuando está sonando un resumen de audio */}
      {playingId && (
        <div className="mt-4 flex items-center justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/35 bg-brand-400/10 px-3.5 py-1.5 text-xs font-semibold text-brand-200">
            <Volume2 size={14} className="animate-pulse text-brand-300" />
            Escuchando resumen de {ordered.find((p) => p.id === playingId)?.name || 'dirigente'}
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                setPlayingId('');
              }}
              className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/20"
            >
              Pausar
            </button>
          </div>
        </div>
      )}

      {/* 2. Fila scrolleable horizontal de últimos videos (3 columnas visibles) */}
      {latestVideos.length > 0 && (
        <section aria-label="Últimos videos publicados" className="mt-10 sm:mt-12">
          <div className="mb-4 flex items-center justify-between px-1 sm:mb-5">
            <h2 className="text-sm font-extrabold tracking-tight text-white/90 sm:text-base">
              Últimos videos
            </h2>
            {latestVideos.length > 3 && (
              <span className="text-[11px] font-medium text-white/40">
                Deslizá →
              </span>
            )}
          </div>

          {toastMsg && (
            <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-center text-xs font-semibold text-amber-200">
              {toastMsg}
            </div>
          )}

          <div className="-mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:-mx-1 sm:gap-5 sm:px-1 [&::-webkit-scrollbar]:hidden">
            {latestVideos.map((st) => {
              const pol = politiciansById?.[st.politicianId];

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleVideoClick(st)}
                  className="group relative aspect-[9/16] w-[31%] min-w-[31%] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 text-left transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 sm:w-[calc((100%-40px)/3)] sm:min-w-[calc((100%-40px)/3)]"
                >
                  {st._thumbSrc ? (
                    <img
                      src={st._thumbSrc}
                      alt={st.angle || st.quote || 'Video verificable'}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
                        st._isScheduled ? 'opacity-65' : ''
                      }`}
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-ink-900 text-white/30">
                      <Film size={24} />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/25 to-black/20" />

                  {st._isScheduled && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-black/70 px-2 py-0.5 text-[9px] font-bold text-amber-200 backdrop-blur-md sm:text-[10px]">
                      <Clock size={10} /> Estrena {formatArtHour(st._schedIso)} hs
                    </span>
                  )}

                  <div className="pointer-events-none absolute inset-0 grid place-items-center">
                    <div
                      className={`grid h-9 w-9 place-items-center rounded-full border shadow-lg backdrop-blur-md transition duration-200 sm:h-11 sm:w-11 ${
                        st._isScheduled
                          ? 'border-white/20 bg-black/60 text-white/60'
                          : 'border-white/25 bg-black/55 text-white group-hover:scale-110 group-hover:bg-brand-400 group-hover:text-ink-950'
                      }`}
                    >
                      {st._isScheduled ? (
                        <Clock size={16} />
                      ) : (
                        <Play size={16} className="ml-0.5 fill-current sm:h-[18px] sm:w-[18px]" />
                      )}
                    </div>
                  </div>

                  <div className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3">
                    <p className="line-clamp-2 text-[10px] font-bold leading-snug text-white drop-shadow sm:text-xs">
                      {st.angle || st.quote}
                    </p>
                    {pol?.name && (
                      <p className="mt-0.5 hidden truncate text-[10px] font-medium text-white/60 sm:block">
                        {pol.name}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {player && (
        <VerticalFeed
          statements={player.items}
          initialIndex={player.index}
          onClose={() => setPlayer(null)}
        />
      )}
    </div>
  );
}
