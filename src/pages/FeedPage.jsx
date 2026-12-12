import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, ExternalLink, Film, Loader2, Play, X } from 'lucide-react';
import { useData } from '../lib/DataContext';
import VerticalFeed from '../components/VerticalFeed';
import AttributeChip from '../components/AttributeChip';
import Avatar from '../components/Avatar';
import Logo from '../components/Logo';
import { formatDateEs } from '../../shared/publishMeta';
import { detectVideo, isSafeHttpUrl, youTubeThumb } from '../lib/video';

function shortName(name = '') {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? '—';
  return `${parts[0]} ${parts[1][0]}.`;
}

export default function FeedPage() {
  const { loading, statements, politicians, attributes, politiciansById, attributesById } = useData();
  const [params, setParams] = useSearchParams();
  const pFilter = params.get('p') ?? '';
  const aFilter = params.get('a') ?? '';
  const [desktopIndex, setDesktopIndex] = useState(0);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || next.get(key) === value) next.delete(key);
    else next.set(key, value);
    setDesktopIndex(0);
    setParams(next, { replace: true });
  };

  const items = useMemo(
    () =>
      statements.filter(
        (s) => (!pFilter || s.politicianId === pFilter) && (!aFilter || (s.attributeIds ?? []).includes(aFilter)),
      ),
    [statements, pFilter, aFilter],
  );

  const availableAttributes = useMemo(() => {
    const used = new Set(
      statements.filter((s) => !pFilter || s.politicianId === pFilter).flatMap((s) => s.attributeIds ?? []),
    );
    return attributes.filter((a) => used.has(a.id));
  }, [statements, attributes, pFilter]);

  const activePoliticians = useMemo(() => {
    const used = new Set(statements.map((s) => s.politicianId));
    return politicians.filter((p) => used.has(p.id));
  }, [statements, politicians]);

  const hasFilters = Boolean(pFilter || aFilter);
  const safeIndex = Math.min(desktopIndex, Math.max(0, items.length - 1));

  if (loading) {
    return (
      <div className="grid min-h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-white/50" size={32} />
      </div>
    );
  }

  if (statements.length === 0) {
    return (
      <div className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-6 text-center">
        <div className="card w-full space-y-3 p-8">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.05] text-white/45">
            <Film size={24} />
          </div>
          <p className="text-lg font-extrabold text-white">Sin videos publicados</p>
          <p className="text-sm text-white/50">
            Mientras tanto, podés explorar los análisis verificables por candidato.
          </p>
          <Link to="/" className="btn-ghost mt-2 w-full">
            Ver candidatos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ───────── Vista Móvil (< md): Feed vertical 9:16 pantalla completa ───────── */}
      <div className="relative h-[100dvh] w-full bg-black md:hidden">
        <header className="absolute inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center justify-between px-4 pt-3">
            <Link to="/estudio" aria-label="Ir al panel de estudio" title="Panel de estudio">
              <Logo />
            </Link>
          </div>
          {activePoliticians.length > 0 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
              <button
                type="button"
                onClick={() => setParams({}, { replace: true })}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  !hasFilters ? 'bg-white text-ink-950' : 'bg-black/45 text-white backdrop-blur-md'
                }`}
              >
                Todos
              </button>
              {activePoliticians.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFilter('p', p.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-xs font-semibold transition ${
                    pFilter === p.id ? 'bg-white text-ink-950' : 'bg-black/45 text-white backdrop-blur-md'
                  }`}
                >
                  <Avatar name={p.name} src={p.photoUrl} size={22} />
                  {shortName(p.name)}
                </button>
              ))}
            </div>
          )}
          {availableAttributes.length > 0 && (
            <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto px-4">
              {availableAttributes.map((a) => (
                <AttributeChip key={a.id} attribute={a} size="sm" active={aFilter === a.id} onClick={() => setFilter('a', a.id)} />
              ))}
            </div>
          )}
        </header>

        {items.length === 0 ? (
          <div className="grid h-full place-items-center px-8 text-center">
            <div>
              <p className="text-lg font-bold text-white">Sin videos para este filtro</p>
              <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-ghost mt-4">
                <X size={16} /> Limpiar filtros
              </button>
            </div>
          </div>
        ) : (
          <VerticalFeed
            items={items}
            politiciansById={politiciansById}
            attributesById={attributesById}
            activeAttributeId={aFilter}
            onAttributeClick={(id) => setFilter('a', id)}
            resetKey={`${pFilter}|${aFilter}`}
          />
        )}
      </div>

      {/* ───────── Vista PC (md+): Reproductor 9:16 + Filtros y lista lateral ───────── */}
      <div className="mx-auto hidden w-full max-w-6xl px-6 py-8 md:block lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Videos verificables</h1>
            <p className="mt-0.5 text-sm text-white/50">Declaraciones y análisis en formato vertical.</p>
          </div>
          {hasFilters && (
            <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-ghost py-2 text-xs">
              <X size={14} /> Quitar filtros
            </button>
          )}
        </div>

        {activePoliticians.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                !hasFilters ? 'bg-white text-ink-950' : 'border border-white/10 bg-white/5 text-white/75 hover:bg-white/10'
              }`}
            >
              Todos
            </button>
            {activePoliticians.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setFilter('p', p.id)}
                className={`inline-flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5 text-xs font-semibold transition ${
                  pFilter === p.id
                    ? 'bg-white text-ink-950'
                    : 'border border-white/10 bg-white/5 text-white/80 hover:bg-white/10'
                }`}
              >
                <Avatar name={p.name} src={p.photoUrl} size={22} />
                {p.name}
              </button>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <div className="card py-16 text-center">
            <p className="text-base font-bold text-white">Sin videos para este filtro</p>
            <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-ghost mt-4">
              <X size={15} /> Ver todos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-12 items-start gap-8">
            {/* Reproductor vertical 9:16 */}
            <div className="col-span-5 flex justify-center">
              <div className="relative h-[min(76dvh,720px)] aspect-[9/16] overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
                <VerticalFeed
                  items={items}
                  politiciansById={politiciansById}
                  attributesById={attributesById}
                  activeAttributeId={aFilter}
                  onAttributeClick={(id) => setFilter('a', id)}
                  bottomOffset={12}
                  initialIndex={safeIndex}
                  resetKey={`${pFilter}|${aFilter}|${safeIndex}`}
                />
              </div>
            </div>

            {/* Lista de videos */}
            <div className="col-span-7 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white/40">
                {items.length} {items.length === 1 ? 'video' : 'videos'}
              </p>
              <ul className="max-h-[min(72dvh,680px)] space-y-2.5 overflow-y-auto pr-1">
                {items.map((s, idx) => {
                  const pol = politiciansById[s.politicianId];
                  const yt = s?.youtubeId ?? detectVideo(s?.videoUrl).youtubeId;
                  const active = idx === safeIndex;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setDesktopIndex(idx)}
                        className={`card flex w-full gap-3.5 p-3 text-left transition ${
                          active
                            ? 'border-brand-400/50 bg-brand-400/10'
                            : 'hover:border-white/15 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-lg bg-white/5">
                          {yt ? (
                            <img src={youTubeThumb(yt)} alt="" loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <div className="grid h-full w-full place-items-center text-white/40">
                              <Film size={18} />
                            </div>
                          )}
                          <div className="absolute inset-0 grid place-items-center bg-black/30">
                            <Play size={14} className="fill-white text-white" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold text-brand-300">{pol?.name ?? '—'}</span>
                            {s.date && (
                              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-white/45">
                                <CalendarDays size={11} /> {formatDateEs(s.date)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm font-medium text-white">“{s.quote}”</p>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-white/45">
                            <span className="truncate">{s.sourceName || 'Fuente verificable'}</span>
                            {isSafeHttpUrl(s.sourceUrl) && (
                              <a
                                href={s.sourceUrl}
                                target="_blank"
                                rel="noreferrer noopener"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex shrink-0 items-center gap-1 text-white/60 hover:text-white underline"
                              >
                                Fuente <ExternalLink size={10} />
                              </a>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
