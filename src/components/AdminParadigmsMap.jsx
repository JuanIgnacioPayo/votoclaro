import { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  EyeOff,
  Lock,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { IDEOLOGICAL_PARADIGM_SECTORS } from '../data/ideologicalParadigms';

const CX = 260;
const CY = 215;
const RX = 182;
const RY = 148;

function getSatellitePos(index, total) {
  // Distribución radial equilibrada alrededor del sector elegido (empezando arriba-izquierda o arriba)
  const startAngle = total === 3 ? -Math.PI / 2 : -Math.PI / 2 - Math.PI / total;
  const angle = startAngle + (index * 2 * Math.PI) / total;
  return {
    x: CX + RX * Math.cos(angle),
    y: CY + RY * Math.sin(angle),
  };
}

/**
 * Mapa Mental Radial de Paradigmas — 1 Sector a la vez (SOLO ADMINISTRADOR).
 * El sector elegido ocupa el centro y alrededor se despliegan únicamente SUS factores analizados,
 * eliminando cruces confusos y dejando espacio cómodo para profundizar cada eje.
 */
const CATEGORY_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'economia', label: 'Economía' },
  { id: 'instituciones', label: 'Instituciones' },
  { id: 'exterior_cultura', label: 'Exterior / Cultura' },
];

function inferCategory(p) {
  if (p?.category) return p.category;
  const txt = `${p?.factor || ''} ${p?.shortTag || ''}`.toLowerCase();
  if (/justicia|lawfare|dnu|institucional|protesta|medios|chequeado|ong|indec|grieta/.test(txt)) {
    return 'instituciones';
  }
  if (/exterior|globalis|cultura|malvinas|seguridad|educaci/.test(txt)) {
    return 'exterior_cultura';
  }
  return 'economia';
}

export default function AdminParadigmsMap() {
  const { isAdmin } = useAuth();
  const [selectedSectorId, setSelectedSectorId] = useState(IDEOLOGICAL_PARADIGM_SECTORS[0].id);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedParadigmId, setSelectedParadigmId] = useState(
    IDEOLOGICAL_PARADIGM_SECTORS[0].paradigms[0].id,
  );

  if (!isAdmin) return null;

  const activeSector =
    IDEOLOGICAL_PARADIGM_SECTORS.find((s) => s.id === selectedSectorId) ||
    IDEOLOGICAL_PARADIGM_SECTORS[0];

  const visibleParadigms =
    selectedCategory === 'all'
      ? activeSector.paradigms
      : activeSector.paradigms.filter((p) => inferCategory(p) === selectedCategory);
  const safeParadigms = visibleParadigms.length > 0 ? visibleParadigms : activeSector.paradigms;

  const activeParadigm =
    safeParadigms.find((p) => p.id === selectedParadigmId) ||
    safeParadigms[0];

  const totalParadigms = IDEOLOGICAL_PARADIGM_SECTORS.reduce(
    (sum, s) => sum + s.paradigms.length,
    0,
  );

  const handleSectorSwitch = (sec) => {
    setSelectedSectorId(sec.id);
    setSelectedCategory('all');
    setSelectedParadigmId(sec.paradigms[0]?.id || '');
  };

  return (
    <section
      aria-label="Mapa de paradigmas por sector ideológico (Solo Admin)"
      className="mt-8 rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/[0.06] via-ink-900/95 to-brand-500/[0.06] p-4 shadow-xl sm:p-6"
    >
      {/* Cabecera */}
      <div className="border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
            <Lock size={11} /> Solo Administrador · Laboratorio Editorial
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold text-white/60">
            {IDEOLOGICAL_PARADIGM_SECTORS.length} sectores · {totalParadigms} factores auditados
          </span>
        </div>
        <h2 className="mt-2 flex items-center gap-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">
          <Brain size={19} className="text-amber-300" />
          Mapa de Paradigmas · Vista por Sector
        </h2>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-white/65">
          Elegí <strong>un sector ideológico</strong> para ver únicamente su mapa mental y los factores que cuestiona o defiende, sin cruces confusos. Tocá cualquier factor alrededor del centro para abrir su análisis completo.
        </p>

        {/* Selector de 1 solo sector a la vez */}
        <div className="mt-4 flex flex-wrap gap-2">
          {IDEOLOGICAL_PARADIGM_SECTORS.map((sec) => {
            const isSel = sec.id === activeSector.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSectorSwitch(sec)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                  isSel
                    ? sec.accent
                    : 'border-white/10 bg-black/35 text-white/65 hover:border-white/25 hover:text-white'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: sec.hex }}
                />
                <span>{sec.shortName}</span>
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-[10px] opacity-80">
                  {sec.paradigms.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cuerpo principal: Gráfico radial limpio de 1 sector (izquierda) + Cuadro amplio de análisis (derecha) */}
      <div className="mt-5 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Izquierda: Mapa Radial Egocéntrico (1 centro + N satélites sin cruces) */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-ink-950/90 p-3 sm:p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <span className="text-xs font-extrabold text-white">{activeSector.name}</span>
            <span className="text-[11px] text-white/50">
              {activeSector.leaders.join(' · ')}
            </span>
          </div>

          {activeSector.paradigms.length > 5 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold transition ${
                    selectedCategory === cat.id
                      ? 'border-white/35 bg-white/15 text-white'
                      : 'border-white/10 bg-black/30 text-white/55 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}

          <svg
            viewBox="0 0 520 430"
            className="mx-auto h-auto w-full max-w-[540px] select-none"
            role="img"
            aria-label={`Mapa mental de paradigmas de ${activeSector.name}`}
          >
            <defs>
              <radialGradient id="ego-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={activeSector.hex} stopOpacity="0.22" />
                <stop offset="60%" stopColor={activeSector.hex} stopOpacity="0.05" />
                <stop offset="100%" stopColor="#05070c" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Órbita limpia */}
            <ellipse
              cx={CX}
              cy={CY}
              rx={RX}
              ry={RY}
              fill="url(#ego-glow)"
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="4 6"
            />

            {/* Rayos limpios desde el sector central hacia cada factor (cero cruces entre ellos) */}
            {safeParadigms.map((p, idx) => {
              const pos = getSatellitePos(idx, safeParadigms.length);
              const isSel = p.id === activeParadigm.id;
              return (
                <line
                  key={`ray-${p.id}`}
                  x1={CX}
                  y1={CY}
                  x2={pos.x}
                  y2={pos.y}
                  stroke={activeSector.hex}
                  strokeWidth={isSel ? 3.2 : 1.5}
                  strokeOpacity={isSel ? 0.95 : 0.28}
                  strokeDasharray={isSel ? undefined : '4 4'}
                  className="transition-all duration-200"
                />
              );
            })}

            {/* Nodo central: el sector elegido */}
            <g>
              <circle
                cx={CX}
                cy={CY}
                r={58}
                fill={activeSector.hex}
                fillOpacity={0.14}
              />
              <circle
                cx={CX}
                cy={CY}
                r={48}
                fill="#090e1a"
                stroke={activeSector.hex}
                strokeWidth={3}
              />
              <text
                x={CX}
                y={CY - 4}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="12"
                fontWeight="800"
              >
                {activeSector.shortName}
              </text>
              <text
                x={CX}
                y={CY + 13}
                textAnchor="middle"
                fill={activeSector.hex}
                fontSize="9.5"
                fontWeight="700"
              >
                {safeParadigms.length} factores
              </text>
            </g>

            {/* Nodos satélite grandes y legibles (1 por factor) */}
            {safeParadigms.map((p, idx) => {
              const pos = getSatellitePos(idx, safeParadigms.length);
              const isSel = p.id === activeParadigm.id;
              const boxW = safeParadigms.length > 5 ? 132 : 148;
              const boxH = safeParadigms.length > 5 ? 48 : 54;
              return (
                <g
                  key={p.id}
                  transform={`translate(${(pos.x - boxW / 2).toFixed(1)}, ${(pos.y - boxH / 2).toFixed(1)})`}
                  className="cursor-pointer"
                  onClick={() => setSelectedParadigmId(p.id)}
                >
                  {isSel && (
                    <rect
                      x={-4}
                      y={-4}
                      width={boxW + 8}
                      height={boxH + 8}
                      rx={17}
                      fill={activeSector.hex}
                      fillOpacity={0.18}
                    />
                  )}
                  <rect
                    width={boxW}
                    height={boxH}
                    rx={14}
                    fill={isSel ? '#11192c' : '#090e1a'}
                    stroke={isSel ? activeSector.hex : 'rgba(255,255,255,0.18)'}
                    strokeWidth={isSel ? 2.4 : 1.2}
                  />
                  <text
                    x={boxW / 2}
                    y={22}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="800"
                  >
                    {p.factor}
                  </text>
                  <text
                    x={boxW / 2}
                    y={39}
                    textAnchor="middle"
                    fill={isSel ? activeSector.hex : '#94a3b8'}
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    {p.shortTag}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Botones rápidos de factores debajo (comodísimos en móvil) */}
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-3">
            {safeParadigms.map((p) => {
              const isSel = p.id === activeParadigm.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedParadigmId(p.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    isSel
                      ? activeSector.accent
                      : 'border-white/10 bg-black/35 text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {p.factor}
                </button>
              );
            })}
          </div>
        </div>

        {/* Derecha: Cuadro amplio y cómodo con los 4 bloques verificables */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/10 bg-ink-950/90 p-5 sm:p-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: activeSector.hex }}
                />
                <span className="text-xs font-extrabold uppercase tracking-wider text-white/75">
                  {activeSector.shortName} sobre {activeParadigm.factor}
                </span>
              </div>
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{
                  borderColor: `${activeSector.hex}75`,
                  backgroundColor: `${activeSector.hex}20`,
                  color: '#fff',
                }}
              >
                {activeParadigm.shortTag}
              </span>
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/45">
                1. Qué sostiene este sector
              </p>
              <h3 className="mt-1.5 text-base font-extrabold leading-snug text-white">
                {activeParadigm.belief}
              </h3>
            </div>

            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.07] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <CheckCircle2 size={13} /> 2. Base verificable / hecho público
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-[13px]">
                {activeParadigm.verifiedBasis}
              </p>
            </div>

            <div className="rounded-xl border border-rose-400/25 bg-rose-500/[0.07] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                <EyeOff size={13} /> 3. Punto ciego / qué omite o exagera
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-[13px]">
                {activeParadigm.blindspot}
              </p>
            </div>

            <div className="rounded-xl border border-brand-400/30 bg-brand-500/[0.09] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brand-200">
                <Scale size={13} /> 4. Regla editorial para A Quién Voto
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/90 sm:text-[13px]">
                {activeParadigm.editorialRule}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-1.5 border-t border-white/[0.08] pt-3 text-[11px] font-semibold text-white/50">
            <ShieldAlert size={13} className="shrink-0 text-amber-300/80" />
            <span>Fuentes: {activeParadigm.sources}</span>
          </div>
        </article>
      </div>
    </section>
  );
}
