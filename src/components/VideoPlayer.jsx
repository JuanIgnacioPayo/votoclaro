import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { detectVideo, isSafeHttpUrl, youTubeEmbedUrl, youTubeThumb } from '../lib/video';

const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

function ytCommand(iframe, func, args = []) {
  try {
    iframe?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YOUTUBE_EMBED_ORIGIN);
  } catch {
    /* webviews restrictivos: ignorar */
  }
}

/**
 * Reproductor 9:16 para YouTube (embed) o MP4.
 * - `active`: es el ítem visible → reproduce.
 * - `near`: está cerca del visible → precarga (MP4) / muestra miniatura (YouTube).
 */
export default function VideoPlayer({ statement, active, near = true, muted }) {
  const detected = detectVideo(statement?.videoUrl);
  const type = statement?.videoType ?? detected.type;
  const youtubeId = statement?.youtubeId ?? detected.youtubeId;

  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const initialMuted = useRef(muted);
  const [paused, setPaused] = useState(false);
  const [mp4Error, setMp4Error] = useState(false);

  // MP4: play/pause según visibilidad
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) {
      setPaused(false);
      const p = v.play?.();
      p?.catch?.(() => {
        // Autoplay bloqueado: reintentar silenciado
        v.muted = true;
        v.play?.().catch?.(() => setPaused(true));
      });
    } else {
      v.pause?.();
      try {
        v.currentTime = 0;
      } catch {
        /* noop */
      }
    }
  }, [active]);

  // Sincroniza mute
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
    if (iframeRef.current) ytCommand(iframeRef.current, muted ? 'mute' : 'unMute');
  }, [muted]);

  useEffect(() => {
    if (!active) setPaused(false);
  }, [active]);

  const togglePlay = () => {
    if (type === 'mp4') {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) {
        v.play?.().catch?.(() => {});
        setPaused(false);
      } else {
        v.pause();
        setPaused(true);
      }
    } else if (type === 'youtube' && iframeRef.current) {
      ytCommand(iframeRef.current, paused ? 'playVideo' : 'pauseVideo');
      setPaused((p) => !p);
    }
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      {type === 'youtube' && youtubeId && (
        <>
          <img
            src={youTubeThumb(youtubeId)}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-sm"
          />
          {active && (
            <iframe
              ref={iframeRef}
              key={youtubeId}
              title={statement?.quote?.slice(0, 60) ?? 'Video'}
              src={youTubeEmbedUrl(youtubeId, { muted: initialMuted.current })}
              onLoad={() => {
                ytCommand(iframeRef.current, 'addEventListener', ['onReady']);
                ytCommand(iframeRef.current, muted ? 'mute' : 'unMute');
              }}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="pointer-events-none absolute left-1/2 top-1/2 h-full w-[316%] -translate-x-1/2 -translate-y-1/2 border-0"
            />
          )}
        </>
      )}

      {type === 'mp4' && near && !mp4Error && (
        <video
          ref={videoRef}
          src={statement?.videoUrl}
          className="absolute inset-0 h-full w-full object-cover"
          muted={muted}
          loop
          playsInline
          preload={active ? 'auto' : 'metadata'}
          onError={() => setMp4Error(true)}
        />
      )}

      {(mp4Error || !type) && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center text-sm text-white/60">
          No se pudo cargar el video.
          <br />
          {isSafeHttpUrl(statement?.videoUrl) && (
            <a href={statement.videoUrl} target="_blank" rel="noreferrer noopener" className="mt-2 underline">
              Abrir fuente original
            </a>
          )}
        </div>
      )}

      {/* Capa táctil para play/pausa (no cubre el overlay inferior) */}
      <button
        type="button"
        aria-label={paused ? 'Reproducir' : 'Pausar'}
        onClick={togglePlay}
        className="absolute inset-x-0 top-36 bottom-56 z-10 cursor-pointer"
      />

      {paused && active && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <div className="animate-pop grid h-20 w-20 place-items-center rounded-full bg-black/45 backdrop-blur">
            <Play size={36} className="ml-1 fill-white" />
          </div>
        </div>
      )}
    </div>
  );
}
