import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  EyeOff,
  Grid2x2,
  Lock,
  Network,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import {
  CENTRAL_INSTITUTIONS_NODE,
  IDEOLOGICAL_PARADIGM_SECTORS,
} from '../data/ideologicalParadigms';

const CX = 260;
const CY = 250;
const RADIUS = 176;
const NODE_R = 34;

function computeNodePositions() {
  const pos = {
    [CENTRAL_INSTITUTIONS_NODE.id]: { x: CX, y: CY, node: CENTRAL_INSTITUTIONS_NODE },
  };
  const n = IDEOLOGICAL_PARADIGM_SECTORS.length;
  IDEOLOGICAL_PARADIGM_SECTORS.forEach((sec, idx) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    pos[sec.id] = {
      x: CX + RADIUS * Math.cos(angle),
      y: CY + RADIUS * Math.sin(angle),
      node: sec,
    };
  });
  return pos;
}

function buildCurvedEdge(from, to, bendOffset = 34) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  // Recortar inicio y fin fuera del radio del nodo para que la flecha no tape el texto
  const startR = NODE_R + 6;
  const endR = (to.node.id === 'instituciones' ? 42 : NODE_R) + 10;
  const x1 = from.x + ux * startR;
  const y1 = from.y + uy * startR;
  const x2 = to.x - ux * endR;
  const y2 = to.y - uy * endR;

  // Punto de control perpendicular para curvar el arco y separar flechas bidireccionales
  const mx = (x1 + x2) / 2 - uy * bendOffset;
  const my = (y1 + y2) / 2 + ux * bendOffset;

  // Punto medio real de la curva cuadrática (t = 0.5) para la etiqueta
  const lx = 0.25 * x1 + 0.5 * mx + 0.25 * x2;
  const ly = 0.25 * y1 + 0.5 * my + 0.25 * y2;

  return {
    d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    lx,
    ly,
  };
}

/**
 * Constelación Radial de Paradigmas por Sector Ideológico (SOLO ADMINISTRADOR).
 * Visible únicamente cuando el usuario autenticado es admin, como tablero editorial interno en Home.
 */
export default function AdminParadigmsMap() {
  const { isAdmin } = useAuth();
  const [viewMode, setViewMode] = useState('constellation'); // 'constellation' | 'matrix'

  const allEdges = useMemo(() => {
    const out = [];
    for (const sec of IDEOLOGICAL_PARADIGM_SECTORS) {
      for (const p of sec.paradigms) {
        out.push({
          ...p,
          sourceId: sec.id,
          sourceSector: sec,
        });
      }
    }
    return out;
  }, []);

  const [selectedEdgeId, setSelectedEdgeId] = useState(allEdges[0]?.id || '');
  const [hoveredSectorId, setHoveredSectorId] = useState('');

  const positions = useMemo(() => computeNodePositions(), []);

  if (!isAdmin) return null;

  const activeEdge = allEdges.find((e) => e.id === selectedEdgeId) || allEdges[0];
  const targetNode = positions[activeEdge?.targetId]?.node || CENTRAL_INSTITUTIONS_NODE;

  const handleSelectSector = (sectorId) => {
    const firstFrom = allEdges.find((e) => e.sourceId === sectorId);
    const firstTo = allEdges.find((e) => e.targetId === sectorId);
    const pick = firstFrom || firstTo;
    if (pick) setSelectedEdgeId(pick.id);
  };

  const targetColumns = [...IDEOLOGICAL_PARADIGM_SECTORS, CENTRAL_INSTITUTIONS_NODE];

  return (
    <section
      aria-label="Constelación de paradigmas por sector ideológico (Solo Admin)"
      className="mt-8 rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/[0.06] via-ink-900/95 to-brand-500/[0.06] p-4 shadow-xl sm:p-6"
    >
      {/* Cabecera */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
              <Lock size={11} /> Solo Administrador · Laboratorio Editorial
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold text-white/60">
              {IDEOLOGICAL_PARADIGM_SECTORS.length} polos · {allEdges.length} tensiones auditadas
            </span>
          </div>
          <h2 className="mt-2 flex items-center gap-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">
            <Brain size={19} className="text-amber-300" />
            Constelación de Paradigmas por Sector Ideológico
          </h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-white/65">
            Tocá cualquier <strong>flecha de tensión</strong> o <strong>polo</strong> para inspeccionar cómo se miran entre sí los sectores políticos argentinos, qué hecho real les da origen, cuál es su punto ciego y la regla de neutralidad de A Quién Voto.
          </p>
        </div>

        {/* Toggle Constelación / Matriz */}
        <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
          <button
            type="button"
            onClick={() => setViewMode('constellation')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
              viewMode === 'constellation'
                ? 'bg-amber-400 text-ink-950'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Network size={13} /> Constelación
          </button>
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
              viewMode === 'matrix'
                ? 'bg-amber-400 text-ink-950'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Grid2x2 size={13} /> Matriz cruzada
          </button>
        </div>
      </div>

      {/* Cuerpo principal: Gráfico (izquierda) + Inspector de 4 bloques (derecha) */}
      <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Constelación SVG o Matriz */}
        <div className="lg:col-span-7">
          {viewMode === 'constellation' ? (
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-950/90 p-2 sm:p-3">
              <svg
                viewBox="0 0 520 500"
                className="mx-auto h-auto w-full max-w-[540px] select-none"
                role="img"
                aria-label="Grafo radial de tensiones entre sectores ideológicos"
              >
                <defs>
                  {IDEOLOGICAL_PARADIGM_SECTORS.map((sec) => (
                    <marker
                      key={`arrow-${sec.id}`}
                      id={`arrow-${sec.id}`}
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={sec.hex} />
                    </marker>
                  ))}
                  <radialGradient id="constellation-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.10" />
                    <stop offset="65%" stopColor="#a78bfa" stopOpacity="0.04" />
                    <stop offset="100%" stopColor="#05070c" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Fondo radar sutil */}
                <circle cx={CX} cy={CY} r={225} fill="url(#constellation-glow)" />
                <circle
                  cx={CX}
                  cy={CY}
                  r={RADIUS}
                  fill="none"
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="4 6"
                />
                <circle
                  cx={CX}
                  cy={CY}
                  r={96}
                  fill="none"
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="2 6"
                />

                {/* Flechas curvas de tensión (aristas) */}
                {allEdges.map((edge, idx) => {
                  const from = positions[edge.sourceId];
                  const to = positions[edge.targetId];
                  if (!from || !to) return null;

                  const isActive = edge.id === activeEdge?.id;
                  const isRelatedHover =
                    hoveredSectorId &&
                    (edge.sourceId === hoveredSectorId || edge.targetId === hoveredSectorId);
                  const dimmed =
                    (hoveredSectorId && !isRelatedHover && !isActive) ||
                    (!hoveredSectorId && !isActive);

                  // Curvatura alternada para evitar superposición entre flechas paralelas
                  const bend = edge.targetId === 'instituciones' ? (idx % 2 === 0 ? 28 : -28) : 38;
                  const { d, lx, ly } = buildCurvedEdge(from, to, bend);

                  return (
                    <g
                      key={edge.id}
                      className="cursor-pointer transition-opacity duration-200"
                      style={{ opacity: isActive ? 1 : isRelatedHover ? 0.92 : dimmed ? 0.28 : 0.7 }}
                      onClick={() => setSelectedEdgeId(edge.id)}
                    >
                      {/* Área táctil invisible más ancha para facilitar clics */}
                      <path d={d} fill="none" stroke="transparent" strokeWidth={18} />
                      {/* Arco visible */}
                      <path
                        d={d}
                        fill="none"
                        stroke={edge.sourceSector.hex}
                        strokeWidth={isActive ? 3.2 : 1.8}
                        strokeLinecap="round"
                        markerEnd={`url(#arrow-${edge.sourceId})`}
                      />
                      {/* Píldora sobre la flecha (siempre visible en la activa o en hover) */}
                      {(isActive || isRelatedHover) && (
                        <g transform={`translate(${lx.toFixed(1)}, ${ly.toFixed(1)})`}>
                          <rect
                            x={-54}
                            y={-11}
                            width={108}
                            height={22}
                            rx={11}
                            fill="#090d16"
                            stroke={edge.sourceSector.hex}
                            strokeWidth={isActive ? 1.5 : 1}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#ffffff"
                            fontSize="9.5"
                            fontWeight="700"
                          >
                            {edge.shortEdgeLabel}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Nodo central: Instituciones / Medios / ONGs / FMI */}
                <g
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredSectorId('instituciones')}
                  onMouseLeave={() => setHoveredSectorId('')}
                  onClick={() => handleSelectSector('instituciones')}
                >
                  <circle
                    cx={CX}
                    cy={CY}
                    r={42}
                    fill="#0b1220"
                    stroke={
                      activeEdge?.targetId === 'instituciones'
                        ? '#f8fafc'
                        : 'rgba(148,163,184,0.45)'
                    }
                    strokeWidth={activeEdge?.targetId === 'instituciones' ? 2.5 : 1.5}
                  />
                  <text
                    x={CX}
                    y={CY - 7}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="10"
                    fontWeight="800"
                  >
                    JUSTICIA · ONGs
                  </text>
                  <text
                    x={CX}
                    y={CY + 8}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    MEDIOS · FMI
                  </text>
                </g>

                {/* 6 Nodos de sectores ideológicos */}
                {IDEOLOGICAL_PARADIGM_SECTORS.map((sec) => {
                  const pt = positions[sec.id];
                  const isSource = activeEdge?.sourceId === sec.id;
                  const isTarget = activeEdge?.targetId === sec.id;
                  const highlighted = isSource || isTarget || hoveredSectorId === sec.id;

                  return (
                    <g
                      key={sec.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredSectorId(sec.id)}
                      onMouseLeave={() => setHoveredSectorId('')}
                      onClick={() => handleSelectSector(sec.id)}
                    >
                      {highlighted && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={NODE_R + 7}
                          fill={sec.hex}
                          fillOpacity={0.16}
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={NODE_R}
                        fill="#090e1a"
                        stroke={sec.hex}
                        strokeWidth={isSource ? 3 : isTarget ? 2.2 : 1.5}
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 3}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {sec.shortName}
                      </text>
                      <text
                        x={pt.x}
                        y={pt.y + 12}
                        textAnchor="middle"
                        fill={sec.hex}
                        fontSize="9"
                        fontWeight="700"
                      >
                        {sec.paradigms.length} {sec.paradigms.length === 1 ? 'eje' : 'ejes'}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Leyenda rápida de tensiones seleccionables debajo del SVG */}
              <div className="mt-2 flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-3">
                {allEdges.map((edge) => {
                  const isSel = edge.id === activeEdge?.id;
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => setSelectedEdgeId(edge.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                        isSel
                          ? 'border-white/40 bg-white/15 text-white'
                          : 'border-white/10 bg-black/35 text-white/60 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: edge.sourceSector.hex }}
                      />
                      <span>{edge.sourceSector.shortName}</span>
                      <ArrowRight size={10} className="opacity-50" />
                      <span>{edge.shortEdgeLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Vista Matriz Cruzada 6×7 para auditar cobertura y huecos */
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-ink-950/90 p-3">
              <table className="w-full min-w-[520px] border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b border-white/10 text-white/50">
                    <th className="p-2 font-extrabold uppercase">Desde \ Hacia</th>
                    {targetColumns.map((col) => (
                      <th key={col.id} className="p-2 text-center font-bold">
                        {col.shortName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {IDEOLOGICAL_PARADIGM_SECTORS.map((row) => (
                    <tr key={row.id} className="border-b border-white/[0.06]">
                      <td className="p-2 font-extrabold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: row.hex }}
                          />
                          {row.shortName}
                        </span>
                      </td>
                      {targetColumns.map((col) => {
                        if (row.id === col.id) {
                          return (
                            <td key={col.id} className="p-1.5 text-center text-white/20">
                              —
                            </td>
                          );
                        }
                        const match = allEdges.find(
                          (e) => e.sourceId === row.id && e.targetId === col.id,
                        );
                        if (!match) {
                          return (
                            <td key={col.id} className="p-1.5 text-center text-white/15">
                              ·
                            </td>
                          );
                        }
                        const isSel = match.id === activeEdge?.id;
                        return (
                          <td key={col.id} className="p-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedEdgeId(match.id)}
                              className={`w-full rounded-lg border px-1.5 py-1 text-[10px] font-bold transition ${
                                isSel
                                  ? 'border-white/50 bg-white/20 text-white'
                                  : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/35'
                              }`}
                              style={{ borderColor: isSel ? '#fff' : `${row.hex}66` }}
                            >
                              {match.shortEdgeLabel}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[10px] text-white/45">
                Los puntos («·») muestran cruces todavía sin paradigma documentado — útiles para planificar próximas auditorías.
              </p>
            </div>
          )}
        </div>

        {/* Columna derecha: Inspector fijo de los 4 bloques chequeados */}
        {activeEdge && (
          <article className="flex flex-col justify-between rounded-2xl border border-white/10 bg-ink-950/90 p-4 lg:col-span-5">
            <div className="space-y-3">
              {/* Ruta de tensión */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.08] pb-3">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                  style={{
                    borderColor: `${activeEdge.sourceSector.hex}80`,
                    backgroundColor: `${activeEdge.sourceSector.hex}22`,
                  }}
                >
                  {activeEdge.sourceSector.shortName}
                </span>
                <ArrowRight size={13} className="text-white/45" />
                <span className="rounded-full border border-white/20 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-extrabold text-white/85">
                  {targetNode.shortName}
                </span>
                <span className="ml-auto text-[10px] font-bold text-amber-300">
                  {activeEdge.shortEdgeLabel}
                </span>
              </div>

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/45">
                  1. Qué sostiene este sector
                </p>
                <h3 className="mt-1 text-sm font-extrabold leading-snug text-white">
                  {activeEdge.belief}
                </h3>
                <p className="mt-1 text-[10px] text-white/45">
                  Referentes: {activeEdge.sourceSector.leaders.join(' · ')}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 size={12} /> 2. Base verificable / hecho público
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/80">
                  {activeEdge.verifiedBasis}
                </p>
              </div>

              <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.06] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                  <EyeOff size={12} /> 3. Punto ciego / qué omite o exagera
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/80">
                  {activeEdge.blindspot}
                </p>
              </div>

              <div className="rounded-xl border border-brand-400/25 bg-brand-500/[0.08] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-200">
                  <Scale size={12} /> 4. Regla editorial para A Quién Voto
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/85">
                  {activeEdge.editorialRule}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 border-t border-white/[0.07] pt-2.5 text-[10px] font-semibold text-white/45">
              <ShieldAlert size={11} className="shrink-0 text-amber-300/80" />
              <span>Fuentes: {activeEdge.sources}</span>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
