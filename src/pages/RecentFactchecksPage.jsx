import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { ArrowLeft, CheckCheck, ExternalLink, Radio } from 'lucide-react';
import { db } from '../lib/firebase';
import { FACTCHECK_VERDICTS, RECENT_FACTCHECKS } from '../data/recentFactchecks';
import { usePageMeta } from '../lib/usePageMeta';
import ClaimFeedbackBar from '../components/ClaimFeedbackBar';

export default function RecentFactchecksPage() {
  usePageMeta({
    title: 'Chequeos Recientes al Presidente · Entrevistas y datos oficiales | A Quién Voto',
    description:
      'Verificación rápida de las últimas entrevistas, discursos y declaraciones del Presidente de la Nación contrastadas exclusivamente contra fuentes primarias oficiales (INDEC, BCRA, OPC, Boletín Oficial).',
    path: '/chequeos',
  });

  const navigate = useNavigate();
  const [verdictFilter, setVerdictFilter] = useState('all');
  const [liveItems, setLiveItems] = useState([]);

  useEffect(() => {
    if (!db) return undefined;
    const unsub = onSnapshot(
      collection(db, 'recent_factchecks'),
      (snap) => {
        setLiveItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {},
    );
    return () => unsub();
  }, []);

  const allItems = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const it of [...liveItems, ...RECENT_FACTCHECKS]) {
      if (!it?.id || seen.has(it.id)) continue;
      seen.add(it.id);
      merged.push(it);
    }
    merged.sort((a, b) => String(b.publishedIso || '').localeCompare(String(a.publishedIso || '')));
    return merged;
  }, [liveItems]);

  const counts = useMemo(
    () =>
      allItems.reduce((acc, it) => {
        acc[it.verdict] = (acc[it.verdict] || 0) + 1;
        return acc;
      }, {}),
    [allItems],
  );

  const visibleItems =
    verdictFilter === 'all'
      ? allItems
      : allItems.filter((it) => it.verdict === verdictFilter);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <Link
          to="/perfiles/javier-milei"
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200 hover:bg-brand-400/20"
        >
          Ver ficha completa de Javier Milei →
        </Link>
      </div>

      {/* Hero */}
      <section className="card border-brand-400/20 bg-gradient-to-br from-brand-400/[0.08] via-ink-900 to-emerald-500/[0.05] p-5 sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
          <Radio size={11} className="animate-pulse" /> Monitoreo continuo · Fuentes primarias
        </span>
        <h1 className="mt-2 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          <CheckCheck size={24} className="text-brand-300" />
          Chequeos Recientes al Presidente
        </h1>
        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-white/70 sm:text-sm">
          Cada vez que el Presidente brinda una entrevista, streaming o discurso, relevamos sus afirmaciones verificables y las contrastamos directamente con <strong>fuentes primarias oficiales</strong> (INDEC, BCRA, Secretaría de Hacienda, OPC, SRT, CSJN y Boletín Oficial), mostrando tanto los datos que respaldan la gestión como los matices o errores metodológicos.
        </p>

        {/* Filtros por veredicto */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setVerdictFilter('all')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
              verdictFilter === 'all'
                ? 'border-white/35 bg-white/15 text-white'
                : 'border-white/10 bg-black/30 text-white/65 hover:text-white'
            }`}
          >
            Todos ({allItems.length})
          </button>
          {Object.values(FACTCHECK_VERDICTS).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVerdictFilter(v.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                verdictFilter === v.id
                  ? v.badge
                  : 'border-white/10 bg-black/30 text-white/65 hover:text-white'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${v.dot}`} />
              <span>
                {v.label} ({counts[v.id] || 0})
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Tarjetas de chequeos */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleItems.map((item) => {
          const v = FACTCHECK_VERDICTS[item.verdict] || FACTCHECK_VERDICTS.en_debate;
          return (
            <article
              key={item.id}
              className="card flex flex-col justify-between border-white/10 bg-ink-900/80 p-4 sm:p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${v.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${v.dot}`} />
                    {v.label}
                  </span>
                  <span className="text-[11px] font-bold text-white/50">{item.dateLabel}</span>
                </div>

                <p className="mt-2.5 text-xs font-bold text-brand-300">{item.mediaOutlet}</p>

                <h2 className="mt-1.5 text-sm font-extrabold leading-snug text-white sm:text-base">
                  {item.quote}
                </h2>

                <p className="mt-2.5 text-xs leading-relaxed text-white/80 sm:text-[13px]">
                  {item.summary}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-white/50">Fuentes: {item.sources}</span>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 font-bold text-brand-300 hover:underline"
                    >
                      Ver entrevista / nota <ExternalLink size={11} />
                    </a>
                  )}
                </div>

                <ClaimFeedbackBar
                  politicianId={item.politicianId || 'javier-milei'}
                  politicianName={item.politicianName || 'Javier Milei'}
                  kind="chequeo_reciente"
                  claimTitle={`${item.mediaOutlet} · ${item.dateLabel}`}
                  claimText={`${item.quote} — ${v.label}: ${item.summary}`}
                />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
