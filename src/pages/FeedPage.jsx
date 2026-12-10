import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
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
  const { loading, isDemo, statements, politicians, attributes, politiciansById, attributesById } = useData();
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

  return (
    <div className="relative h-full w-full bg-black">
      {/* Cabecera + filtros rápidos */}
      <header className="absolute inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center justify-between px-4 pt-3">
          <Logo />
          {isDemo && (
            <span className="rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              Demo · ficticio
            </span>
          )}
        </div>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
          <button
            type="button"
            onClick={() => setParams({}, { replace: true })}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              !pFilter && !aFilter ? 'bg-white text-ink-950' : 'bg-black/40 text-white backdrop-blur-md'
            }`}
          >
            Para vos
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
      ) : items.length === 0 ? (
        <div className="grid h-full place-items-center px-8 text-center">
          <div className="animate-fade-up">
            <p className="text-lg font-bold text-white">Sin declaraciones para este filtro</p>
            <p className="mt-1 text-sm text-white/55">Probá con otra figura o atributo.</p>
            <div className="mt-5 flex justify-center gap-2">
              <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-ghost">
                <X size={16} /> Limpiar filtros
              </button>
              <Link to="/estudio" className="btn-primary">
                Cargar clip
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
