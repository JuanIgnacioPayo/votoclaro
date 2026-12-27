import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Compass, Map as MapIcon, Scale, Sparkles } from 'lucide-react';
import { CANDIDATE_STANCES } from '../data/compassData';
import { IDEOLOGY_MODEL } from '../data/ideologyModel.generated';
import { CANDIDATE_VOTES, KEY_LAWS, VOTE_BADGE } from '../data/legislativeVotes';
import ClaimFeedbackBar from '../components/ClaimFeedbackBar';
import { useData } from '../lib/DataContext';
import { usePageMeta } from '../lib/usePageMeta';

const COMPASS_STORAGE_KEY = 'vc_compass_answers_v1';

const LENSES = [
  {
    id: 'general',
    label: 'Panorama general',
    xLeft: 'Estado fuerte y proteccionismo',
    xRight: 'Libre mercado y desregulación',
    yTop: 'Orden y mano dura',
    yBottom: 'Garantismo y control civil',
    qTL: 'Proteccionismo + Orden',
    qTR: 'Mercado + Orden',
    qBL: 'Estado activo + Derechos',
    qBR: 'Mercado + Institucionalismo',
    compute: (v) => ({
      x: (v.estado + v.industria + v.trabajo + v.tarifas + v.deuda) / 5,
      y: v.seguridad,
    }),
  },
  {
    id: 'industria',
    label: 'Estado vs. Industria',
    xLeft: 'Estado planificador',
    xRight: 'Estado mínimo',
    yTop: 'Protección industrial',
    yBottom: 'Apertura importadora',
    qTL: 'Desarrollismo / Industrialismo',
    qTR: 'Austero + Producción local',
    qBL: 'Estado + Apertura',
    qBR: 'Desregulación + Apertura',
    compute: (v) => ({
      x: (v.estado + v.tarifas) / 2,
      y: -v.industria,
    }),
  },
  {
    id: 'exterior',
    label: 'Bolsillo vs. Exterior',
    xLeft: 'Tarifas y servicios regulados',
    xRight: 'Precios de mercado',
    yTop: 'Alineamiento EE.UU. / Occidente',
    yBottom: 'Multilateralismo / Sur',
    qTL: 'Mercado interno + Occidente',
    qTR: 'Mercado + Occidente',
    qBL: 'Mercado interno + Sur / BRICS',
    qBR: 'Mercado + Multilateralismo',
    compute: (v) => ({
      x: (v.tarifas + v.educacion + v.trabajo) / 3,
      y: v.exterior,
    }),
  },
];

function readSavedCompass() {
  try {
    const raw = localStorage.getItem(COMPASS_STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || Object.keys(obj).length === 0) return null;
    return obj;
  } catch {
    return null;
  }
}

/** Convierte coordenadas (-2..+2) a píxeles dentro del SVG (600x460) con separación anti-solapamiento. */
function layoutNodes(items) {
  const W = 600;
  const H = 460;
  const PAD_X = 52;
  const PAD_Y = 48;
  const nodes = items.map((it) => ({
    ...it,
    px: PAD_X + ((Math.max(-2, Math.min(2, it.x)) + 2) / 4) * (W - PAD_X * 2),
    py: PAD_Y + ((2 - Math.max(-2, Math.min(2, it.y))) / 4) * (H - PAD_Y * 2),
  }));

  // Repulsión iterativa suave para que ninguna foto se pise
  const minDist = 38;
  for (let iter = 0; iter < 18; iter += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[j].px - nodes[i].px;
        const dy = nodes[j].py - nodes[i].py;
        const dist = Math.hypot(dx, dy) || 0.1;
        if (dist < minDist) {
          const push = (minDist - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          nodes[i].px = Math.max(PAD_X - 10, Math.min(W - PAD_X + 10, nodes[i].px - ux * push));
          nodes[i].py = Math.max(PAD_Y - 10, Math.min(H - PAD_Y + 10, nodes[i].py - uy * push));
          nodes[j].px = Math.max(PAD_X - 10, Math.min(W - PAD_X + 10, nodes[j].px + ux * push));
          nodes[j].py = Math.max(PAD_Y - 10, Math.min(H - PAD_Y + 10, nodes[j].py + uy * push));
        }
      }
    }
  }
  return nodes;
}

export default function IdeologyMapPage() {
  usePageMeta({
    title: 'Mapa ideológico 2D y votos en leyes clave de Argentina | VotoClaro',
    description:
      'Visualizá en un mapa de cuadrantes dónde se ubica cada uno de los 18 dirigentes argentinos según sus posturas verificadas y cómo votaron en las leyes clave del Congreso. Sin baits, sin fakes, sin mentiras ni manipulaciones.',
    path: '/mapa',
  });

  const navigate = useNavigate();
  const { politiciansById } = useData();
  const [lensId, setLensId] = useState('general');
  const [selectedId, setSelectedId] = useState('javier-milei');
  const [activeLawId, setActiveLawId] = useState(KEY_LAWS[0].id);

  const lens = LENSES.find((l) => l.id === lensId) || LENSES[0];
  const savedUserAnswers = useMemo(() => readSavedCompass(), []);

  const nodes = useMemo(() => {
    const raw = Object.keys(CANDIDATE_STANCES).map((id) => {
      const modelEntry = IDEOLOGY_MODEL?.[id];
      const vec = modelEntry?.scores || CANDIDATE_STANCES[id];
      const { x, y } = lens.compute(vec);
      const pol = politiciansById?.[id] || { id, name: id, role: '' };
      return {
        id,
        pol,
        x,
        y,
        sourcesCount: modelEntry?.sourcesCount || 0,
        confidence: modelEntry?.confidence || 'Media',
        breakdown: modelEntry?.breakdown || {},
      };
    });
    return layoutNodes(raw);
  }, [lens, politiciansById]);

  const userPoint = useMemo(() => {
    if (!savedUserAnswers) return null;
    const filled = {
      estado: savedUserAnswers.estado ?? 0,
      industria: savedUserAnswers.industria ?? 0,
      trabajo: savedUserAnswers.trabajo ?? 0,
      tarifas: savedUserAnswers.tarifas ?? 0,
      educacion: savedUserAnswers.educacion ?? 0,
      seguridad: savedUserAnswers.seguridad ?? 0,
      exterior: savedUserAnswers.exterior ?? 0,
      deuda: savedUserAnswers.deuda ?? 0,
    };
    const { x, y } = lens.compute(filled);
    const W = 600;
    const H = 460;
    const PAD_X = 52;
    const PAD_Y = 48;
    return {
      x,
      y,
      px: PAD_X + ((Math.max(-2, Math.min(2, x)) + 2) / 4) * (W - PAD_X * 2),
      py: PAD_Y + ((2 - Math.max(-2, Math.min(2, y))) / 4) * (H - PAD_Y * 2),
    };
  }, [savedUserAnswers, lens]);

  const selectedNode = nodes.find((n) => n.id === selectedId) || nodes[0];

  const nearestNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    return nodes
      .filter((n) => n.id !== selectedNode.id)
      .map((n) => ({
        ...n,
        dist: Math.hypot(n.x - selectedNode.x, n.y - selectedNode.y),
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3);
  }, [nodes, selectedNode]);

  const activeLaw = KEY_LAWS.find((l) => l.id === activeLawId) || KEY_LAWS[0];

  const lawGroups = useMemo(() => {
    const groups = { favor: [], contra: [], abstencion: [] };
    for (const [id, votes] of Object.entries(CANDIDATE_VOTES)) {
      const entry = votes?.[activeLaw.id];
      if (!entry) continue;
      const pol = politiciansById?.[id] || { id, name: id };
      const item = { id, pol, ...entry };
      if (entry.code === 'favor' || entry.code === 'apoyo') groups.favor.push(item);
      else if (entry.code === 'contra' || entry.code === 'rechazo') groups.contra.push(item);
      else groups.abstencion.push(item);
    }
    return groups;
  }, [activeLaw.id, politiciansById]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
      {/* Navegación */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/brujula"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200 hover:bg-brand-400/20"
          >
            <Compass size={14} /> {userPoint ? 'Actualizar mi punto' : 'Ubicar mi punto (Brújula)'}
          </Link>
          <Link
            to="/comparar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 hover:border-white/25 hover:text-white"
          >
            <Scale size={14} /> Comparar
          </Link>
        </div>
      </div>

      {/* Header */}
      <header className="mb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          <MapIcon size={13} /> Mapa político interactivo · 18 dirigentes
        </span>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
          Mapa de tendencias y votos reales
        </h1>
        <p className="mt-1.5 text-xs text-white/60 sm:text-sm">
          Sin baits, sin fakes, sin mentiras ni manipulaciones. Tocá cualquier foto para ver cercanías ideológicas y cómo votó en el Congreso.
        </p>
      </header>

      {/* Selector de lente (2D) */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
        {LENSES.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLensId(l.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              l.id === lens.id
                ? 'bg-brand-400 text-ink-950'
                : 'border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {/* Mapa 2D + Tarjeta lateral/inferior del dirigente seleccionado */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="card relative overflow-hidden p-3 sm:p-4 lg:col-span-8">
          <svg
            viewBox="0 0 600 460"
            className="h-auto w-full select-none"
            role="img"
            aria-label={`Mapa ideológico 2D: ${lens.label}`}
          >
            <defs>
              {nodes.map((n) => (
                <clipPath key={`clip-${n.id}`} id={`clip-${n.id}`}>
                  <circle cx={n.px} cy={n.py} r={n.id === selectedId ? 21 : 17} />
                </clipPath>
              ))}
            </defs>

            {/* 4 cuadrantes suaves */}
            <rect x="30" y="28" width="270" height="202" rx="12" fill="rgba(251, 191, 36, 0.05)" />
            <rect x="300" y="28" width="270" height="202" rx="12" fill="rgba(56, 189, 248, 0.06)" />
            <rect x="30" y="230" width="270" height="202" rx="12" fill="rgba(244, 63, 94, 0.05)" />
            <rect x="300" y="230" width="270" height="202" rx="12" fill="rgba(167, 139, 250, 0.05)" />

            {/* Ejes centrales */}
            <line x1="300" y1="28" x2="300" y2="432" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="4 4" />
            <line x1="30" y1="230" x2="570" y2="230" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="4 4" />

            {/* Etiquetas de cuadrantes */}
            <text x="42" y="46" fill="rgba(253,230,138,0.55)" fontSize="10" fontWeight="700">{lens.qTL}</text>
            <text x="558" y="46" textAnchor="end" fill="rgba(186,230,253,0.55)" fontSize="10" fontWeight="700">{lens.qTR}</text>
            <text x="42" y="422" fill="rgba(254,205,211,0.55)" fontSize="10" fontWeight="700">{lens.qBL}</text>
            <text x="558" y="422" textAnchor="end" fill="rgba(221,214,254,0.55)" fontSize="10" fontWeight="700">{lens.qBR}</text>

            {/* Etiquetas de los 4 extremos */}
            <text x="300" y="18" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="800">
              ↑ {lens.yTop}
            </text>
            <text x="300" y="452" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="800">
              ↓ {lens.yBottom}
            </text>
            <text x="34" y="224" fill="rgba(255,255,255,0.65)" fontSize="10" fontWeight="700">
              ← {lens.xLeft}
            </text>
            <text x="566" y="224" textAnchor="end" fill="rgba(255,255,255,0.65)" fontSize="10" fontWeight="700">
              {lens.xRight} →
            </text>

            {/* Nodos de los 18 dirigentes */}
            {nodes.map((n) => {
              const isSel = n.id === selectedId;
              const r = isSel ? 21 : 17;
              return (
                <g
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={n.pol.name}
                >
                  <circle
                    cx={n.px}
                    cy={n.py}
                    r={r + 2.5}
                    fill={isSel ? '#38bdf8' : 'rgba(255,255,255,0.22)'}
                  />
                  <image
                    href={`/avatars/${n.id}.jpg?v=2`}
                    x={n.px - r}
                    y={n.py - r}
                    width={r * 2}
                    height={r * 2}
                    preserveAspectRatio="xMidYMin slice"
                    clipPath={`url(#clip-${n.id})`}
                  />
                  <title>{n.pol.name}</title>
                </g>
              );
            })}

            {/* Punto del usuario si completó la Brújula */}
            {userPoint && (
              <g>
                <circle cx={userPoint.px} cy={userPoint.py} r="14" fill="rgba(52,211,153,0.28)" />
                <circle cx={userPoint.px} cy={userPoint.py} r="7" fill="#34d399" stroke="#05070d" strokeWidth="2" />
                <text
                  x={userPoint.px}
                  y={userPoint.py - 12}
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="10"
                  fontWeight="800"
                >
                  VOS
                </text>
              </g>
            )}
          </svg>

          {!userPoint && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-400/20 bg-brand-400/[0.06] px-3.5 py-2 text-[11px] text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={13} className="text-brand-300" />
                ¿Querés ver en qué zona del mapa caés vos?
              </span>
              <Link to="/brujula" className="font-bold text-brand-300 hover:underline">
                Hacer la Brújula (1 min) →
              </Link>
            </div>
          )}
        </section>

        {/* Tarjeta del dirigente seleccionado */}
        {selectedNode && (
          <aside className="card flex flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={`/avatars/${selectedNode.id}.jpg?v=2`}
                  alt={selectedNode.pol.name}
                  className="h-14 w-14 shrink-0 rounded-xl border border-brand-400/40 object-cover object-top"
                />
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold text-white">{selectedNode.pol.name}</p>
                  {selectedNode.pol.role && (
                    <p className="truncate text-xs text-white/55">{selectedNode.pol.role}</p>
                  )}
                  {selectedNode.sourcesCount > 0 && (
                    <span className="mt-1 inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                      {selectedNode.sourcesCount} fuentes · Confianza {selectedNode.confidence}
                    </span>
                  )}
                </div>
              </div>

              {/* Bloque auditable: ¿Por qué está ubicado acá? */}
              {selectedNode.breakdown?.estado?.excerpt && (
                <div className="rounded-xl border border-white/[0.08] bg-black/30 p-3 text-[11px] leading-relaxed text-white/75">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                    ¿Por qué está ubicado acá?
                  </p>
                  <p className="mt-1 line-clamp-3">{selectedNode.breakdown.estado.excerpt}</p>
                  <p className="mt-1.5 text-[10px] text-white/45">
                    Cálculo auditable: 45% votos reales en leyes clave + 55% expediente de {selectedNode.sourcesCount} fuentes.
                  </p>
                </div>
              )}

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                  Más cercanos en este lente
                </p>
                <div className="mt-2 space-y-1.5">
                  {nearestNeighbors.map((nb) => (
                    <div
                      key={nb.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-black/25 px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(nb.id)}
                        className="flex min-w-0 items-center gap-2 text-left text-xs font-semibold text-white/85 hover:text-brand-300"
                      >
                        <img
                          src={`/avatars/${nb.id}.jpg?v=2`}
                          alt=""
                          className="h-6 w-6 shrink-0 rounded-full object-cover object-top"
                        />
                        <span className="truncate">{nb.pol.name}</span>
                      </button>
                      <Link
                        to={`/comparar/${selectedNode.id}-vs-${nb.id}`}
                        className="shrink-0 text-[10px] font-bold text-brand-300 hover:underline"
                      >
                        vs.
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Resumen de votos clave del seleccionado */}
              {CANDIDATE_VOTES[selectedNode.id] && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                    Leyes clave recientes
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {KEY_LAWS.slice(0, 4).map((law) => {
                      const v = CANDIDATE_VOTES[selectedNode.id]?.[law.id];
                      if (!v) return null;
                      const badge = VOTE_BADGE[v.code] || VOTE_BADGE.abstencion;
                      return (
                        <li
                          key={law.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-white/75"
                        >
                          <span className="truncate">{law.title.split('(')[0].trim()}</span>
                          <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 border-t border-white/[0.08] pt-3">
              <Link to={`/perfiles/${selectedNode.id}`} className="btn-primary w-full py-2 text-center text-xs">
                Ver ficha completa
              </Link>
              {nearestNeighbors[0] && (
                <Link
                  to={`/comparar/${selectedNode.id}-vs-${nearestNeighbors[0].id}`}
                  className="btn-ghost w-full py-2 text-center text-xs"
                >
                  Comparar con {nearestNeighbors[0].pol.name.split(' ')[0]}
                </Link>
              )}
              <ClaimFeedbackBar
                politicianId={selectedNode.id}
                politicianName={selectedNode.pol.name}
                kind="mapa_ideologico"
                claimTitle={`Ubicación en Mapa 2D (${lens.label})`}
                claimText={`Ubicación calculada para ${selectedNode.pol.name} con ${selectedNode.sourcesCount} fuentes y votos reales en leyes clave.`}
              />
            </div>
          </aside>
        )}
      </div>

      {/* Sección 2: Votos reales en leyes clave (comparativa global) */}
      <section className="mt-10 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-brand-400" />
            <h2 className="text-base font-extrabold text-white sm:text-xl">
              Hechos y votos reales en leyes clave
            </h2>
          </div>
          <p className="text-xs text-white/55">
            Seleccioná una ley para ver quién votó o promulgó a favor y quién rechazó o vetó (diferenciando voto en banca/Ejecutivo de postura pública sin banca).
          </p>
        </div>

        {/* Selector de leyes */}
        <div className="flex flex-wrap gap-1.5">
          {KEY_LAWS.map((law) => (
            <button
              key={law.id}
              type="button"
              onClick={() => setActiveLawId(law.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                law.id === activeLaw.id
                  ? 'bg-brand-400 text-ink-950'
                  : 'border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
              }`}
            >
              {law.title.split('(')[0].trim()} ({law.year})
            </button>
          ))}
        </div>

        <div className="card space-y-4 p-4 sm:p-5">
          <div>
            <h3 className="text-sm font-extrabold text-white sm:text-base">{activeLaw.title}</h3>
            <p className="mt-1 text-xs text-white/65">{activeLaw.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* A favor / Apoyó */}
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                A favor / Apoyó ({lawGroups.favor.length})
              </p>
              <ul className="mt-2.5 space-y-2">
                {lawGroups.favor.map((item) => {
                  const badge = VOTE_BADGE[item.code];
                  return (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      <img
                        src={`/avatars/${item.id}.jpg?v=2`}
                        alt=""
                        className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link to={`/perfiles/${item.id}`} className="font-bold text-white hover:text-brand-300">
                            {item.pol.name}
                          </Link>
                          <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-white/60">{item.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* En contra / Vetó / Rechazó */}
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-3.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                En contra / Vetó / Rechazó ({lawGroups.contra.length})
              </p>
              <ul className="mt-2.5 space-y-2">
                {lawGroups.contra.map((item) => {
                  const badge = VOTE_BADGE[item.code];
                  return (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      <img
                        src={`/avatars/${item.id}.jpg?v=2`}
                        alt=""
                        className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link to={`/perfiles/${item.id}`} className="font-bold text-white hover:text-brand-300">
                            {item.pol.name}
                          </Link>
                          <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-white/60">{item.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {lawGroups.abstencion.length > 0 && (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-xs">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Abstención / Postura intermedia ({lawGroups.abstencion.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {lawGroups.abstencion.map((item) => (
                  <Link key={item.id} to={`/perfiles/${item.id}`} className="text-white/80 hover:text-brand-300">
                    <strong>{item.pol.name}:</strong> {item.note}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
