import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Film, MapPin, Play, ShieldCheck, X } from 'lucide-react';
import { useData, getProfileAttributes } from '../lib/DataContext';
import Avatar from '../components/Avatar';
import AttributeChip from '../components/AttributeChip';
import VerticalFeed from '../components/VerticalFeed';
import { formatDateEs } from '../../shared/publishMeta';
import { isSafeHttpUrl, youTubeThumb, detectVideo } from '../lib/video';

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

export default function ProfileDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { politiciansById, statements, attributesById, loading, isDemo } = useData();
  const politician = politiciansById[id];
  const [selected, setSelected] = useState('');
  const [player, setPlayer] = useState(null); // { index }

  const own = useMemo(() => statements.filter((s) => s.politicianId === id), [statements, id]);
  const attrs = useMemo(() => getProfileAttributes(politician, statements, attributesById), [politician, statements, attributesById]);
  const evidence = useMemo(
    () => (selected ? own.filter((s) => (s.attributeIds ?? []).includes(selected)) : own),
    [own, selected],
  );
  const selectedAttr = selected ? attributesById[selected] : null;
  const supported = attrs.filter((a) => a.count > 0).length;

  if (loading) return <div className="grid h-full place-items-center text-white/50">Cargando…</div>;
  if (!politician) {
    return (
      <div className="grid h-full place-items-center px-8 text-center">
        <div>
          <p className="text-lg font-bold">Perfil no encontrado</p>
          <Link to="/perfiles" className="btn-ghost mt-4">
            Volver al directorio
          </Link>
        </div>
      </div>
    );
  }

  const onAttributeTap = (attrId, count) => {
    setSelected(attrId);
    if (count > 0) setPlayer({ index: 0, attrId });
  };

  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-24">
      {/* Cabecera */}
      <div className="relative overflow-hidden px-4 pb-6 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[140%] -translate-x-1/2 rounded-full bg-gradient-to-br from-brand-500/30 via-violet-500/20 to-transparent blur-3xl" />
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/perfiles'))}
          className="relative grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur transition active:scale-90"
          aria-label="Volver"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="relative mt-4 flex flex-col items-center text-center">
          <Avatar name={politician.name} src={politician.photoUrl} size={96} ring />
          <h1 className="mt-4 text-2xl font-extrabold text-white">{politician.name}</h1>
          <p className="text-sm text-white/60">{[politician.role, politician.party].filter(Boolean).join(' · ')}</p>
          {politician.district && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-white/45">
              <MapPin size={12} /> {politician.district}
            </p>
          )}
          {politician.bio && <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">{politician.bio}</p>}
          {isDemo && <p className="mt-2 text-[11px] font-semibold text-amber-300/80">Perfil ficticio de demostración</p>}
        </div>

        <div className="relative mt-5 grid grid-cols-3 gap-2">
          {[
            { k: own.length, l: 'Declaraciones' },
            { k: attrs.length, l: 'Atributos' },
            { k: `${supported}/${attrs.length}`, l: 'Respaldados' },
          ].map((s) => (
            <div key={s.l} className="card px-2 py-3 text-center">
              <p className="text-lg font-extrabold text-white">{s.k}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/45">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Atributos */}
      <section className="px-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-brand-400" />
          <h2 className="font-bold text-white">Atributos verificables</h2>
        </div>
        <p className="mt-1 text-xs text-white/50">Tocá un atributo para reproducir las declaraciones que lo respaldan.</p>
        <div className="mt-3 flex flex-wrap gap-2">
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
          {attrs.length === 0 && <p className="text-sm text-white/45">Todavía no tiene atributos asignados.</p>}
        </div>
      </section>

      {/* Evidencia */}
      <section className="mt-6 px-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-white">
            {selectedAttr ? (
              <>
                Respaldo: <span style={{ color: selectedAttr.color }}>{selectedAttr.label}</span>
              </>
            ) : (
              'Todas las declaraciones'
            )}
          </h2>
          {selected && (
            <button type="button" onClick={() => setSelected('')} className="inline-flex items-center gap-1 text-xs text-white/55">
              <X size={14} /> Quitar filtro
            </button>
          )}
        </div>

        {selected && evidence.length === 0 && (
          <p className="card mt-3 p-4 text-sm text-white/55">
            Este atributo aún no tiene declaraciones en video que lo respalden.
          </p>
        )}

        <ul className="mt-3 space-y-2.5">
          {evidence.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setPlayer({ index: i, attrId: selected })}
                className="card flex w-full gap-3 p-2.5 text-left transition hover:bg-white/[0.06] active:scale-[0.99]"
              >
                <Thumb statement={s} />
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="line-clamp-3 text-sm font-medium text-white">“{s.quote}”</p>
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-white/50">
                    <CalendarDays size={11} /> {formatDateEs(s.date) || 'Sin fecha'}
                  </p>
                  {s.sourceName && (
                    <p className="truncate text-[11px] text-white/45">
                      Fuente:{' '}
                      {isSafeHttpUrl(s.sourceUrl) ? (
                        <a
                          href={s.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          onClick={(e) => e.stopPropagation()}
                          className="underline"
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

        {own.length > 0 && (
          <Link
            to={`/?p=${politician.id}${selected ? `&a=${selected}` : ''}`}
            className="btn-ghost mt-4 w-full"
          >
            <Film size={16} /> Ver en el feed vertical
          </Link>
        )}
      </section>

      {/* Reproductor a pantalla completa (dentro del marco 9:16) */}
      {player && (
        <div className="animate-pop absolute inset-0 z-50 bg-black">
          <div className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{politician.name}</p>
              {selectedAttr && (
                <p className="truncate text-xs font-semibold" style={{ color: selectedAttr.color }}>
                  {selectedAttr.label} · {evidence.length} {evidence.length === 1 ? 'declaración' : 'declaraciones'}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPlayer(null)}
              aria-label="Cerrar reproductor"
              className="grid h-10 w-10 place-items-center rounded-full bg-black/50 backdrop-blur"
            >
              <X size={20} />
            </button>
          </div>
          <VerticalFeed
            items={evidence}
            politiciansById={politiciansById}
            attributesById={attributesById}
            activeAttributeId={selected}
            onAttributeClick={(attrId) => {
              setSelected(attrId);
              setPlayer({ index: 0, attrId });
            }}
            bottomOffset={8}
            initialIndex={Math.min(player.index, Math.max(0, evidence.length - 1))}
            resetKey={`${player.attrId}|${player.index}`}
          />
        </div>
      )}
    </div>
  );
}
