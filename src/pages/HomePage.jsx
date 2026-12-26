import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Play } from 'lucide-react';
import { useData } from '../lib/DataContext';
import VerticalFeed from '../components/VerticalFeed';
import { detectVideo, youTubeThumb } from '../lib/video';

const DEFAULT_ORDER = {
  'javier-milei': 1,
  'axel-kicillof': 2,
  'cristina-fernandez-de-kirchner': 3,
  'mauricio-macri': 4,
  'victoria-villarruel': 5,
  'patricia-bullrich': 6,
  'guillermo-moreno': 7,
  'juan-grabois': 8,
  'myriam-bregman': 9,
};

function getOrder(pol) {
  const explicit = Number(pol?.displayOrder);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  return DEFAULT_ORDER[pol?.id] ?? 99;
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

/** Home ultra minimalista: grilla 3×3 de dirigentes + fila de los últimos 3 videos publicados. */
export default function HomePage() {
  const { politicians, politiciansById, statements, loading } = useData();
  const [player, setPlayer] = useState(null);

  const ordered = useMemo(() => {
    return [...(politicians ?? [])]
      .sort((a, b) => {
        const diff = getOrder(a) - getOrder(b);
        if (diff !== 0) return diff;
        return String(a?.name ?? '').localeCompare(String(b?.name ?? ''), 'es');
      })
      .slice(0, 9);
  }, [politicians]);

  const latestVideos = useMemo(() => {
    return [...(statements ?? [])]
      .filter((s) => Boolean(s?.videoUrl))
      .sort((a, b) => {
        const diff = toTimestampMs(b?.createdAt || b?.date) - toTimestampMs(a?.createdAt || a?.date);
        if (diff !== 0) return diff;
        return String(a?.id ?? '').localeCompare(String(b?.id ?? ''));
      })
      .slice(0, 3);
  }, [statements]);

  return (
    <div className="mx-auto w-full max-w-4xl px-3 pb-16 pt-6 sm:px-6 sm:pt-10">
      {/* 1. Grilla 3×3 de dirigentes */}
      <div className="mb-5 text-center sm:mb-7">
        <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-2xl">
          Dirigentes
        </h1>
        <p className="mt-1 text-xs text-white/45 sm:text-sm">
          Tocá un perfil para ver posturas, audios y videos verificables.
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
      ) : ordered.length === 0 ? (
        <div className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center">
          <p className="text-sm font-bold text-white/80">Todavía no hay perfiles publicados</p>
          <p className="mt-1 text-xs text-white/45">
            Tocá el logo de VotoClaro arriba para cargar la grilla inicial desde el panel.
          </p>
        </div>
      ) : (
        <section aria-label="Grilla de dirigentes" className="grid grid-cols-3 gap-2.5 sm:gap-5">
          {ordered.map((pol) => {
            const hasAnalysis = Boolean(
              (pol?.analysis?.axes ?? []).some((a) => a.clarity && a.clarity !== 'Sin datos'),
            );
            const imgSrc = `/avatars/${pol.id}.jpg`;

            return (
              <Link
                key={pol.id}
                to={`/perfiles/${pol.id}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              >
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
                  className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 -z-10 grid place-items-center bg-gradient-to-br from-ink-800 to-ink-950 text-xl font-black text-white/30 sm:text-3xl">
                  {getInitials(pol.name)}
                </div>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

                {hasAnalysis && (
                  <span
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                    title="Análisis verificado disponible"
                  />
                )}

                <div className="absolute inset-x-2 bottom-2 sm:inset-x-3.5 sm:bottom-3.5">
                  <p className="line-clamp-2 text-[11px] font-extrabold leading-tight text-white drop-shadow sm:text-sm">
                    {pol.name}
                  </p>
                  {pol.role && (
                    <p className="mt-0.5 hidden truncate text-[11px] font-medium text-white/65 sm:block">
                      {pol.role}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* 2. Fila de últimos 3 videos publicados (3 columnas) */}
      {latestVideos.length > 0 && (
        <section aria-label="Últimos videos publicados" className="mt-10 sm:mt-12">
          <div className="mb-4 text-center sm:mb-5">
            <h2 className="text-sm font-extrabold tracking-tight text-white/90 sm:text-base">
              Últimos videos
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
            {latestVideos.map((st, idx) => {
              const yt = st?.youtubeId ?? detectVideo(st?.videoUrl).youtubeId;
              const pol = politiciansById?.[st.politicianId];

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setPlayer({ items: latestVideos, index: idx })}
                  className="group relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900 text-left transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                >
                  {yt ? (
                    <img
                      src={youTubeThumb(yt)}
                      alt={st.angle || st.quote || 'Video verificable'}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-ink-900 text-white/30">
                      <Film size={24} />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                  <div className="pointer-events-none absolute inset-0 grid place-items-center">
                    <div className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white shadow-lg backdrop-blur-md transition duration-200 group-hover:scale-110 group-hover:bg-brand-400 group-hover:text-ink-950 sm:h-11 sm:w-11">
                      <Play size={16} className="ml-0.5 fill-current sm:h-[18px] sm:w-[18px]" />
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
