import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Compass, Scale, Share2 } from 'lucide-react';
import { useData } from '../lib/DataContext';
import { TOP_COMPARISONS } from '../data/compassData';
import { usePageMeta } from '../lib/usePageMeta';
import BetaTrainingNotice from '../components/BetaTrainingNotice';

const SIGNAL_STYLE = {
  favorable: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  mixto: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  alerta: 'border-rose-400/30 bg-rose-500/15 text-rose-200',
};
const SIGNAL_LABEL = { favorable: 'A favor', mixto: 'En debate', alerta: 'Alerta' };

const AXIS_ORDER = [
  { id: 'economia', label: 'Economía' },
  { id: 'trabajo', label: 'Trabajo y salarios' },
  { id: 'educacion-salud', label: 'Educación y salud' },
  { id: 'seguridad-justicia', label: 'Seguridad y justicia' },
  { id: 'instituciones', label: 'Institucionalidad' },
  { id: 'politica-exterior', label: 'Política exterior' },
];

function parseSlug(slug, validIds) {
  if (!slug || !slug.includes('-vs-')) return ['javier-milei', 'axel-kicillof'];
  const [rawA, rawB] = slug.split('-vs-');
  const a = validIds.includes(rawA) ? rawA : 'javier-milei';
  const b = validIds.includes(rawB) && rawB !== a ? rawB : a === 'axel-kicillof' ? 'javier-milei' : 'axel-kicillof';
  return [a, b];
}

function findAxis(pol, axisId, axisLabel) {
  const axes = pol?.analysis?.axes || [];
  return (
    axes.find((a) => a.id === axisId) ||
    axes.find((a) => (a.label || '').toLowerCase().includes(axisLabel.split(' ')[0].toLowerCase())) ||
    null
  );
}

export default function ComparePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { politicians, politiciansById } = useData();
  const [copied, setCopied] = useState(false);

  const sortedPols = useMemo(
    () => [...(politicians || [])].sort((a, b) => Number(a.displayOrder ?? 99) - Number(b.displayOrder ?? 99)),
    [politicians],
  );
  const validIds = useMemo(() => sortedPols.map((p) => p.id), [sortedPols]);
  const [idA, idB] = useMemo(
    () => parseSlug(slug, validIds.length ? validIds : ['javier-milei', 'axel-kicillof']),
    [slug, validIds],
  );

  const polA = politiciansById?.[idA] || { id: idA, name: idA };
  const polB = politiciansById?.[idB] || { id: idB, name: idB };

  usePageMeta({
    title: `${polA.name} vs. ${polB.name}: diferencias, propuestas y datos oficiales | A Quién Voto`,
    description: `Comparativa cara a cara entre ${polA.name} y ${polB.name} en economía, trabajo, educación, seguridad, instituciones y política exterior. Sin baits, sin fakes, sin mentiras ni manipulaciones.`,
    path: `/comparar/${idA}-vs-${idB}`,
  });

  const handleSelectA = (nextA) => {
    const nextB = nextA === idB ? idA : idB;
    navigate(`/comparar/${nextA}-vs-${nextB}`);
  };
  const handleSelectB = (nextB) => {
    const nextA = nextB === idA ? idB : idA;
    navigate(`/comparar/${nextA}-vs-${nextB}`);
  };

  const handleShare = async () => {
    const url = `https://aquienvoto.com.ar/comparar/${idA}-vs-${idB}`;
    const text = `Comparativa cara a cara: ${polA.name} vs. ${polB.name} con datos oficiales en aquienvoto.com.ar (sin baits ni fakes): ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${polA.name} vs. ${polB.name}`, text, url });
        return;
      } catch {
        // ignore
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <div className="flex items-center gap-2">
          <Link
            to="/brujula"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200 hover:bg-brand-400/20"
          >
            <Compass size={14} /> Test: ¿A quién voto?
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/80 hover:border-white/25 hover:text-white"
          >
            {copied ? <Check size={13} /> : <Share2 size={13} />}
            {copied ? 'Link copiado' : 'Compartir'}
          </button>
        </div>
      </div>

      {/* Header + Selectores */}
      <header className="mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          <Scale size={13} /> Comparador cara a cara · Beta
        </span>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
          {polA.name} <span className="text-brand-300">vs.</span> {polB.name}
        </h1>
        <p className="mt-1 text-xs text-white/55 sm:text-sm">
          Sin baits, sin fakes, sin mentiras ni manipulaciones. Posturas y medidas clave lado a lado.
        </p>
      </header>

      <BetaTrainingNotice featureName="El Comparador cara a cara" />

      {/* Tarjetas selectoras */}
      <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          { pol: polA, id: idA, onChange: handleSelectA, label: 'Dirigente A' },
          { pol: polB, id: idB, onChange: handleSelectB, label: 'Dirigente B' },
        ].map((side) => (
          <div key={side.label} className="card flex items-center gap-3 p-3.5 sm:p-4">
            <img
              src={`/avatars/${side.id}.jpg?v=2`}
              alt={side.pol.name}
              className="h-14 w-14 shrink-0 rounded-xl border border-white/15 object-cover object-top"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-white/45">
                {side.label}
              </label>
              <select
                value={side.id}
                onChange={(e) => side.onChange(e.target.value)}
                className="input w-full py-1.5 text-xs font-bold"
              >
                {sortedPols.map((p) => (
                  <option key={p.id} value={p.id} className="bg-ink-950 text-white">
                    {p.name}
                  </option>
                ))}
              </select>
              <Link
                to={`/perfiles/${side.id}`}
                className="inline-block text-[11px] font-semibold text-brand-300 hover:underline"
              >
                Ver ficha completa ({(side.pol.analysis?.fallacies || []).length} chequeos) →
              </Link>
            </div>
          </div>
        ))}
      </section>

      {/* Atajos rápidos a los duelos más buscados */}
      <div className="mb-7 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-bold text-white/45">Duelos frecuentes:</span>
        {TOP_COMPARISONS.slice(0, 8).map(([a, b]) => {
          const nameA = (politiciansById?.[a]?.name || a).split(' ').slice(-1)[0];
          const nameB = (politiciansById?.[b]?.name || b).split(' ').slice(-1)[0];
          const active = (a === idA && b === idB) || (a === idB && b === idA);
          return (
            <Link
              key={`${a}-${b}`}
              to={`/comparar/${a}-vs-${b}`}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'bg-brand-400 text-ink-950'
                  : 'border border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25 hover:text-white'
              }`}
            >
              {nameA} vs. {nameB}
            </Link>
          );
        })}
      </div>

      {/* Comparativa por cada uno de los 6 ejes */}
      <section className="space-y-4">
        {AXIS_ORDER.map((axis) => {
          const axA = findAxis(polA, axis.id, axis.label);
          const axB = findAxis(polB, axis.id, axis.label);
          return (
            <article key={axis.id} className="card overflow-hidden">
              <div className="border-b border-white/[0.07] bg-white/[0.03] px-4 py-2.5">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-300 sm:text-sm">
                  {axis.label}
                </h2>
              </div>
              <div className="grid grid-cols-1 divide-y divide-white/[0.07] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                {[
                  { pol: polA, ax: axA },
                  { pol: polB, ax: axB },
                ].map(({ pol, ax }) => {
                  const text = ax?.summary || ax?.stance || 'En análisis con fuentes públicas.';
                  const measures = ax?.keyMeasures || [];
                  return (
                    <div key={pol.id} className="space-y-2.5 p-4">
                      <p className="text-xs font-extrabold text-white">{pol.name}</p>
                      <p className="text-xs leading-relaxed text-white/75">{text}</p>
                      {measures.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {measures.slice(0, 3).map((m, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-1.5 text-[11px] leading-snug text-white/80"
                            >
                              <span
                                className={`mt-0.5 shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                  SIGNAL_STYLE[m.signal] || SIGNAL_STYLE.mixto
                                }`}
                              >
                                {SIGNAL_LABEL[m.signal] || 'Dato'}
                              </span>
                              <span>{m.text}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
