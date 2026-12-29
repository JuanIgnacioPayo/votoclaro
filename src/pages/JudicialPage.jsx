import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Gavel, Info, Scale } from 'lucide-react';
import { JUDICIAL_PROFILES, JUDICIAL_STATUS } from '../data/judicialCases';
import { usePageMeta } from '../lib/usePageMeta';
import ClaimFeedbackBar from '../components/ClaimFeedbackBar';

export default function JudicialPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPerson = searchParams.get('persona') || 'all';
  const [selectedPerson, setSelectedPerson] = useState(initialPerson);
  const [selectedStatus, setSelectedStatus] = useState('all');

  usePageMeta({
    title: 'Expediente Judicial · Causas, procesamientos y condenas | A Quién Voto',
    description:
      'Mapa judicial verificable de presidentes, expresidentes y principales dirigentes argentinos, diferenciando condenas firmes, condenas apeladas, causas en trámite y sobreseimientos.',
    path: '/justicia',
  });

  const handlePersonChange = (id) => {
    setSelectedPerson(id);
    if (id === 'all') setSearchParams({});
    else setSearchParams({ persona: id });
  };

  const allCases = useMemo(
    () =>
      JUDICIAL_PROFILES.flatMap((person) =>
        person.cases.map((c) => ({ ...c, person })),
      ),
    [],
  );

  const statusCounts = useMemo(() => {
    const base = selectedPerson === 'all' ? allCases : allCases.filter((c) => c.person.id === selectedPerson);
    return base.reduce((acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1;
      return acc;
    }, {});
  }, [allCases, selectedPerson]);

  const visibleProfiles = useMemo(() => {
    const people =
      selectedPerson === 'all'
        ? JUDICIAL_PROFILES
        : JUDICIAL_PROFILES.filter((p) => p.id === selectedPerson);

    return people
      .map((p) => ({
        ...p,
        cases:
          selectedStatus === 'all'
            ? p.cases || []
            : (p.cases || []).filter((c) => c.status === selectedStatus),
      }))
      .filter((p) => selectedStatus === 'all' || p.cases.length > 0);
  }, [selectedPerson, selectedStatus]);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>
      </div>

      {/* Hero Judicial */}
      <section className="card relative overflow-hidden border-brand-400/20 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.02] to-rose-500/[0.05] p-5 sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-200">
          <Scale size={12} /> Sección Judicial Independiente
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Expediente Judicial de Presidentes y Dirigentes
        </h1>
        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-white/70 sm:text-sm">
          Registro separado del debate ideológico y económico para consultar con rigor el estado procesal real de cada causa: qué tiene <strong>condena firme</strong>, qué está <strong>apelado sin firmeza</strong>, qué sigue <strong>en trámite</strong> y en qué expedientes hubo <strong>sobreseimiento o absolución</strong>.
        </p>

        {/* Garantía constitucional */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-black/35 p-3 text-[11px] leading-snug text-white/75">
          <Info size={15} className="mt-0.5 shrink-0 text-brand-300" />
          <p>
            <strong>Principio constitucional de inocencia (Art. 18 CN):</strong> las causas en trámite, procesamientos y condenas apeladas no equivalen a condena firme hasta su confirmación definitiva. Cada expediente incluye tribunal y fuente pública verificable.
          </p>
        </div>
      </section>

      {/* Selector de dirigente/presidente */}
      <section aria-label="Filtrar por dirigente" className="mt-5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handlePersonChange('all')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              selectedPerson === 'all'
                ? 'border-brand-400/60 bg-brand-400 text-ink-950'
                : 'border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            Todos ({JUDICIAL_PROFILES.length})
          </button>
          {JUDICIAL_PROFILES.map((p) => {
            const isSel = selectedPerson === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePersonChange(p.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  isSel
                    ? 'border-brand-400/60 bg-brand-400 text-ink-950'
                    : 'border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {p.photoUrl && (
                  <img
                    src={p.photoUrl}
                    alt={p.name}
                    className="h-4 w-4 rounded-full object-cover object-top"
                  />
                )}
                <span>{p.name}</span>
                {p.cases?.some((c) => c.status === 'condena_firme') ? (
                  <span className="h-2 w-2 rounded-full bg-red-500" title="Tiene condena firme" />
                ) : p.cases?.some((c) => c.status === 'condena_apelada') ? (
                  <span className="h-2 w-2 rounded-full bg-amber-400" title="Tiene condena apelada" />
                ) : p.cases?.some((c) => c.status === 'en_tramite') ? (
                  <span className="h-2 w-2 rounded-full bg-sky-400" title="Tiene causas en trámite" />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Filtros por estado procesal */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedStatus('all')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
              selectedStatus === 'all'
                ? 'border-white/30 bg-white/15 text-white'
                : 'border-white/10 bg-black/30 text-white/60 hover:text-white'
            }`}
          >
            Todos los estados
          </button>
          {Object.values(JUDICIAL_STATUS).map((st) => {
            const isSel = selectedStatus === st.id;
            const count = statusCounts[st.id] || 0;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStatus(st.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  isSel
                    ? st.badge
                    : 'border-white/10 bg-black/30 text-white/65 hover:text-white'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                <span>
                  {st.shortLabel} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Listado de expedientes por persona */}
      <div className="mt-6 space-y-6">
        {visibleProfiles.length === 0 ? (
          <div className="card p-8 text-center text-sm text-white/55">
            No hay causas registradas para este filtro.
          </div>
        ) : (
          visibleProfiles.map((person) => (
            <section key={person.id} className="card border-white/10 bg-ink-900/75 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                <div className="flex items-center gap-3">
                  {person.photoUrl && (
                    <img
                      src={person.photoUrl}
                      alt={person.name}
                      className="h-12 w-12 rounded-2xl border border-white/15 object-cover object-top"
                    />
                  )}
                  <div>
                    <h2 className="text-base font-extrabold text-white sm:text-lg">
                      {person.name}
                    </h2>
                    <p className="text-xs text-white/55">{person.role}</p>
                  </div>
                </div>

                {person.linkTo && (
                  <Link
                    to={person.linkTo}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-white/80 transition hover:border-brand-400/50 hover:text-brand-200"
                  >
                    Ver perfil / gestión <ExternalLink size={12} />
                  </Link>
                )}
              </div>

              {person.cases.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-4 text-xs leading-relaxed text-emerald-100/90">
                  <p className="font-bold text-emerald-200">
                    Sin condenas ni procesamientos penales verificados
                  </p>
                  {person.auditNote && (
                    <p className="mt-1 text-white/70">{person.auditNote}</p>
                  )}
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {person.cases.map((c) => {
                    const st = JUDICIAL_STATUS[c.status] || JUDICIAL_STATUS.en_tramite;
                    return (
                      <article
                        key={c.id}
                        className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-black/30 p-3.5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${st.badge}`}>
                              <Gavel size={11} /> {st.label}
                            </span>
                            <span className="text-[10px] font-bold text-white/45">{c.year}</span>
                          </div>

                          <h3 className="mt-2.5 text-sm font-extrabold leading-snug text-white">
                            {c.caseName}
                          </h3>
                          <p className="mt-1 text-[11px] font-semibold text-brand-300/85">
                            {c.court}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-white/75">
                            {c.summary}
                          </p>
                        </div>

                        <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-2.5">
                          <p className="text-[10px] font-semibold text-white/50">
                            Fuente: {c.source}
                          </p>
                          <ClaimFeedbackBar
                            claimId={`judicial-${c.id}`}
                            politicianId={person.id}
                            politicianName={person.name}
                            claimTitle={c.caseName}
                            claimText={`${st.label} — ${c.summary}`}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
