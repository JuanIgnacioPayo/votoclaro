import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight, Clock, Compass, ExternalLink, Eye, EyeOff, Film, Gavel, Landmark, Map as MapIcon, Pause, Play, Scale, Volume2, X } from 'lucide-react';
import { useData } from '../lib/DataContext';
import { detectVideo, youTubeThumb } from '../lib/video';
import { useModalBackClose } from '../lib/useModalBackClose';
import { usePageMeta } from '../lib/usePageMeta';
import { CURRENT_GESTION, GESTIONES } from '../data/gestiones';
import TopicSearchBar from '../components/TopicSearchBar';
import DataStoriesSection from '../components/DataStoriesSection';
import PresidentialTimelineChart from '../components/PresidentialTimelineChart';
import AdminParadigmsMap from '../components/AdminParadigmsMap';
import RecentFactchecksSection from '../components/RecentFactchecksSection';

const BASE_TOP9 = [
  { id: 'javier-milei', displayOrder: 1, name: 'Javier Milei', role: 'Presidente de la Nación' },
  { id: 'cristina-fernandez-de-kirchner', displayOrder: 2, name: 'Cristina Fernández de Kirchner', role: 'Expresidenta · PJ' },
  { id: 'mauricio-macri', displayOrder: 3, name: 'Mauricio Macri', role: 'Expresidente · PRO' },
  { id: 'axel-kicillof', displayOrder: 4, name: 'Axel Kicillof', role: 'Gobernador de Buenos Aires' },
  { id: 'victoria-villarruel', displayOrder: 5, name: 'Victoria Villarruel', role: 'Vicepresidenta de la Nación' },
  { id: 'patricia-bullrich', displayOrder: 6, name: 'Patricia Bullrich', role: 'Ministra de Seguridad' },
  { id: 'guillermo-moreno', displayOrder: 7, name: 'Guillermo Moreno', role: 'Exsecretario de Comercio' },
  { id: 'juan-grabois', displayOrder: 8, name: 'Juan Grabois', role: 'Patria Grande' },
  { id: 'myriam-bregman', displayOrder: 9, name: 'Myriam Bregman', role: 'Frente de Izquierda' },
];

const BASE_SECONDARY = [
  { id: 'karina-milei', displayOrder: 10, name: 'Karina Milei', role: 'Sec. Gral. de la Presidencia' },
  { id: 'nicolas-del-cano', displayOrder: 11, name: 'Nicolás del Caño', role: 'Frente de Izquierda' },
  { id: 'sergio-massa', displayOrder: 12, name: 'Sergio Massa', role: 'Frente Renovador' },
  { id: 'jorge-macri', displayOrder: 13, name: 'Jorge Macri', role: 'Jefe de Gobierno CABA' },
  { id: 'martin-lousteau', displayOrder: 14, name: 'Martín Lousteau', role: 'UCR' },
  { id: 'maximiliano-pullaro', displayOrder: 15, name: 'Maximiliano Pullaro', role: 'Gobernador de Santa Fe' },
  { id: 'martin-llaryora', displayOrder: 16, name: 'Martín Llaryora', role: 'Gobernador de Córdoba' },
  { id: 'miguel-angel-pichetto', displayOrder: 17, name: 'Miguel Ángel Pichetto', role: 'Encuentro Federal' },
  { id: 'cesar-biondini', displayOrder: 18, name: 'César Biondini', role: 'Frente Patriota Federal' },
];

const ALL_BASE = [...BASE_TOP9, ...BASE_SECONDARY];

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
  const found = ALL_BASE.find((b) => b.id === pol?.id);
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

function formatMmSs(sec) {
  const s = Number(sec);
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

/** Home ultra minimalista: grilla 3×3 siempre completa + Play de audio en esquina + fila scrolleable de videos. */
export default function HomePage() {
  usePageMeta({
    title: 'A Quién Voto · Análisis político independiente Análisis político independiente',
    description:
      '¿A quién voto en Argentina? Sin baits, sin fakes, sin mentiras ni manipulaciones. Posturas verificadas, chequeo de datos oficiales y análisis de la Gestión Actual y 18 dirigentes.',
    path: '/',
  });
  const { politicians, politiciansById, statements, loading } = useData();
  const [player, setPlayer] = useState(null);
  const [audioIndex, setAudioIndex] = useState({});
  const [playingId, setPlayingId] = useState('');
  const [activeAudioId, setActiveAudioId] = useState('');
  const [audioProgress, setAudioProgress] = useState({ current: 0, duration: 0 });
  const [toastMsg, setToastMsg] = useState('');
  const audioRef = useRef(null);
  const videosRowRef = useRef(null);

  const scrollVideosRow = (dir) => {
    const el = videosRowRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.85));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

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

  const toggleCandidateAudio = (e, polId, audioUrl, fallbackDuration = 0) => {
    e.preventDefault();
    e.stopPropagation();
    const el = audioRef.current;
    if (!audioUrl || !el) return;

    if (playingId === polId && !el.paused) {
      el.pause();
      setPlayingId('');
      return;
    }

    const targetHref = new URL(audioUrl, window.location.origin).href;
    if (el.src !== targetHref) {
      el.src = audioUrl;
      setAudioProgress({ current: 0, duration: Number(fallbackDuration) || 0 });
    }
    setActiveAudioId(polId);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setPlayingId(polId);
        })
        .catch(() => {
          setPlayingId('');
          setToastMsg('Tocá de nuevo para reproducir el audio en tu dispositivo.');
          setTimeout(() => setToastMsg(''), 3000);
        });
    } else {
      setPlayingId(polId);
    }
  };

  // Combinar Firestore con todos los dirigentes base en una única lista ordenada
  const ordered = useMemo(() => {
    const byId = new Map();
    for (const b of ALL_BASE) {
      byId.set(b.id, { ...b, _placeholder: true });
    }
    for (const p of politicians ?? []) {
      if (!p?.id) continue;
      const base = byId.get(p.id) ?? {};
      byId.set(p.id, { ...base, ...p, _placeholder: false });
    }
    return [...byId.values()].sort((a, b) => {
      const diff = getOrder(a) - getOrder(b);
      if (diff !== 0) return diff;
      return String(a?.name ?? '').localeCompare(String(b?.name ?? ''), 'es');
    });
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

  useModalBackClose(Boolean(player), () => setPlayer(null));

  useEffect(() => {
    if (!player) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') {
        setPlayer((p) => (p && p.index + 1 < p.items.length ? { ...p, index: p.index + 1 } : p));
      } else if (e.key === 'ArrowLeft') {
        setPlayer((p) => (p && p.index > 0 ? { ...p, index: p.index - 1 } : p));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player]);

  const renderPoliticianCard = (pol) => {
    const definedAxes = (pol?.analysis?.axes ?? []).filter(
      (a) => a.clarity && a.clarity !== 'Sin datos',
    ).length;
    const hasFullMaterial = definedAxes >= 3;
    const imgSrc = `/avatars/${pol.id}.jpg?v=2`;
    const globalAudioUrl = pol?.analysis?.summaryAudioUrl || audioIndex?.[pol.id]?.global?.url || '';
    const globalDurationSec =
      Number(pol?.analysis?.summaryAudioDurationSec) ||
      Number(audioIndex?.[pol.id]?.global?.durationSec) ||
      0;
    const isPlaying = playingId === pol.id;
    const isActiveAudio = activeAudioId === pol.id;
    const effDuration = isActiveAudio && audioProgress.duration > 0 ? audioProgress.duration : globalDurationSec;
    const effCurrent = isActiveAudio ? audioProgress.current : 0;
    const pct = effDuration > 0 ? Math.min(1, Math.max(0, effCurrent / effDuration)) : 0;
    const ringRadius = 15;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringOffset = ringCirc * (1 - pct);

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

        {/* Nombre + rol (dejando espacio a la derecha si hay botón de audio) */}
        <div
          className={`absolute bottom-2 left-2 sm:bottom-3.5 sm:left-3.5 ${
            globalAudioUrl ? 'right-11 sm:right-12' : 'right-2 sm:right-3.5'
          }`}
        >
          <p className="line-clamp-2 text-[11px] font-extrabold leading-tight text-white drop-shadow sm:text-sm">
            {pol.name}
          </p>
          {pol.role && (
            <p className="mt-0.5 hidden truncate text-[11px] font-medium text-white/65 sm:block">
              {pol.role}
            </p>
          )}
        </div>
      </>
    );

    const playButtonNode = globalAudioUrl ? (
      <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1.5 sm:bottom-3 sm:right-3">
        {isActiveAudio && effDuration > 0 && (
          <span className="hidden rounded-full border border-brand-400/35 bg-black/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-brand-200 backdrop-blur-md sm:inline-block">
            {formatMmSs(effCurrent)} / {formatMmSs(effDuration)}
          </span>
        )}
        <button
          type="button"
          onClick={(e) => toggleCandidateAudio(e, pol.id, globalAudioUrl, globalDurationSec)}
          aria-label={isPlaying ? `Pausar resumen de ${pol.name}` : `Escuchar resumen de ${pol.name}`}
          title={
            effDuration > 0
              ? `${isPlaying ? 'Pausar' : 'Escuchar'} resumen (${formatMmSs(effCurrent)} / ${formatMmSs(effDuration)})`
              : isPlaying
                ? 'Pausar resumen'
                : 'Escuchar resumen de audio'
          }
          className={`relative grid h-9 w-9 touch-manipulation place-items-center rounded-full shadow-lg backdrop-blur-md transition active:scale-95 sm:h-9 sm:w-9 ${
            isPlaying
              ? 'bg-brand-400/25 text-white ring-1 ring-brand-400/50'
              : 'bg-black/75 text-white hover:bg-brand-400/25'
          }`}
        >
          <svg
            viewBox="0 0 36 36"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="18"
              cy="18"
              r={ringRadius}
              fill="none"
              stroke={isPlaying ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.28)'}
              strokeWidth="2.5"
            />
            {pct > 0 && (
              <circle
                cx="18"
                cy="18"
                r={ringRadius}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-200"
              />
            )}
          </svg>
          {isPlaying ? (
            <Pause size={13} className="relative z-10 fill-current text-brand-200 sm:h-3.5 sm:w-3.5" />
          ) : (
            <Play size={13} className="relative z-10 ml-0.5 fill-current sm:h-3.5 sm:w-3.5" />
          )}
        </button>
      </div>
    ) : null;

    return pol._placeholder ? (
      <div
        key={pol.id}
        className="group relative block aspect-[3/4] w-full min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900"
      >
        {cardInner}
        {playButtonNode}
      </div>
    ) : (
      <div
        key={pol.id}
        className="group relative aspect-[3/4] w-full min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50"
      >
        <Link
          to={`/perfiles/${pol.id}`}
          className="absolute inset-0 block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
        >
          {cardInner}
        </Link>
        {playButtonNode}
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      {/* 0. Bloque destacado: Gestión Actual (2023–2027) + archivo de gestiones */}
      <section aria-label="Gestión Actual" className="mb-7 sm:mb-9">
        <Link
          to={`/gestion/${CURRENT_GESTION.id}`}
          className="card group relative flex flex-col gap-3 overflow-hidden border-brand-400/25 bg-gradient-to-br from-brand-400/[0.08] via-white/[0.02] to-violet-500/[0.06] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/55 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-400/35 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-200">
                <Landmark size={11} /> Actualidad del país
              </span>
              <span className="text-[11px] font-medium text-white/45">
                {CURRENT_GESTION.analyses.length} análisis macro · Datos oficiales
              </span>
            </div>
            <h2 className="text-base font-extrabold tracking-tight text-white group-hover:text-brand-200 sm:text-lg">
              {CURRENT_GESTION.title}
            </h2>
            <p className="line-clamp-2 text-xs leading-relaxed text-white/65">
              Inflación en pesos y dólares, ancla cambiaria y carry trade, superávit fiscal, empleo privado y gestiones anteriores (2007–2023).
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-brand-400/35 bg-brand-400/15 px-3.5 py-2 text-xs font-bold text-brand-200 transition group-hover:bg-brand-400 group-hover:text-ink-950 sm:self-center">
            Ver análisis <ChevronRight size={14} />
          </span>
        </Link>

        {/* Accesos rápidos de alto valor: 6 botones simétricos (2x3 móvil, 3x2 tablet, 6x1 escritorio) */}
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 sm:gap-2.5">
          <Link
            to="/brujula"
            className="flex items-center justify-between gap-1.5 rounded-2xl border border-brand-400/25 bg-brand-400/[0.06] px-3 py-2.5 text-xs font-bold text-white/90 transition hover:border-brand-400/55 hover:bg-brand-400/15 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Compass size={14} className="shrink-0 text-brand-300" />
              <span className="truncate">Test: ¿A quién voto?</span>
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/40" />
          </Link>
          <Link
            to="/mapa"
            className="flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-bold text-white/85 transition hover:border-emerald-400/45 hover:bg-emerald-400/10 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapIcon size={14} className="shrink-0 text-emerald-300" />
              <span className="truncate">Espectro y votos</span>
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/40" />
          </Link>
          <Link
            to="/punto-ciego"
            className="flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-bold text-white/85 transition hover:border-amber-400/45 hover:bg-amber-400/10 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <EyeOff size={14} className="shrink-0 text-amber-300" />
              <span className="truncate">Punto Ciego</span>
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/40" />
          </Link>
          <Link
            to="/comparar/javier-milei-vs-axel-kicillof"
            className="flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-bold text-white/85 transition hover:border-brand-400/45 hover:bg-brand-400/10 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Scale size={14} className="shrink-0 text-violet-300" />
              <span className="truncate">Comparar</span>
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/40" />
          </Link>
          <Link
            to="/justicia"
            className="flex items-center justify-between gap-1.5 rounded-2xl border border-rose-400/25 bg-rose-500/[0.05] px-3 py-2.5 text-xs font-bold text-white/90 transition hover:border-rose-400/55 hover:bg-rose-500/15 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Gavel size={14} className="shrink-0 text-rose-300" />
              <span className="truncate">Expediente Judicial</span>
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/40" />
          </Link>
          <Link
            to="/historia"
            className="flex items-center justify-between gap-1.5 rounded-2xl border border-amber-400/25 bg-amber-500/[0.05] px-3 py-2.5 text-xs font-bold text-white/90 transition hover:border-amber-400/55 hover:bg-amber-500/15 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <BookOpen size={14} className="shrink-0 text-amber-300" />
              <span className="truncate">Personajes importantes</span>
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/40" />
          </Link>
        </div>

        {/* Enlace destacado al portal hermano de seguimiento parlamentario */}
        <a
          href="https://votoclaro.com.ar"
          target="_blank"
          rel="noopener"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-400/25 bg-gradient-to-r from-brand-500/[0.09] via-white/[0.02] to-emerald-500/[0.07] px-3.5 py-2.5 text-xs transition hover:border-brand-400/55 hover:bg-brand-500/[0.14]"
        >
          <span className="inline-flex items-center gap-2 font-bold text-white/90">
            <Landmark size={15} className="shrink-0 text-brand-300" />
            <span>
              <strong>Congreso Nacional:</strong> seguí a los 257 Diputados y 72 Senadores en{' '}
              <span className="text-brand-300 underline decoration-brand-400/50 underline-offset-2">
                votoclaro.com.ar
              </span>
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-200">
            Abrir portal <ExternalLink size={12} />
          </span>
        </a>
      </section>

      {/* Chequeos recientes al Presidente (en vivo desde Firestore + seed de hoy) */}
      <RecentFactchecksSection />

      {/* Buscador instantáneo por tema */}
      <TopicSearchBar politicians={ordered} />

      {/* 1. Grilla 3×3 de dirigentes */}
      <div className="mb-5 text-center sm:mb-7">
        <p className="mb-2 inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-bold tracking-wide text-brand-200">
          Sin baits, sin fakes, sin mentiras ni manipulaciones
        </p>
        <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-2xl">
          Dirigentes
        </h1>
        <p className="mt-1 text-xs text-white/45 sm:text-sm">
          Tocá un perfil para ver posturas y fuentes, o el botón de play para escuchar su resumen.
        </p>
        <p className="mx-auto mt-1.5 max-w-2xl text-[11px] text-white/40">
          Incluimos a los 18 dirigentes y referentes de mayor peso en el debate público argentino: aparecer acá no implica que tengan candidatura oficializada.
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
        <section aria-label="Grilla de dirigentes" className="grid w-full grid-cols-3 gap-2.5 sm:gap-5">
          {ordered.map(renderPoliticianCard)}
        </section>
      )}

      {/* Indicador discreto con barra de progreso y tiempo cuando está sonando un resumen de audio */}
      {playingId && (
        <div className="mt-4 flex items-center justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-4 py-1.5 text-xs font-semibold text-brand-200">
            <Volume2 size={14} className="animate-pulse text-brand-300" />
            <span>{ordered.find((p) => p.id === playingId)?.name || 'Dirigente'}</span>
            {audioProgress.duration > 0 && (
              <span className="tabular-nums text-[11px] text-white/75">
                {formatMmSs(audioProgress.current)} / {formatMmSs(audioProgress.duration)}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                setPlayingId('');
              }}
              className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/20"
            >
              Pausar
            </button>
          </div>
        </div>
      )}

      {/* 1b. Historial de Presidencias (1983–2027) — línea de tiempo interactiva + últimas 4 fichas */}
      <section aria-label="Historial de Presidencias" className="mt-10 snap-start scroll-mt-[68px] sm:mt-12 space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-200">
              <Landmark size={11} /> Historial de Presidencias (1983–2027)
            </span>
            <h2 className="mt-1.5 text-base font-extrabold tracking-tight text-white sm:text-lg">
              La historia presidencial en gráficos comparables
            </h2>
            <p className="mt-0.5 text-xs text-white/50">
              Cambiá el indicador en el eje Y para comparar gestiones con datos oficiales. Tocá cualquier presidente para abrir su ficha completa.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/historia"
              className="text-xs font-bold text-amber-300 hover:text-amber-200 hover:underline"
            >
              Mapa de personajes históricos →
            </Link>
            <Link
              to="/gestion/2019-2023"
              className="text-xs font-bold text-brand-300 hover:text-brand-200 hover:underline"
            >
              Ver fichas históricas →
            </Link>
          </div>
        </div>

        {/* Gráfico interactivo en línea de tiempo (1983–2027) */}
        <PresidentialTimelineChart />

        {/* Acceso rápido a las últimas 4 presidencias con sus métricas clave */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GESTIONES.slice(0, 4).map((g) => (
            <Link
              key={g.id}
              to={`/gestion/${g.id}`}
              className={`card group flex flex-col justify-between p-3.5 transition hover:-translate-y-0.5 hover:border-brand-400/45 ${
                g.isCurrent ? 'border-brand-400/30 bg-brand-400/[0.04]' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2.5">
                  {g.photoUrl && (
                    <img
                      src={g.photoUrl}
                      alt={g.president || g.title}
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl border border-white/15 object-cover object-top"
                    />
                  )}
                  <div className="min-w-0">
                    <span className="inline-block rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold text-brand-200">
                      {g.period}
                    </span>
                    <h3 className="mt-0.5 truncate text-xs font-extrabold text-white group-hover:text-brand-200 sm:text-sm">
                      {g.president || g.title}
                    </h3>
                  </div>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {(g.metrics || []).slice(0, 3).map((m) => (
                    <li
                      key={m.label}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="truncate text-white/60">{m.label}</span>
                      <span
                        className={`shrink-0 font-extrabold ${
                          m.signal === 'favorable'
                            ? 'text-emerald-300'
                            : m.signal === 'alerta'
                              ? 'text-rose-300'
                              : 'text-amber-200'
                        }`}
                      >
                        {m.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px] font-bold text-brand-300 group-hover:text-brand-200">
                <span>{(g.analyses || []).length} informes oficiales</span>
                <span>Ver balance →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. Fila scrolleable horizontal de últimos videos (3 columnas visibles) */}
      {latestVideos.length > 0 && (
        <section aria-label="Últimos videos publicados" className="mt-10 snap-start scroll-mt-[68px] sm:mt-12">
          <div className="mb-4 flex items-center justify-between px-1 sm:mb-5">
            <h2 className="text-sm font-extrabold tracking-tight text-white/90 sm:text-base">
              Últimos videos
            </h2>
            {latestVideos.length > 3 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollVideosRow(-1)}
                  aria-label="Videos anteriores"
                  className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-white/[0.06] text-white/80 transition hover:border-brand-400/50 hover:bg-white/15 hover:text-white active:scale-95"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollVideosRow(1)}
                  aria-label="Siguientes videos"
                  className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-white/[0.06] text-white/80 transition hover:border-brand-400/50 hover:bg-white/15 hover:text-white active:scale-95"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>

          {toastMsg && (
            <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-center text-xs font-semibold text-amber-200">
              {toastMsg}
            </div>
          )}

          <div
            ref={videosRowRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && videosRowRef.current) {
                videosRowRef.current.scrollLeft += e.deltaY;
              }
            }}
            className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:-mx-1 sm:gap-4 sm:px-1 [&::-webkit-scrollbar]:hidden"
          >
            {latestVideos.map((st) => {
              const pol = politiciansById?.[st.politicianId];

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleVideoClick(st)}
                  className="group relative aspect-video w-[78%] min-w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 text-left transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 sm:w-[calc((100%-32px)/3)] sm:min-w-[calc((100%-32px)/3)]"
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

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/25 to-black/15" />

                  {st._isScheduled ? (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-black/75 px-2 py-0.5 text-[10px] font-bold text-amber-200 backdrop-blur-md">
                      <Clock size={10} /> Estrena {formatArtHour(st._schedIso)} hs
                    </span>
                  ) : (
                    typeof st.views === 'number' && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-bold tabular-nums text-white/85 backdrop-blur-md">
                        <Eye size={10} className="text-brand-300" /> {new Intl.NumberFormat('es-AR').format(st.views)}
                      </span>
                    )
                  )}

                  <div className="pointer-events-none absolute inset-0 grid place-items-center">
                    <div
                      className={`grid h-10 w-10 place-items-center rounded-full border shadow-lg backdrop-blur-md transition duration-200 sm:h-11 sm:w-11 ${
                        st._isScheduled
                          ? 'border-white/20 bg-black/60 text-white/60'
                          : 'border-white/25 bg-black/55 text-white group-hover:scale-110 group-hover:bg-brand-400 group-hover:text-ink-950'
                      }`}
                    >
                      {st._isScheduled ? (
                        <Clock size={16} />
                      ) : (
                        <Play size={17} className="ml-0.5 fill-current" />
                      )}
                    </div>
                  </div>

                  <div className="absolute inset-x-2.5 bottom-2.5 sm:inset-x-3 sm:bottom-3">
                    <p className="line-clamp-2 text-xs font-bold leading-snug text-white drop-shadow">
                      {st.angle || st.quote}
                    </p>
                    {pol?.name ? (
                      <p className="mt-0.5 truncate text-[10px] font-medium text-white/65">
                        {pol.name}
                      </p>
                    ) : st.politicianId?.startsWith('gestion-') ? (
                      <p className="mt-0.5 truncate text-[10px] font-medium text-brand-300/80">
                        Gestión Actual (2023–2027)
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Anteúltima sección (justo arriba de "Sin financiamiento"): Gráficos explicados con analogías a pantalla completa */}
      <DataStoriesSection />

      {/* Mapa de Paradigmas por Sector Ideológico (SOLO VISIBLE PARA ADMINISTRADOR) */}
      <AdminParadigmsMap />

      {/* Reproductor de audio nativo en el DOM para máxima compatibilidad en iOS Safari y Android Chrome */}
      <audio
        ref={audioRef}
        playsInline
        preload="none"
        className="hidden"
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          setAudioProgress((prev) => ({
            current: a.currentTime || 0,
            duration: Number.isFinite(a.duration) && a.duration > 0 ? a.duration : prev.duration,
          }));
        }}
        onLoadedMetadata={(e) => {
          const a = e.currentTarget;
          if (Number.isFinite(a.duration) && a.duration > 0) {
            setAudioProgress((prev) => ({ ...prev, duration: a.duration }));
          }
        }}
        onEnded={() => {
          setPlayingId('');
          setAudioProgress((prev) => ({ current: 0, duration: prev.duration }));
        }}
      />

      {player && (() => {
        const active = player.items[player.index];
        if (!active) return null;
        const activePol = politiciansById?.[active.politicianId];
        const ytId = active._yt;
        const watchUrl = ytId ? `https://www.youtube.com/watch?v=${ytId}` : active.videoUrl;
        const canPrev = player.index > 0;
        const canNext = player.index + 1 < player.items.length;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
            onClick={() => setPlayer(null)}
            role="dialog"
            aria-modal="true"
            aria-label={active.angle || 'Reproductor de video'}
          >
            <div
              className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-ink-950 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {active.angle || active.quote || 'Video verificable'}
                  </p>
                  {activePol?.name && (
                    <p className="truncate text-xs text-white/50">{activePol.name}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {watchUrl && (
                    <a
                      href={watchUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:border-brand-400/50 hover:text-white"
                    >
                      YouTube <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPlayer(null)}
                    aria-label="Cerrar reproductor"
                    className="grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-white/75 transition hover:bg-white/15 hover:text-white"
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

              <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3">
                <p className="line-clamp-2 text-xs text-white/65">
                  {active.quote || active.sourceName || 'Análisis verificable A Quién Voto'}
                </p>
                {player.items.length > 1 && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canPrev}
                      onClick={() => canPrev && setPlayer({ ...player, index: player.index - 1 })}
                      aria-label="Video anterior"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-white transition hover:bg-white/15 disabled:opacity-30"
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
                      aria-label="Siguiente video"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-white transition hover:bg-white/15 disabled:opacity-30"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
