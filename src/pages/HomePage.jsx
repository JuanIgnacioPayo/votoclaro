import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  ChevronRight,
  ExternalLink,
  Film,
  Flame,
  LayoutGrid,
  Play,
  Quote,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useData, getProfileAttributes } from '../lib/DataContext';
import Avatar from '../components/Avatar';
import Logo from '../components/Logo';
import VerticalFeed from '../components/VerticalFeed';
import { formatDateEs, stripAccents } from '../../shared/publishMeta';
import { detectVideo, isSafeHttpUrl, youTubeThumb } from '../lib/video';

const norm = (t) => stripAccents(String(t ?? '')).toLowerCase().trim();

const SORT_OPTIONS = [
  { id: 'recientes', label: 'Más recientes' },
  { id: 'relevantes', label: 'Más completos' },
  { id: 'candidato', label: 'Por candidato (A–Z)' },
  { id: 'temas', label: 'Agrupar por tema' },
];

const VIEW_TABS = [
  { id: 'todo', label: 'Todo', icon: LayoutGrid },
  { id: 'videos', label: 'Videos', icon: Film },
  { id: 'candidatos', label: 'Candidatos', icon: Users },
  { id: 'posturas', label: 'Posturas', icon: Quote },
];

const CLARITY_STYLE = {
  Clara: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  'En debate': 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  Ambigua: 'border-orange-400/30 bg-orange-400/10 text-orange-300',
  Contradictoria: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
};

function shortName(name = '') {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? '—';
  return `${parts[0]} ${parts[1][0]}.`;
}

function VideoCard({ statement, politician, attributesById, onPlay }) {
  const yt = statement?.youtubeId ?? detectVideo(statement?.videoUrl).youtubeId;
  const firstAttrId = (statement?.attributeIds ?? [])[0];
  const firstAttr = firstAttrId ? attributesById?.[firstAttrId] : null;

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={onPlay}
        className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-900 text-left shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        {yt ? (
          <img
            src={youTubeThumb(yt)}
            alt={statement?.quote?.slice(0, 80) || 'Video verificable'}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink-800 to-ink-950 text-white/30">
            <Film size={32} />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/30" />

        {/* Etiqueta superior */}
        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
          {firstAttr ? (
            <span className="truncate rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-[10px] font-bold text-white/90 backdrop-blur-md">
              {firstAttr.label}
            </span>
          ) : (
            <span className="rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-bold text-brand-300 backdrop-blur-md">
              Short
            </span>
          )}
          {statement?.date && (
            <span className="shrink-0 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white/75 backdrop-blur-md">
              {formatDateEs(statement.date)}
            </span>
          )}
        </div>

        {/* Botón Play central */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-black/55 text-white shadow-lg backdrop-blur-md transition duration-200 group-hover:scale-110 group-hover:bg-brand-400 group-hover:text-ink-950">
            <Play size={20} className="ml-0.5 fill-current" />
          </div>
        </div>

        {/* Cita sobre el video */}
        <div className="absolute inset-x-3 bottom-3 space-y-1.5">
          <p className="line-clamp-3 text-xs font-bold leading-snug text-white drop-shadow">
            “{statement?.quote || 'Declaración verificable'}”
          </p>
          {statement?.sourceName && (
            <p className="truncate text-[10px] font-medium text-white/65">{statement.sourceName}</p>
          )}
        </div>
      </button>

      {/* Pie estilo canal de YouTube */}
      <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
        <Link
          to={politician?.id ? `/perfiles/${politician.id}` : '/perfiles'}
          className="flex min-w-0 items-center gap-2 transition hover:opacity-90"
        >
          <Avatar name={politician?.name ?? '—'} src={politician?.photoUrl} size={28} />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white group-hover:text-brand-300 transition">
              {politician?.name ?? 'Candidato'}
            </p>
            <p className="truncate text-[11px] text-white/45">
              {politician?.party || politician?.role || 'Ver perfil'}
            </p>
          </div>
        </Link>
        {isSafeHttpUrl(statement?.sourceUrl) && (
          <a
            href={statement.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            title="Abrir fuente original"
            className="shrink-0 rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink size={13} />
          </a>
        )}
      </div>
    </article>
  );
}

function CandidateCard({ politician }) {
  const pct = politician.totalAxes > 0 ? Math.round((politician.definedAxes / politician.totalAxes) * 100) : 0;

  return (
    <Link
      to={`/perfiles/${politician.id}`}
      className="card group flex h-full flex-col justify-between gap-4 p-4 transition hover:border-brand-400/40 hover:bg-white/[0.06]"
    >
      <div className="flex items-start gap-3.5">
        <Avatar name={politician.name} src={politician.photoUrl} size={54} ring />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-base font-bold text-white transition group-hover:text-brand-300">
              {politician.name}
            </p>
            <ChevronRight
              size={16}
              className="mt-0.5 shrink-0 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-white/75"
            />
          </div>
          <p className="mt-0.5 truncate text-xs text-white/55">
            {[politician.role, politician.party].filter(Boolean).join(' · ') || 'Argentina'}
          </p>
          {politician.bio && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/60">{politician.bio}</p>
          )}
        </div>
      </div>

      {/* Progreso de análisis y métricas */}
      <div className="space-y-2.5 border-t border-white/[0.06] pt-3">
        <div className="flex items-center justify-between text-[11px] font-medium text-white/55">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-brand-400" />
            {politician.definedAxes}/{politician.totalAxes} ejes analizados
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Film size={13} className="text-white/45" />
            {politician.clipCount} {politician.clipCount === 1 ? 'video' : 'videos'}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-400 to-violet-400 transition-all"
            style={{ width: `${Math.max(8, pct)}%` }}
          />
        </div>
      </div>
    </Link>
  );
}

function AxisCard({ item, onPlayLinked }) {
  const clarityCls = CLARITY_STYLE[item.clarity] ?? 'border-white/15 bg-white/5 text-white/70';

  return (
    <article className="card flex h-full flex-col justify-between gap-3 p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 truncate text-xs font-extrabold uppercase tracking-wide text-brand-300">
            <Sparkles size={12} /> {item.topic}
          </span>
          {item.clarity && (
            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${clarityCls}`}>
              {item.clarity}
            </span>
          )}
        </div>

        {item.summary && <p className="line-clamp-3 text-sm leading-relaxed text-white/85">{item.summary}</p>}

        {item.quote && (
          <blockquote className="rounded-xl border border-white/[0.07] bg-black/30 px-3 py-2 text-xs italic leading-relaxed text-white/70">
            “{item.quote}”
          </blockquote>
        )}

        {item.context && (
          <p className="rounded-xl border border-brand-400/20 bg-brand-400/[0.06] px-3 py-1.5 text-[11px] leading-snug text-brand-100/85">
            <span className="font-bold text-brand-300">Contexto: </span>
            {item.context}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
        <Link
          to={`/perfiles/${item.politicianId}`}
          className="flex min-w-0 items-center gap-2 transition hover:opacity-90"
        >
          <Avatar name={item.politicianName} src={item.politicianPhoto} size={24} />
          <span className="truncate text-xs font-semibold text-white/80 hover:text-white">
            {item.politicianName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          {item.linkedStatement && (
            <button
              type="button"
              onClick={() => onPlayLinked(item.linkedStatement)}
              className="inline-flex items-center gap-1 rounded-lg border border-brand-400/35 bg-brand-400/15 px-2.5 py-1 text-[11px] font-bold text-brand-200 transition hover:bg-brand-400/25"
            >
              <Play size={11} className="fill-current" /> Ver video
            </button>
          )}
          <Link
            to={`/perfiles/${item.politicianId}`}
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            Perfil
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const { loading, politicians, statements, attributes, politiciansById, attributesById } = useData();
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const pFilter = params.get('p') ?? '';
  const aFilter = params.get('a') ?? '';
  const viewTab = params.get('ver') ?? 'todo';
  const sortBy = params.get('orden') ?? 'recientes';

  const [player, setPlayer] = useState(null);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || (key === 'ver' && value === 'todo') || (key === 'orden' && value === 'recientes')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const toggleParam = (key, value) => {
    setParam(key, params.get(key) === value ? '' : value);
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (sortBy !== 'recientes') next.set('orden', sortBy);
    setParams(next, { replace: true });
  };

  // Cerrar reproductor modal con Escape
  useEffect(() => {
    if (!player) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setPlayer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player]);

  // Candidatos enriquecidos con métricas
  const enrichedPoliticians = useMemo(
    () =>
      politicians.map((p) => {
        const axes = p?.analysis?.axes ?? [];
        const definedAxes = axes.filter((a) => a?.clarity && a.clarity !== 'Sin datos' && (a.summary || a.quote)).length;
        const ownClips = statements.filter((s) => s.politicianId === p.id);
        const latestDate = ownClips[0]?.date ?? p?.analysis?.notebook?.analyzedAt ?? '';
        return {
          ...p,
          attrs: getProfileAttributes(p, statements, attributesById),
          clipCount: ownClips.length,
          definedAxes,
          totalAxes: axes.length || 6,
          promisesCount: (p?.analysis?.promises ?? []).length,
          latestDate: String(latestDate ?? ''),
        };
      }),
    [politicians, statements, attributesById],
  );

  // Posturas verificables extraídas de todos los candidatos
  const allAxes = useMemo(() => {
    const stmtById = Object.fromEntries(statements.map((s) => [s.id, s]));
    const stmtByPolAxis = {};
    for (const s of statements) {
      if (s?.politicianId && s?.axisId) {
        stmtByPolAxis[`${s.politicianId}__${s.axisId}`] = s;
      }
    }
    const list = [];
    for (const p of politicians) {
      const axes = p?.analysis?.axes ?? [];
      axes.forEach((ax, idx) => {
        if (!ax || ax.clarity === 'Sin datos' || (!ax.summary && !ax.quote)) return;
        const axisKey = ax.axisId || ax.id || `axis-${idx}`;
        const topic = ax.label || ax.title || ax.axis || axisKey;
        const linked =
          (ax.statementId ? stmtById[ax.statementId] : null) ??
          stmtByPolAxis[`${p.id}__${axisKey}`] ??
          null;
        list.push({
          key: `${p.id}__${axisKey}`,
          axisId: axisKey,
          topic,
          topicNorm: norm(topic),
          clarity: ax.clarity ?? '',
          summary: ax.summary ?? '',
          quote: ax.quote ?? '',
          context: ax.context ?? '',
          date: ax.date ?? p?.analysis?.notebook?.analyzedAt ?? '',
          politicianId: p.id,
          politicianName: p.name ?? 'Candidato',
          politicianParty: p.party ?? '',
          politicianPhoto: p.photoUrl ?? '',
          attributeIds: p.attributeIds ?? [],
          linkedStatement: linked,
        });
      });
    }
    return list;
  }, [politicians, statements]);

  // Temas / chips disponibles (combina attributes + nombres de ejes si hay pocos attributes)
  const topicChips = useMemo(() => {
    const seen = new Set();
    const chips = [];
    for (const a of attributes) {
      if (!a?.id || seen.has(a.id)) continue;
      seen.add(a.id);
      chips.push({ id: a.id, label: a.label || a.id, kind: 'attr' });
    }
    return chips;
  }, [attributes]);

  const nq = norm(q);
  const selectedAttrLabel = aFilter ? norm(attributesById[aFilter]?.label ?? aFilter) : '';

  // Filtrado y ordenamiento de Videos
  const filteredVideos = useMemo(() => {
    const list = statements.filter((s) => {
      if (pFilter && s.politicianId !== pFilter) return false;
      if (aFilter) {
        const ids = s.attributeIds ?? [];
        const matchAttr = ids.includes(aFilter) || norm(s.quote).includes(selectedAttrLabel);
        if (!matchAttr) return false;
      }
      if (nq) {
        const pol = politiciansById[s.politicianId];
        const hay = [s.quote, s.hook, s.sourceName, pol?.name, pol?.party].some((f) => norm(f).includes(nq));
        if (!hay) return false;
      }
      return true;
    });

    const copy = list.slice();
    if (sortBy === 'candidato') {
      copy.sort((a, b) =>
        (politiciansById[a.politicianId]?.name ?? '').localeCompare(
          politiciansById[b.politicianId]?.name ?? '',
          'es',
        ),
      );
    } else if (sortBy === 'relevantes') {
      copy.sort((a, b) => {
        const scoreA = (a.sourceUrl ? 2 : 0) + (a.attributeIds?.length ?? 0);
        const scoreB = (b.sourceUrl ? 2 : 0) + (b.attributeIds?.length ?? 0);
        return scoreB - scoreA || String(b.date ?? '').localeCompare(String(a.date ?? ''));
      });
    } else if (sortBy === 'temas') {
      copy.sort((a, b) => {
        const ta = attributesById[(a.attributeIds ?? [])[0]]?.label ?? 'zzz';
        const tb = attributesById[(b.attributeIds ?? [])[0]]?.label ?? 'zzz';
        return ta.localeCompare(tb, 'es');
      });
    } else {
      copy.sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));
    }
    return copy;
  }, [statements, pFilter, aFilter, selectedAttrLabel, nq, sortBy, politiciansById, attributesById]);

  // Filtrado y ordenamiento de Candidatos
  const filteredPoliticians = useMemo(() => {
    const list = enrichedPoliticians.filter((p) => {
      if (pFilter && p.id !== pFilter) return false;
      if (aFilter && !p.attrs.some((a) => a.id === aFilter)) return false;
      if (nq) {
        const hay = [p.name, p.party, p.role, p.district, p.bio].some((f) => norm(f).includes(nq));
        if (!hay) return false;
      }
      return true;
    });

    const copy = list.slice();
    if (sortBy === 'relevantes') {
      copy.sort((a, b) => b.clipCount * 3 + b.definedAxes - (a.clipCount * 3 + a.definedAxes));
    } else if (sortBy === 'recientes') {
      copy.sort(
        (a, b) =>
          b.latestDate.localeCompare(a.latestDate) ||
          b.clipCount - a.clipCount ||
          a.name.localeCompare(b.name, 'es'),
      );
    } else {
      copy.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'es'));
    }
    return copy;
  }, [enrichedPoliticians, pFilter, aFilter, nq, sortBy]);

  // Filtrado y ordenamiento de Posturas verificables
  const filteredAxes = useMemo(() => {
    const list = allAxes.filter((ax) => {
      if (pFilter && ax.politicianId !== pFilter) return false;
      if (aFilter) {
        const match =
          ax.topicNorm.includes(selectedAttrLabel) ||
          norm(ax.summary).includes(selectedAttrLabel) ||
          norm(ax.quote).includes(selectedAttrLabel) ||
          ax.attributeIds.includes(aFilter);
        if (!match) return false;
      }
      if (nq) {
        const hay = [ax.topic, ax.summary, ax.quote, ax.politicianName, ax.politicianParty].some((f) =>
          norm(f).includes(nq),
        );
        if (!hay) return false;
      }
      return true;
    });

    const copy = list.slice();
    if (sortBy === 'candidato') {
      copy.sort((a, b) => a.politicianName.localeCompare(b.politicianName, 'es') || a.topic.localeCompare(b.topic, 'es'));
    } else if (sortBy === 'temas') {
      copy.sort((a, b) => a.topic.localeCompare(b.topic, 'es'));
    } else if (sortBy === 'relevantes') {
      copy.sort((a, b) => (b.linkedStatement ? 1 : 0) - (a.linkedStatement ? 1 : 0) || (b.quote ? 1 : 0) - (a.quote ? 1 : 0));
    } else {
      copy.sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));
    }
    return copy;
  }, [allAxes, pFilter, aFilter, selectedAttrLabel, nq, sortBy]);

  // Agrupación por tema cuando el usuario elige "Agrupar por tema"
  const groupedAxesByTopic = useMemo(() => {
    if (sortBy !== 'temas') return null;
    const map = new Map();
    for (const ax of filteredAxes) {
      if (!map.has(ax.topic)) map.set(ax.topic, []);
      map.get(ax.topic).push(ax);
    }
    return Array.from(map.entries());
  }, [filteredAxes, sortBy]);

  const hasFilters = Boolean(q || pFilter || aFilter || viewTab !== 'todo');
  const showVideos = viewTab === 'todo' || viewTab === 'videos';
  const showCandidates = viewTab === 'todo' || viewTab === 'candidatos';
  const showAxes = viewTab === 'todo' || viewTab === 'posturas';
  const hasAnyContent = statements.length > 0 || politicians.length > 0;
  const noResults =
    hasAnyContent &&
    (!showVideos || filteredVideos.length === 0) &&
    (!showCandidates || filteredPoliticians.length === 0) &&
    (!showAxes || filteredAxes.length === 0);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-24 pt-[calc(env(safe-area-inset-top)+14px)] sm:px-6 md:pb-16 md:pt-7 lg:px-8">
      {/* Logo móvil */}
      <div className="mb-4 flex items-center justify-between md:hidden">
        <Link to="/estudio" aria-label="Ir al panel de estudio" title="Panel de estudio">
          <Logo />
        </Link>
        <Link to="/videos" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80">
          <Flame size={13} className="text-brand-400" /> Feed 9:16
        </Link>
      </div>

      {/* ───────── Barra superior estilo YouTube: Buscador + Orden + Vistas ───────── */}
      <section className="space-y-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
              Explorá VotoClaro
            </h1>
            <p className="mt-0.5 text-xs text-white/55 sm:text-sm">
              Shorts verificables, posturas por eje y perfiles con fuentes públicas.
            </p>
          </div>

          {/* Buscador + Selector de orden */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block w-full sm:w-72 lg:w-80">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setParam('q', e.target.value)}
                placeholder="Buscar videos, citas o candidatos…"
                className="input py-2 pl-10 text-sm"
                aria-label="Buscar en VotoClaro"
              />
            </label>

            <label className="relative flex shrink-0 items-center">
              <ArrowUpDown
                size={14}
                className="pointer-events-none absolute left-3 text-brand-300"
              />
              <select
                value={sortBy}
                onChange={(e) => setParam('orden', e.target.value)}
                aria-label="Ordenar contenido"
                className="input cursor-pointer appearance-none py-2 pl-8 pr-8 text-xs font-semibold text-white/90"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-ink-900 text-white">
                    Ordenar: {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Barra horizontal de chips estilo YouTube (Tipo de vista + Candidatos + Temas) */}
        {hasAnyContent && (
          <div className="space-y-2">
            {/* Fila 1: Tabs de formato + Candidatos */}
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {VIEW_TABS.map(({ id, label, icon: Icon }) => {
                const active = viewTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setParam('ver', id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-white text-ink-950 shadow-sm'
                        : 'border border-white/10 bg-white/[0.05] text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon size={13} />
                    {label}
                  </button>
                );
              })}

              {politicians.length > 0 && <span className="mx-1 h-5 w-px shrink-0 bg-white/10" />}

              {politicians.map((p) => {
                const active = pFilter === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleParam('p', p.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-xs font-semibold transition ${
                      active
                        ? 'bg-brand-400 text-ink-950'
                        : 'border border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <Avatar name={p.name} src={p.photoUrl} size={20} />
                    {shortName(p.name)}
                  </button>
                );
              })}
            </div>

            {/* Fila 2: Chips de temas / atributos + Limpiar filtros */}
            {(topicChips.length > 0 || hasFilters) && (
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                {topicChips.map((chip) => {
                  const active = aFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => toggleParam('a', chip.id)}
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-brand-400/20 text-brand-200 ring-1 ring-brand-400/60'
                          : 'border border-white/[0.08] bg-white/[0.03] text-white/60 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      #{chip.label}
                    </button>
                  );
                })}

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <X size={12} /> Limpiar
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ───────── Estado cargando ───────── */}
      {loading && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-[9/16] animate-pulse rounded-2xl bg-white/[0.05]" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-36 animate-pulse" />
            ))}
          </div>
        </div>
      )}

      {/* ───────── Sin contenido todavía ───────── */}
      {!loading && !hasAnyContent && (
        <div className="card mx-auto mt-12 max-w-md p-8 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.05] text-white/45">
            <Film size={24} />
          </div>
          <p className="mt-4 text-base font-bold text-white">Próximamente</p>
          <p className="mt-1 text-sm text-white/50">
            Todavía no hay videos ni candidatos publicados.
          </p>
        </div>
      )}

      {/* ───────── Sin resultados para el filtro actual ───────── */}
      {!loading && noResults && (
        <div className="card mx-auto mt-10 max-w-md p-8 text-center">
          <SearchX className="mx-auto mb-3 text-white/40" size={32} />
          <p className="text-base font-bold text-white">No encontramos resultados</p>
          <p className="mt-1 text-xs text-white/50">Probá con otra búsqueda o quitá los filtros activos.</p>
          <button type="button" onClick={clearFilters} className="btn-ghost mt-4 text-xs">
            <X size={14} /> Ver todo el contenido
          </button>
        </div>
      )}

      {/* ───────── Contenido expuesto estilo vidriera YouTube ───────── */}
      {!loading && hasAnyContent && !noResults && (
        <div className="mt-7 space-y-10">
          {/* 1. SHORTS / VIDEOS VERIFICABLES */}
          {showVideos && filteredVideos.length > 0 && (
            <section aria-labelledby="home-videos-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
                    <Film size={16} />
                  </div>
                  <div>
                    <h2 id="home-videos-heading" className="text-lg font-extrabold text-white">
                      Shorts verificables
                    </h2>
                    <p className="text-xs text-white/45">
                      {filteredVideos.length} {filteredVideos.length === 1 ? 'video disponible' : 'videos disponibles'} · Tocá para reproducir
                    </p>
                  </div>
                </div>
                <Link
                  to={pFilter ? `/videos?p=${pFilter}` : '/videos'}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  Abrir feed <ChevronRight size={14} />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {filteredVideos.map((stmt, idx) => (
                  <VideoCard
                    key={stmt.id}
                    statement={stmt}
                    politician={politiciansById[stmt.politicianId]}
                    attributesById={attributesById}
                    onPlay={() => setPlayer({ items: filteredVideos, index: idx })}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 2. CANDIDATOS ANALIZADOS */}
          {showCandidates && filteredPoliticians.length > 0 && (
            <section aria-labelledby="home-candidates-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-xl bg-violet-400/15 text-violet-300">
                    <Users size={16} />
                  </div>
                  <div>
                    <h2 id="home-candidates-heading" className="text-lg font-extrabold text-white">
                      Candidatos analizados
                    </h2>
                    <p className="text-xs text-white/45">
                      {filteredPoliticians.length}{' '}
                      {filteredPoliticians.length === 1 ? 'perfil con análisis verificable' : 'perfiles con análisis verificable'}
                    </p>
                  </div>
                </div>
                <Link
                  to="/perfiles"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  Ver todos <ChevronRight size={14} />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPoliticians.map((pol) => (
                  <CandidateCard key={pol.id} politician={pol} />
                ))}
              </div>
            </section>
          )}

          {/* 3. POSTURAS Y CITAS VERIFICABLES POR EJE */}
          {showAxes && filteredAxes.length > 0 && (
            <section aria-labelledby="home-axes-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
                    <Quote size={16} />
                  </div>
                  <div>
                    <h2 id="home-axes-heading" className="text-lg font-extrabold text-white">
                      Posturas verificables por eje
                    </h2>
                    <p className="text-xs text-white/45">
                      {filteredAxes.length}{' '}
                      {filteredAxes.length === 1 ? 'postura documentada' : 'posturas documentadas'}
                    </p>
                  </div>
                </div>
              </div>

              {groupedAxesByTopic ? (
                <div className="space-y-6">
                  {groupedAxesByTopic.map(([topic, items]) => (
                    <div key={topic} className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-white/75">
                        <span className="h-2 w-2 rounded-full bg-brand-400" />
                        {topic}
                        <span className="text-xs font-medium text-white/40">({items.length})</span>
                      </h3>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => (
                          <AxisCard
                            key={item.key}
                            item={item}
                            onPlayLinked={(stmt) => setPlayer({ items: [stmt], index: 0 })}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredAxes.map((item) => (
                    <AxisCard
                      key={item.key}
                      item={item}
                      onPlayLinked={(stmt) => setPlayer({ items: [stmt], index: 0 })}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* ───────── Modal reproductor 9:16 instantáneo sobre el Home ───────── */}
      {player && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-0 backdrop-blur-md md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Reproductor de video"
          onClick={() => setPlayer(null)}
        >
          <div
            className="relative h-[100dvh] w-full overflow-hidden bg-black md:h-[min(86dvh,760px)] md:w-auto md:aspect-[9/16] md:rounded-3xl md:border md:border-white/15 md:shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPlayer(null)}
              aria-label="Cerrar reproductor"
              className="absolute right-3 top-[calc(env(safe-area-inset-top)+12px)] z-40 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
            >
              <X size={18} />
            </button>
            <VerticalFeed
              items={player.items}
              politiciansById={politiciansById}
              attributesById={attributesById}
              initialIndex={player.index}
              bottomOffset={12}
              resetKey={`home-modal-${player.index}-${player.items.length}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
