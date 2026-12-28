import { useEffect, useId, useRef, useState } from 'react';
import { Headphones, Pause, Play, Volume2 } from 'lucide-react';

const SPEEDS = [1, 1.25, 1.5];

function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, '0');
  return `${m}:${rem}`;
}

/**
 * Reproductor editorial de resúmenes de audio con calidad broadcast (Gemini TTS + masterización radial).
 * Soporta exclusividad automática: al reproducir uno, pausa cualquier otro activo en la página.
 */
export default function AudioSummaryPlayer({
  src,
  title = 'Escuchar resumen',
  subtitle = 'Voz documental · A Quién Voto',
  durationHint = 0,
  variant = 'compact', // 'hero' | 'compact'
}) {
  const playerId = useId();
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(Number(durationHint) || 0);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(() => {
    const onOtherPlay = (ev) => {
      if (ev.detail?.id !== playerId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setPlaying(false);
      }
    };
    window.addEventListener('votoclaro-audio-play', onOtherPlay);
    return () => window.removeEventListener('votoclaro-audio-play', onOtherPlay);
  }, [playerId]);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(Number(durationHint) || 0);
  }, [src, durationHint]);

  if (!src) return null;

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      window.dispatchEvent(new CustomEvent('votoclaro-audio-play', { detail: { id: playerId } }));
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const cycleSpeed = () => {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[nextIdx];
    }
  };

  const handleSeek = (e) => {
    const el = audioRef.current;
    const total = duration || el?.duration || 0;
    if (!el || !total) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * total;
    setCurrentTime(el.currentTime);
  };

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (variant === 'hero') {
    return (
      <div className="mt-4 w-full min-w-0 rounded-2xl border border-brand-400/30 bg-gradient-to-r from-brand-400/[0.10] via-white/[0.04] to-transparent p-3 text-left sm:p-3.5">
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setCurrentTime(0);
          }}
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-400 text-ink-950 shadow-md transition hover:bg-brand-300 active:scale-95"
            aria-label={playing ? 'Pausar resumen de audio' : 'Reproducir resumen de audio'}
          >
            {playing ? <Pause size={18} className="fill-current" /> : <Play size={18} className="ml-0.5 fill-current" />}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-xs font-extrabold text-white">
                  <Headphones size={13} className="shrink-0 text-brand-300" />
                  {title}
                </p>
                <p className="truncate text-[11px] text-white/50">{subtitle}</p>
              </div>
              <button
                type="button"
                onClick={cycleSpeed}
                className="shrink-0 rounded-lg border border-white/15 bg-black/30 px-2 py-0.5 font-mono text-[10px] font-bold text-white/80 hover:bg-white/10"
                title="Cambiar velocidad de reproducción"
              >
                {SPEEDS[speedIdx]}×
              </button>
            </div>

            <div className="mt-2 flex items-center gap-2.5">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Progreso del audio"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onClick={handleSeek}
                className="group relative h-2 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/10"
              >
                <div
                  className="h-full rounded-full bg-brand-400 transition-[width] duration-150"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="shrink-0 font-mono text-[10px] text-white/55">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Variante compacta para cada tarjeta de eje
  return (
    <div className="mt-3 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
      />
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={togglePlay}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-400/20 text-brand-300 transition hover:bg-brand-400 hover:text-ink-950 active:scale-95"
          aria-label={playing ? 'Pausar eje' : 'Escuchar resumen del eje'}
        >
          {playing ? <Pause size={12} className="fill-current" /> : <Play size={12} className="ml-0.5 fill-current" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1 font-bold text-white/75">
              <Volume2 size={11} className="text-brand-300" /> {title}
            </span>
            <span className="font-mono text-white/45">
              {playing || currentTime > 0 ? `${formatTime(currentTime)} / ` : ''}
              {formatTime(duration)}
            </span>
          </div>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Progreso del audio del eje"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleSeek}
            className="mt-1.5 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="h-full rounded-full bg-brand-400 transition-[width] duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={cycleSpeed}
          className="shrink-0 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/65 hover:text-white"
        >
          {SPEEDS[speedIdx]}×
        </button>
      </div>
    </div>
  );
}
