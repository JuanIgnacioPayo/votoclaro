import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, Plus, Search, SearchX, UserPlus } from 'lucide-react';
import { useData, getProfileAttributes } from '../lib/DataContext';
import Avatar from '../components/Avatar';
import AttributeChip from '../components/AttributeChip';
import Logo from '../components/Logo';
import { stripAccents } from '../../shared/publishMeta';

const norm = (t) => stripAccents(String(t ?? '')).toLowerCase();

export default function ProfilesPage() {
  const { politicians, statements, attributes, attributesById, loading } = useData();
  const [q, setQ] = useState('');
  const [attr, setAttr] = useState('');

  const enriched = useMemo(
    () =>
      politicians.map((p) => ({
        ...p,
        attrs: getProfileAttributes(p, statements, attributesById),
        clipCount: statements.filter((s) => s.politicianId === p.id).length,
      })),
    [politicians, statements, attributesById],
  );

  const results = useMemo(() => {
    const nq = norm(q);
    return enriched.filter((p) => {
      const matchQ = !nq || [p.name, p.party, p.role, p.district].some((f) => norm(f).includes(nq));
      const matchA = !attr || p.attrs.some((a) => a.id === attr);
      return matchQ && matchA;
    });
  }, [enriched, q, attr]);

  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-24">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/85 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            to="/estudio?tab=perfiles"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 active:scale-95"
          >
            <Plus size={14} /> Nuevo perfil
          </Link>
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-white">Perfiles verificables</h1>
        <p className="text-sm text-white/50">Cada perfil y atributo se construye a partir de fuentes verificables.</p>

        {politicians.length > 0 && (
          <>
            <label className="relative mt-4 block">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre, partido, cargo…"
                className="input pl-10"
                aria-label="Buscar perfiles"
              />
            </label>

            {attributes.length > 0 && (
              <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
                {attributes.map((a) => (
                  <AttributeChip
                    key={a.id}
                    attribute={a}
                    size="sm"
                    active={attr === a.id}
                    onClick={() => setAttr(attr === a.id ? '' : a.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </header>

      <ul className="space-y-3 px-4 pt-4">
        {loading &&
          Array.from({ length: 3 }).map((_, i) => <li key={i} className="card h-28 animate-pulse" />)}

        {!loading && politicians.length === 0 && (
          <li className="animate-fade-up card mt-6 space-y-4 p-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-400/15 text-brand-300">
              <UserPlus size={22} />
            </div>
            <div>
              <p className="text-base font-extrabold text-white">Todavía no hay perfiles</p>
              <p className="mt-1 text-xs leading-relaxed text-white/55">
                Creá el primer perfil manualmente o importá un análisis completo desde NotebookLM.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link to="/estudio?tab=notebooklm" className="btn-primary w-full">
                <BookOpen size={16} /> Importar desde NotebookLM
              </Link>
              <Link to="/estudio?tab=perfiles" className="btn-ghost w-full">
                <Plus size={16} /> Crear perfil manualmente
              </Link>
            </div>
          </li>
        )}

        {!loading &&
          politicians.length > 0 &&
          results.map((p, i) => (
            <li key={p.id} className="animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
              <Link to={`/perfiles/${p.id}`} className="card flex gap-3 p-3.5 transition hover:bg-white/[0.06] active:scale-[0.99]">
                <Avatar name={p.name} src={p.photoUrl} size={56} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-white">{p.name}</p>
                      <p className="truncate text-xs text-white/55">
                        {[p.role, p.party, p.district].filter(Boolean).join(' · ') || 'Sin datos de cargo/partido'}
                      </p>
                    </div>
                    <ChevronRight size={18} className="mt-1 shrink-0 text-white/30" />
                  </div>
                  {p.attrs.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.attrs.slice(0, 3).map((a) => (
                        <AttributeChip key={a.id} attribute={a} size="sm" count={a.count} />
                      ))}
                      {p.attrs.length > 3 && <span className="self-center text-[11px] text-white/45">+{p.attrs.length - 3}</span>}
                    </div>
                  )}
                  <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-white/40">
                    <span>
                      {p.clipCount} {p.clipCount === 1 ? 'declaración' : 'declaraciones'} en video
                    </span>
                    {p.analysis?.notebook && (
                      <span className="inline-flex items-center gap-1 text-brand-300/85">
                        <BookOpen size={11} />
                        NotebookLM{p.analysis.notebook.sourcesCount ? ` · ${p.analysis.notebook.sourcesCount} fuentes` : ''}
                      </span>
                    )}
                  </p>
                </div>
              </Link>
            </li>
          ))}

        {!loading && politicians.length > 0 && results.length === 0 && (
          <li className="py-16 text-center text-white/50">
            <SearchX className="mx-auto mb-3" size={32} />
            No encontramos perfiles con esos criterios.
          </li>
        )}
      </ul>
    </div>
  );
}
