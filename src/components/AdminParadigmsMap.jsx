import { useState } from 'react';
import { Brain, CheckCircle2, EyeOff, Lock, Scale, ShieldAlert } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { IDEOLOGICAL_PARADIGM_SECTORS } from '../data/ideologicalParadigms';

/**
 * Mapa de Paradigmas por Sector Ideológico (SOLO ADMINISTRADOR).
 * Visible únicamente cuando el usuario autenticado es admin, como tablero editorial interno en Home.
 */
export default function AdminParadigmsMap() {
  const { isAdmin } = useAuth();
  const [selectedSectorId, setSelectedSectorId] = useState(IDEOLOGICAL_PARADIGM_SECTORS[0].id);

  if (!isAdmin) return null;

  const activeSector =
    IDEOLOGICAL_PARADIGM_SECTORS.find((s) => s.id === selectedSectorId) ||
    IDEOLOGICAL_PARADIGM_SECTORS[0];

  const totalParadigms = IDEOLOGICAL_PARADIGM_SECTORS.reduce(
    (sum, s) => sum + s.paradigms.length,
    0,
  );

  return (
    <section
      aria-label="Mapa de paradigmas por sector ideológico (Solo Admin)"
      className="mt-8 rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/[0.06] via-ink-900/90 to-brand-500/[0.06] p-4 shadow-xl sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
              <Lock size={11} /> Solo Administrador · Laboratorio Editorial
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold text-white/60">
              {IDEOLOGICAL_PARADIGM_SECTORS.length} sectores · {totalParadigms} paradigmas auditados
            </span>
          </div>
          <h2 className="mt-2 flex items-center gap-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">
            <Brain size={19} className="text-amber-300" />
            Mapa de Paradigmas por Sector Ideológico
          </h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-white/65">
            Qué da por sentado cada polo político argentino, en qué hecho público se apoya, cuál es su punto ciego y qué regla de neutralidad aplica A Quién Voto para no caer en ningún sesgo.
          </p>
        </div>
      </div>

      {/* Selector de sector ideológico */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {IDEOLOGICAL_PARADIGM_SECTORS.map((sec) => {
          const isSel = sec.id === activeSector.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSelectedSectorId(sec.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                isSel
                  ? sec.accent
                  : 'border-white/10 bg-black/30 text-white/65 hover:border-white/25 hover:text-white'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${sec.dot}`} />
              <span>{sec.shortName}</span>
              <span className="text-[10px] opacity-70">({sec.paradigms.length})</span>
            </button>
          );
        })}
      </div>

      {/* Cabecera del sector activo */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5">
        <p className="text-xs font-extrabold text-white">{activeSector.name}</p>
        <p className="text-[11px] text-white/55">
          Referentes relevados: <span className="font-semibold text-white/80">{activeSector.leaders.join(' · ')}</span>
        </p>
      </div>

      {/* Tarjetas de paradigmas con los 4 bloques verificables */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {activeSector.paradigms.map((p) => (
          <article
            key={p.id}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-ink-950/75 p-4"
          >
            <div className="space-y-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/45">
                  1. Qué sostiene este sector
                </p>
                <h3 className="mt-1 text-sm font-extrabold leading-snug text-white">
                  {p.belief}
                </h3>
              </div>

              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 size={12} /> 2. Base verificable / hecho público
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/80">{p.verifiedBasis}</p>
              </div>

              <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.06] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                  <EyeOff size={12} /> 3. Punto ciego / qué omite o exagera
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/80">{p.blindspot}</p>
              </div>

              <div className="rounded-xl border border-brand-400/25 bg-brand-500/[0.08] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-200">
                  <Scale size={12} /> 4. Regla editorial para A Quién Voto
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/85">{p.editorialRule}</p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 border-t border-white/[0.07] pt-2.5 text-[10px] font-semibold text-white/45">
              <ShieldAlert size={11} className="shrink-0 text-amber-300/80" />
              <span>Fuentes: {p.sources}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
