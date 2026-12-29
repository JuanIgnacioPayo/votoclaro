import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, HelpCircle, Scale, ShieldAlert, XCircle } from 'lucide-react';
import { getCandidateMyths, MYTH_CATEGORIES } from '../data/candidateMyths';
import { JUDICIAL_PROFILES } from '../data/judicialCases';
import ClaimFeedbackBar from './ClaimFeedbackBar';

const CAT_STYLE = {
  verdad: {
    Icon: CheckCircle2,
    badge: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    card: 'border-emerald-400/20 bg-emerald-500/[0.03]',
    tabActive: 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100',
    label: 'Demostrado verdad',
  },
  no_demostrado: {
    Icon: HelpCircle,
    badge: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    card: 'border-amber-400/20 bg-amber-500/[0.03]',
    tabActive: 'bg-amber-500/25 border-amber-400/50 text-amber-100',
    label: 'No demostrado',
  },
  media_verdad: {
    Icon: AlertCircle,
    badge: 'border-orange-400/45 bg-orange-500/15 text-orange-200',
    card: 'border-orange-400/20 bg-orange-500/[0.03]',
    tabActive: 'bg-orange-500/25 border-orange-400/50 text-orange-100',
    label: 'Media verdad',
  },
  mentira: {
    Icon: XCircle,
    badge: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    card: 'border-rose-500/25 bg-rose-500/[0.04]',
    tabActive: 'bg-rose-500/25 border-rose-400/50 text-rose-100',
    label: 'Demostrado mentira',
  },
};

export default function CandidateMythsSection({ politician }) {
  const [activeCat, setActiveCat] = useState('all');

  const myths = useMemo(
    () => (politician?.id ? getCandidateMyths(politician.id) : []),
    [politician?.id],
  );

  const hasJudicialProfile = useMemo(
    () => Boolean(politician?.id && JUDICIAL_PROFILES.some((p) => p.id === politician.id)),
    [politician?.id],
  );

  if (myths.length === 0) return null;

  const counts = myths.reduce((acc, m) => {
    acc[m.category] = (acc[m.category] || 0) + 1;
    return acc;
  }, {});

  const visible = activeCat === 'all' ? myths : myths.filter((m) => m.category === activeCat);

  return (
    <section
      aria-label={`Qué se dice de ${politician.name}: mitos y realidades`}
      className="card mt-6 border-white/10 bg-ink-900/80 p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
            <ShieldAlert size={13} /> Mitos y realidades verificables
          </p>
          <h2 className="mt-1 text-base font-extrabold tracking-tight text-white sm:text-xl">
            Qué se dice de {politician.name}
          </h2>
          <p className="mt-0.5 text-xs text-white/55">
            Separamos lo que está demostrado con documentos, lo que sigue sin prueba concluyente o en trámite, las medias verdades y lo que está demostrado que es mentira.
          </p>
        </div>

        {hasJudicialProfile && (
          <Link
            to={`/justicia?persona=${politician.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand-400/40 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-brand-400 hover:text-ink-950"
          >
            <Scale size={14} /> Ver expediente judicial →
          </Link>
        )}
      </div>

      {/* Filtros por categoría */}
      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar mitos y verificaciones">
        <button
          type="button"
          role="tab"
          aria-selected={activeCat === 'all'}
          onClick={() => setActiveCat('all')}
          className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
            activeCat === 'all'
              ? 'border-brand-400/50 bg-brand-400 text-ink-950'
              : 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white'
          }`}
        >
          Todos ({myths.length})
        </button>

        {MYTH_CATEGORIES.map((cat) => {
          const count = counts[cat.id] || 0;
          if (count === 0) return null;
          const st = CAT_STYLE[cat.id] || CAT_STYLE.no_demostrado;
          const Icon = st.Icon;
          const isSelected = activeCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCat(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                isSelected
                  ? st.tabActive
                  : 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={13} />
              <span>{cat.shortLabel} ({count})</span>
            </button>
          );
        })}
      </div>

      {/* Tarjetas de mitos y verificaciones */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.map((item) => {
          const st = CAT_STYLE[item.category] || CAT_STYLE.no_demostrado;
          const Icon = st.Icon;
          return (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${st.card}`}
            >
              <div>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${st.badge}`}>
                  <Icon size={12} /> {st.label}
                </span>
                <h3 className="mt-2.5 text-sm font-extrabold leading-snug text-white">
                  {item.claim}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  {item.explanation}
                </p>
              </div>

              <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-2.5">
                <p className="text-[10px] font-semibold text-white/50">
                  Fuente: {item.source}
                </p>
                <ClaimFeedbackBar
                  claimId={`myth-${item.id}`}
                  politicianId={politician.id}
                  politicianName={politician.name}
                  claimTitle={item.claim}
                  claimText={item.explanation}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
