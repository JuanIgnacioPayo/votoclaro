/** Utilidades de video: detección de YouTube vs MP4. */

const YT_PATTERNS = [
  /youtube\.com\/shorts\/([\w-]{11})/i,
  /youtube\.com\/watch\?(?:.*&)?v=([\w-]{11})/i,
  /youtube\.com\/embed\/([\w-]{11})/i,
  /youtube\.com\/live\/([\w-]{11})/i,
  /youtube-nocookie\.com\/embed\/([\w-]{11})/i,
  /youtu\.be\/([\w-]{11})/i,
];

export function getYouTubeId(url = '') {
  const value = String(url ?? '').trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  for (const re of YT_PATTERNS) {
    const m = value.match(re);
    if (m) return m[1];
  }
  return null;
}

export function detectVideo(url = '') {
  const youtubeId = getYouTubeId(url);
  if (youtubeId) return { type: 'youtube', youtubeId };
  if (/^https?:\/\/.+/i.test(String(url ?? '').trim())) return { type: 'mp4', youtubeId: null };
  return { type: null, youtubeId: null };
}

export function youTubeThumb(id) {
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
}

export function youTubeEmbedUrl(id, { autoplay = true, muted = true } = {}) {
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    mute: muted ? '1' : '0',
    playsinline: '1',
    loop: '1',
    playlist: id,
    controls: '0',
    rel: '0',
    modestbranding: '1',
    enablejsapi: '1',
    iv_load_policy: '3',
  });
  if (typeof window !== 'undefined' && window.location?.origin) {
    params.set('origin', window.location.origin);
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function isSafeHttpUrl(url = '') {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
