import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ExternalLink, Share2, Volume2, VolumeX } from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import Avatar from './Avatar';
import AttributeChip from './AttributeChip';
import { formatDateEs } from '../../shared/publishMeta';
import { isSafeHttpUrl } from '../lib/video';
import { SITE_URL } from '../lib/firebase';

async function shareStatement(statement, politician) {
  const url = `${SITE_URL || window.location.origin}/perfiles/${politician?.id ?? ''}`;
  const text = `${politician?.name ?? ''}: "${statement?.quote ?? ''}" — vía A Quién Voto`;
  try {
    if (navigator?.share) {
      await navigator.share({ title: 'A Quién Voto', text, url });
      return 'shared';
    }
  } catch {
    /* cancelado o no soportado */
  }
  try {
    await navigator?.clipboard?.writeText(`${text}\n${url}`);
    return 'copied';
  } catch {
    return 'error';
  }
}

export default function FeedCard({
  statement,
  politician,
  attributesById,
  active,
  near,
  muted,
  onToggleMute,
  onAttributeClick,
  activeAttributeId,
  bottomOffset = 64,
}) {
  const [expanded, setExpanded] = useState(false);
  const [toast, setToast] = useState('');

  const handleShare = async () => {
    const r = await shareStatement(statement, politician);
    if (r === 'copied') {
      setToast('Enlace copiado');
      setTimeout(() => setToast(''), 1800);
    }
  };

  const attrs = (statement?.attributeIds ?? []).map((id) => attributesById?.[id]).filter(Boolean);

  return (
    <article className="relative h-full w-full overflow-hidden bg-black">
      <VideoPlayer statement={statement} active={active} near={near} muted={muted} />

      {/* Degradados de legibilidad */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[62%] bg-gradient-to-t from-black via-black/70 to-transparent" />

      {/* Riel de acciones */}
      <div className="absolute right-3 z-20 flex flex-col items-center gap-5" style={{ bottom: bottomOffset + 150 }}>
        <Link to={`/perfiles/${politician?.id}`} aria-label={`Ver perfil de ${politician?.name}`}>
          <Avatar name={politician?.name} src={politician?.photoUrl} size={46} ring />
        </Link>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          className="grid h-11 w-11 place-items-center rounded-full bg-black/40 backdrop-blur transition active:scale-90"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Compartir"
          className="grid h-11 w-11 place-items-center rounded-full bg-black/40 backdrop-blur transition active:scale-90"
        >
          <Share2 size={20} />
        </button>
        {isSafeHttpUrl(statement?.sourceUrl) && (
          <a
            href={statement.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Ver fuente"
            className="grid h-11 w-11 place-items-center rounded-full bg-black/40 backdrop-blur transition active:scale-90"
          >
            <ExternalLink size={19} />
          </a>
        )}
      </div>

      {/* Información */}
      <div className="absolute inset-x-0 z-20 px-4 pr-20" style={{ bottom: bottomOffset + 14 }}>
        <Link to={`/perfiles/${politician?.id}`} className="group inline-flex items-center gap-2">
          <span className="text-[15px] font-bold text-white group-hover:underline">{politician?.name ?? '—'}</span>
          {politician?.party && (
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/80">
              {politician.party}
            </span>
          )}
        </Link>
        {politician?.role && <p className="text-xs text-white/60">{politician.role}</p>}

        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-2 block text-left">
          <blockquote
            className={`text-[15px] font-medium leading-snug text-white [text-shadow:0_1px_8px_rgba(0,0,0,.6)] ${
              expanded ? '' : 'line-clamp-4'
            }`}
          >
            “{statement?.quote}”
          </blockquote>
        </button>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/65">
          {statement?.date && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={12} /> {formatDateEs(statement.date)}
            </span>
          )}
          {statement?.sourceName && (
            <span className="inline-flex items-center gap-1">
              Fuente:{' '}
              {isSafeHttpUrl(statement?.sourceUrl) ? (
                <a href={statement.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline">
                  {statement.sourceName}
                </a>
              ) : (
                statement.sourceName
              )}
            </span>
          )}
        </div>

        {attrs.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {attrs.map((a) => (
              <AttributeChip
                key={a.id}
                attribute={a}
                size="sm"
                active={activeAttributeId === a.id}
                onClick={onAttributeClick ? () => onAttributeClick(a.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="animate-pop absolute left-1/2 top-1/2 z-30 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-950">
          {toast}
        </div>
      )}
    </article>
  );
}
