import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Film, Loader2, Plus, X } from 'lucide-react';
import { useData } from '../lib/DataContext';
import VerticalFeed from '../components/VerticalFeed';
import AttributeChip from '../components/AttributeChip';
import Avatar from '../components/Avatar';
import Logo from '../components/Logo';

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

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || next.get(key) === value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const items = useMemo(
    () =>
      statements.filter(
        (s) => (!pFilter || s.politicianId === pFilter) && (!aFilter || (s.attributeIds ?? []).includes(aFilter)),
      ),
    [statements, pFilter, aFilter],
  );

  // Atributos disponibles según el filtro de figura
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

  return (
    <div className="relative h-full w-full bg-black">
      {/* Cabecera + filtros rápidos */}
      <header className="absolute inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center justify-between px-4 pt-3">
          <Logo />
          <Link
            to="/estudio?tab=clips"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/15 active:scale-95"
          >
            <Plus size={14} /> Cargar
          </Link>
        </div>

        {activePoliticians.length > 0 && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                !hasFilters ? 'bg-white text-ink-950' : 'bg-black/40 text-white backdrop-blur-md'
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
                  pFilter === p.id ? 'bg-white text-ink-950' : 'bg-black/40 text-white backdrop-blur-md'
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

      {loading ? (
        <div className="grid h-full place-items-center">
          <Loader2 className="animate-spin text-white/50" size={32} />
        </div>
      ) : statements.length === 0 ? (
        <div className="grid h-full place-items-center px-6 pb-16 text-center">
          <div className="animate-fade-up card max-w-xs space-y-4 p-6">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-400/15 text-brand-300">
              <Film size={24} />
            </div>
            <div>
              <p className="text-lg font-extrabold text-white">Feed vacío</p>
              <p className="mt-1 text-xs leading-relaxed text-white/55">
                Todavía no hay declaraciones en video cargadas. Importá un análisis desde NotebookLM o cargá tu primer clip.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link to="/estudio?tab=notebooklm" className="btn-primary w-full">
                <BookOpen size={16} /> Importar desde NotebookLM
              </Link>
              <Link to="/estudio?tab=clips" className="btn-ghost w-full">
                <Plus size={16} /> Cargar primer clip
              </Link>
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="grid h-full place-items-center px-8 text-center">
          <div className="animate-fade-up">
            <p className="text-lg font-bold text-white">Sin declaraciones para este filtro</p>
            <p className="mt-1 text-sm text-white/55">Probá con otra figura o atributo, o cargá un nuevo clip.</p>
            <div className="mt-5 flex justify-center gap-2">
              <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-ghost">
                <X size={16} /> Limpiar filtros
              </button>
              <Link to={`/estudio?tab=clips${pFilter ? `&p=${pFilter}` : ''}`} className="btn-primary">
                <Plus size={16} /> Cargar clip
              </Link>
            </div>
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
  );
}
