import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, Film, Search, SearchX, ShieldCheck, Users } from 'lucide-react';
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
      politicians.map((p) => {
        const axes = p?.analysis?.axes ?? [];
        const definedAxes = axes.filter(
          (a) => a?.clarity && a.clarity !== 'Sin datos' && (a.summary || a.stance || a.quote),
        ).length;
        return {
          ...p,
          attrs: getProfileAttributes(p, statements, attributesById),
          clipCount: statements.filter((s) => s.politicianId === p.id && Boolean(s?.videoUrl)).length,
          definedAxes,
          totalAxes: axes.length || 6,
          sourcesCount: Number(p?.analysis?.notebook?.sourcesCount ?? p?.analysis?.notebook?.sourceCount ?? 0),
        };
      }),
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
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-[calc(env(safe-area-inset-top)+16px)] sm:px-6 md:pb-16 md:pt-10 lg:px-8">
      {/* Logo visible solo en móvil (en PC ya está en TopNav) */}
      <div className="mb-5 md:hidden">
        <Link to="/estudio" aria-label="Ir al panel de estudio" title="Panel de estudio" className="inline-block">
          <Logo />
        </Link>
      </div>

      {/* Cabecera minimalista */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">Candidatos</h1>
          <p className="mt-1.5 text-sm text-white/55 md:text-base">
            Análisis y declaraciones verificables en video.
          </p>
        </div>

        {politicians.length > 0 && (
          <label className="relative block w-full md:w-80">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar candidato o partido…"
              className="input pl-10"
              aria-label="Buscar candidatos"
            />
          </label>
        )}
      </div>

      {politicians.length > 0 && attributes.length > 0 && (
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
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

      {/* Grilla responsive PC-first */}
      <div className="mt-7">
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card h-40 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && politicians.length === 0 && (
          <div className="card mx-auto mt-10 max-w-md p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.05] text-white/45">
              <Users size={22} />
            </div>
            <p className="mt-4 text-base font-bold text-white">Próximamente</p>
            <p className="mt-1 text-sm text-white/50">
              Todavía no hay candidatos publicados.
            </p>
          </div>
        )}

        {!loading && politicians.length > 0 && results.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p, i) => (
              <li key={p.id} className="animate-fade-up" style={{ animationDelay: `${i * 35}ms` }}>
                <Link
                  to={`/perfiles/${p.id}`}
                  className="card group flex h-full flex-col justify-between gap-4 p-5 transition hover:border-white/20 hover:bg-white/[0.06]"
                >
                  <div className="flex items-start gap-3.5">
                    <Avatar name={p.name} src={p.photoUrl} size={58} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-base font-bold text-white group-hover:text-brand-300 transition">
                          {p.name}
                        </p>
                        <ChevronRight size={17} className="mt-0.5 shrink-0 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-white/70" />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-white/55">
                        {[p.role, p.party, p.district].filter(Boolean).join(' · ') || 'Argentina'}
                      </p>
                      {p.bio && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/60">
                          {p.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[11px] font-medium text-white/50">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-brand-400" />
                      {p.definedAxes}/{p.totalAxes} ejes
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen size={13} className="text-emerald-400" />
                      {p.sourcesCount} {p.sourcesCount === 1 ? 'fuente' : 'fuentes'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Film size={13} className="text-white/40" />
                      {p.clipCount} {p.clipCount === 1 ? 'video' : 'videos'}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!loading && politicians.length > 0 && results.length === 0 && (
          <div className="py-20 text-center text-white/50">
            <SearchX className="mx-auto mb-3" size={32} />
            <p className="text-sm">No encontramos candidatos con esos criterios.</p>
          </div>
        )}
      </div>
    </div>
  );
}
