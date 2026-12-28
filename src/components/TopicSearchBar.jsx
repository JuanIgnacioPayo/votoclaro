import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { GESTIONES } from '../data/gestiones';

const SUGGESTIONS = ['jubilaciones', 'dólar', 'universidad', 'PyMEs', 'seguridad', 'superávit', 'reforma laboral'];

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Buscador instantáneo por tema (estilo Particle) sobre los 18 dirigentes y las 4 gestiones.
 * Mantiene el Home minimalista: solo despliega resultados cuando el usuario escribe o toca un tema.
 */
export default function TopicSearchBar({ politicians = [] }) {
  const [query, setQuery] = useState('');
  const q = norm(query).trim();

  const results = useMemo(() => {
    if (q.length < 2) return [];
    const hits = [];

    // 1. Buscar en Gestiones
    for (const g of GESTIONES) {
      for (const a of g.analyses || []) {
        const hay = norm(`${a.title} ${a.claim} ${a.shortDebunk} ${a.category}`);
        if (hay.includes(q)) {
          hits.push({
            key: `g-${g.id}-${a.id}`,
            to: `/gestion/${g.id}`,
            badge: g.period,
            title: a.title,
            snippet: a.shortDebunk || a.claim,
            avatar: null,
          });
        }
      }
    }

    // 2. Buscar en los 18 dirigentes (ejes + medidas + falacias)
    for (const pol of politicians) {
      if (!pol?.id || pol._placeholder) continue;
      const an = pol.analysis || {};
      let matchedText = '';
      let matchedAxis = '';

      for (const ax of an.axes || []) {
        const txt = `${ax.summary || ax.stance || ''} ${(ax.keyMeasures || []).map((m) => m.text).join(' ')}`;
        if (norm(txt).includes(q)) {
          matchedAxis = ax.label || ax.id;
          matchedText = ax.summary || ax.stance || (ax.keyMeasures?.[0]?.text ?? '');
          break;
        }
      }

      if (!matchedText) {
        for (const f of an.fallacies || []) {
          const txt = `${f.title || ''} ${f.claim || ''} ${f.shortDebunk || f.debunk || ''}`;
          if (norm(txt).includes(q)) {
            matchedAxis = 'Chequeo';
            matchedText = `${f.title || f.claim}: ${f.shortDebunk || f.debunk || ''}`;
            break;
          }
        }
      }

      if (matchedText) {
        hits.push({
          key: `p-${pol.id}`,
          to: `/perfiles/${pol.id}`,
          badge: matchedAxis,
          title: pol.name,
          snippet: matchedText,
          avatar: `/avatars/${pol.id}.jpg?v=2`,
        });
      }
    }

    return hits.slice(0, 10);
  }, [q, politicians]);

  return (
    <div className="mb-6">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscá un tema en los 18 expedientes (ej. jubilaciones, dólar, universidad, PyMEs…)"
          className="input w-full py-2.5 pl-10 pr-9 text-xs sm:text-sm"
          aria-label="Buscar por tema en A Quién Voto"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-white/45 hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Chips sugeridos compactos cuando no hay texto */}
      {!query && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQuery(s)}
              className="rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-0.5 text-[10px] font-semibold text-white/50 transition hover:border-brand-400/40 hover:text-brand-200"
            >
              #{s}
            </button>
          ))}
        </div>
      )}

      {/* Resultados instantáneos */}
      {q.length >= 2 && (
        <div className="card mt-2.5 space-y-2 border-brand-400/25 p-3.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-white/55">
            <span>
              Resultados para «<strong className="text-brand-200">{query.trim()}</strong>» ({results.length})
            </span>
            <button type="button" onClick={() => setQuery('')} className="text-white/50 hover:text-white">
              Cerrar
            </button>
          </div>

          {results.length === 0 ? (
            <p className="py-2 text-xs text-white/50">
              No encontramos menciones directas para «{query.trim()}». Probá con jubilaciones, dólar, inflación, universidad o seguridad.
            </p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {results.map((r) => (
                <li key={r.key} className="py-2 first:pt-0 last:pb-0">
                  <Link
                    to={r.to}
                    className="flex items-start gap-2.5 rounded-lg p-1.5 transition hover:bg-white/[0.04]"
                  >
                    {r.avatar && (
                      <img
                        src={r.avatar}
                        alt=""
                        className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover object-top"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-extrabold text-white">{r.title}</p>
                        <span className="rounded-full border border-brand-400/30 bg-brand-400/10 px-1.5 py-0.5 text-[9px] font-bold text-brand-200">
                          {r.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/65">
                        {r.snippet}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
