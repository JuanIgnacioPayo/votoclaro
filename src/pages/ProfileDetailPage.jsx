import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarDays, Film, MapPin, Pencil, Play, Plus, ShieldCheck, X } from 'lucide-react';
import { useData, getProfileAttributes } from '../lib/DataContext';
import Avatar from '../components/Avatar';
import AttributeChip from '../components/AttributeChip';
import VerticalFeed from '../components/VerticalFeed';
import { ArchivePromisesPanel, AxesPanel, DiscoursePanel, NotebookBadge } from '../components/ProfileAnalysis';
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

const PROFILE_TABS = [
  { id: 'clips', label: 'Clips' },
  { id: 'posturas', label: 'Posturas' },
  { id: 'archivo', label: 'Archivo' },
  { id: 'discurso', label: 'Discurso' },
];

export default function ProfileDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { politiciansById, statements, attributesById, loading } = useData();
  const politician = politiciansById[id];
  const [section, setSection] = useState('clips');
  const [selected, setSelected] = useState('');
  const [player, setPlayer] = useState(null);

  const own = useMemo(() => statements.filter((s) => s.politicianId === id), [statements, id]);
  const ownById = useMemo(() => Object.fromEntries(own.map((s) => [s.id, s])), [own]);
  const attrs = useMemo(() => getProfileAttributes(politician, statements, attributesById), [politician, statements, attributesById]);
  const evidence = useMemo(
    () => (selected ? own.filter((s) => (s.attributeIds ?? []).includes(selected)) : own),
    [own, selected],
  );
  const selectedAttr = selected ? attributesById[selected] : null;

  const analysis = politician?.analysis ?? null;
  const definedAxes = useMemo(
    () => (analysis?.axes ?? []).filter((a) => a.clarity !== 'Sin datos' && (a.summary || a.quote)).length,
    [analysis],
  );
  const totalAxes = analysis?.axes?.length ?? 6;
  const findingsCount = (analysis?.promises?.length ?? 0) + (analysis?.archiveComparisons?.length ?? 0);

  if (loading) return <div className="grid h-full place-items-center text-white/50">Cargando…</div>;
  if (!politician) {
    return (
      <div className="grid h-full place-items-center px-8 text-center">
        <div>
          <p className="text-lg font-bold">Perfil no encontrado</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link to="/perfiles" className="btn-ghost">
              Volver al directorio
            </Link>
            <Link to="/estudio?tab=perfiles" className="btn-primary">
              <Plus size={16} /> Crear perfil
            </Link>
          </div>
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
    <div className="no-scrollbar h-full overflow-y-auto pb-24">
      {/* Cabecera */}
      <div className="relative overflow-hidden px-4 pb-5 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[140%] -translate-x-1/2 rounded-full bg-gradient-to-br from-brand-500/30 via-violet-500/20 to-transparent blur-3xl" />
        <div className="relative flex items-center justify-between">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/perfiles'))}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur transition active:scale-90"
            aria-label="Volver"
          >
            <ArrowLeft size={20} />
          </button>
          <Link
            to={`/estudio?tab=perfiles&p=${politician.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/15"
          >
            <Pencil size={12} /> Editar
          </Link>
        </div>

        <div className="relative mt-4 flex flex-col items-center text-center">
          <Avatar name={politician.name} src={politician.photoUrl} size={92} ring />
          <h1 className="mt-3.5 text-2xl font-extrabold text-white">{politician.name}</h1>
          {(politician.role || politician.party) && (
            <p className="text-sm text-white/60">{[politician.role, politician.party].filter(Boolean).join(' · ')}</p>
          )}
          {politician.district && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-white/45">
              <MapPin size={12} /> {politician.district}
            </p>
          )}
          {politician.bio && <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-white/70">{politician.bio}</p>}
        </div>

        <NotebookBadge notebook={analysis?.notebook} politicianId={politician.id} />

        <div className="relative mt-4 grid grid-cols-3 gap-2">
          {[
            { k: own.length, l: 'Clips' },
            { k: `${definedAxes}/${totalAxes}`, l: 'Ejes' },
            { k: findingsCount, l: 'Hallazgos' },
          ].map((s) => (
            <div key={s.l} className="card px-2 py-2.5 text-center">
              <p className="text-lg font-extrabold text-white">{s.k}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/45">{s.l}</p>
            </div>
          ))}
        </div>

        {/* Pestañas siempre visibles para mostrar estructura completa (vacío lo que falte + botón rápido) */}
        <div className="no-scrollbar relative mt-4 flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
          {PROFILE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                section === t.id ? 'bg-white text-ink-950 shadow' : 'text-white/60 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pestaña 1: Resumen, Atributos y Clips */}
      {section === 'clips' && (
        <div className="animate-fade-up">
          <section className="mb-5 px-4">
            {analysis?.executiveSummary ? (
              <div className="card p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-300">Resumen del análisis</p>
                <p className="mt-1.5 text-xs leading-relaxed text-white/80">{analysis.executiveSummary}</p>
              </div>
            ) : (
              <div className="card flex items-center justify-between gap-3 border-dashed p-3.5">
                <p className="text-xs text-white/45">Resumen editorial vacío.</p>
                <Link to={`/estudio?tab=notebooklm&p=${politician.id}`} className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
                  <BookOpen size={13} /> Completar
                </Link>
              </div>
            )}
          </section>

          {/* Atributos */}
          <section className="px-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-brand-400" />
                <h2 className="font-bold text-white">Atributos verificables</h2>
              </div>
              <Link
                to={`/estudio?tab=perfiles&p=${politician.id}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-300 hover:underline"
              >
                <Plus size={12} /> Asignar
              </Link>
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
              {attrs.length === 0 && (
                <p className="text-xs text-white/45">Todavía no tiene atributos asignados.</p>
              )}
            </div>
          </section>

          {/* Evidencia */}
          <section className="mt-6 px-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-white">
                {selectedAttr ? (
                  <>
                    Respaldo: <span style={{ color: selectedAttr.color }}>{selectedAttr.label}</span>
                  </>
                ) : (
                  'Declaraciones en video'
                )}
              </h2>
              {selected ? (
                <button type="button" onClick={() => setSelected('')} className="inline-flex items-center gap-1 text-xs text-white/55">
                  <X size={14} /> Quitar filtro
                </button>
              ) : (
                <Link
                  to={`/estudio?tab=clips&p=${politician.id}`}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-300 hover:underline"
                >
                  <Plus size={12} /> Cargar clip
                </Link>
              )}
            </div>

            {evidence.length === 0 && (
              <div className="card mt-3 flex items-center justify-between gap-3 border-dashed p-4">
                <p className="text-xs text-white/50">
                  {selected
                    ? 'Este atributo aún no tiene clips que lo respalden.'
                    : 'Todavía no hay clips cargados para este perfil.'}
                </p>
                <Link to={`/estudio?tab=clips&p=${politician.id}`} className="btn-primary shrink-0 px-3 py-1.5 text-xs">
                  <Plus size={13} /> Cargar clip
                </Link>
              </div>
            )}

            <ul className="mt-3 space-y-2.5">
              {evidence.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setPlayer({ items: evidence, index: i, attrId: selected })}
                    className="card flex w-full gap-3 p-2.5 text-left transition hover:bg-white/[0.06] active:scale-[0.99]"
                  >
                    <Thumb statement={s} />
                    <div className="min-w-0 flex-1 py-0.5">
                      {s.angle && (
                        <span className="mb-1 inline-block rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/75">
                          {s.angle}
                        </span>
                      )}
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
        </div>
      )}

      {/* Pestaña 2: Mapa de Posturas (6 ejes) */}
      {section === 'posturas' && (
        <AxesPanel
          axes={analysis?.axes ?? []}
          statementsById={ownById}
          onPlayStatement={openStatementById}
          politicianId={politician.id}
        />
      )}

      {/* Pestaña 3: Archivo vs Presente + Verificómetro de Promesas */}
      {section === 'archivo' && (
        <ArchivePromisesPanel
          archiveComparisons={analysis?.archiveComparisons ?? []}
          promises={analysis?.promises ?? []}
          statementsById={ownById}
          onPlayStatement={openStatementById}
          politicianId={politician.id}
        />
      )}

      {/* Pestaña 4: Perfil Discursivo + Trayectoria + Clips Sugeridos */}
      {section === 'discurso' && (
        <DiscoursePanel
          discourseProfile={analysis?.discourseProfile}
          trajectory={analysis?.trajectory ?? []}
          suggestedClips={analysis?.suggestedClips ?? []}
          politicianId={politician.id}
        />
      )}

      {/* Reproductor a pantalla completa (dentro del marco 9:16) */}
      {player && (
        <div className="animate-pop absolute inset-0 z-50 bg-black">
          <div className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{politician.name}</p>
              {player.attrId && attributesById[player.attrId] && (
                <p className="truncate text-xs font-semibold" style={{ color: attributesById[player.attrId].color }}>
                  {attributesById[player.attrId].label} · {player.items.length}{' '}
                  {player.items.length === 1 ? 'declaración' : 'declaraciones'}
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
      )}
    </div>
  );
}
