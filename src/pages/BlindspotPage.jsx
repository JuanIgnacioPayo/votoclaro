import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { ArrowLeft, EyeOff, ShieldCheck } from 'lucide-react';
import { BLINDSPOT_ITEMS } from '../data/blindspotData';
import { db } from '../lib/firebase';
import { usePageMeta } from '../lib/usePageMeta';
import ClaimFeedbackBar from '../components/ClaimFeedbackBar';
import BetaTrainingNotice from '../components/BetaTrainingNotice';

const FILTERS = [
  { id: 'all', label: 'Todos los puntos ciegos' },
  { id: 'oficialismo', label: 'Ignorado por el oficialismo' },
  { id: 'oposicion', label: 'Ignorado por la oposición' },
];

export default function BlindspotPage() {
  usePageMeta({
    title: 'Punto Ciego Argentino · Lo que tu burbuja no te mostró | A Quién Voto',
    description:
      'Descubrí qué noticias políticas y económicas cubre un polo y tapa el otro en Argentina, siempre contrastadas con el dato oficial verificable. Sin baits, sin fakes, sin mentiras ni manipulaciones.',
    path: '/punto-ciego',
  });

  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [liveItems, setLiveItems] = useState([]);

  useEffect(() => {
    if (!db) return undefined;
    const unsub = onSnapshot(
      collection(db, 'blindspot_items'),
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        docs.sort((a, b) => String(b.publishedIso || '').localeCompare(String(a.publishedIso || '')));
        setLiveItems(docs);
      },
      () => {},
    );
    return () => unsub();
  }, []);

  const allItems = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const it of [...liveItems, ...BLINDSPOT_ITEMS]) {
      if (!it?.id || seen.has(it.id)) continue;
      seen.add(it.id);
      merged.push(it);
    }
    return merged;
  }, [liveItems]);

  const items =
    filter === 'all'
      ? allItems
      : allItems.filter((it) => it.blindspotSide === filter);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <Link
          to="/gestion/2023-2027"
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200 hover:bg-brand-400/20"
        >
          Ver Gestión Actual →
        </Link>
      </div>

      {/* Header */}
      <header className="mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-200">
          <EyeOff size={13} /> Punto Ciego Argentino · Beta
        </span>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
          Lo que tu burbuja no te mostró
        </h1>
        <p className="mx-auto mt-1.5 max-w-2xl text-xs text-white/60 sm:text-sm">
          Sin baits, sin fakes, sin mentiras ni manipulaciones. Mostramos hechos relevantes que un polo político-mediático amplifica y el otro omite, siempre con el <strong>dato oficial verificable gratis</strong>.
        </p>
      </header>

      <BetaTrainingNotice featureName="Punto Ciego Argentino" />

      {/* Filtros */}
      <div className="mb-6 flex flex-wrap justify-center gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              filter === f.id
                ? 'bg-brand-400 text-ink-950'
                : 'border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Tarjetas */}
      <div className="space-y-4">
        {items.map((it) => {
          const isOficBlind = it.blindspotSide === 'oficialismo';
          return (
            <article key={it.id} className="card space-y-3.5 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                    {it.category} · {it.dateLabel}
                  </p>
                  <h2 className="mt-0.5 text-sm font-extrabold text-white sm:text-base">{it.title}</h2>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    isOficBlind
                      ? 'border-sky-400/35 bg-sky-400/15 text-sky-200'
                      : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {isOficBlind ? 'Punto ciego oficialista' : 'Punto ciego opositor'}
                </span>
              </div>

              {/* Barra visual de distribución de cobertura */}
              <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-black/30 p-3">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-rose-300">Polo opositor {it.coverage.oposicion}%</span>
                  <span className="text-white/55">Centro {it.coverage.centro}%</span>
                  <span className="text-sky-300">Polo oficialista {it.coverage.oficialismo}%</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="bg-rose-400/80" style={{ width: `${it.coverage.oposicion}%` }} />
                  <div className="bg-white/40" style={{ width: `${it.coverage.centro}%` }} />
                  <div className="bg-sky-400/85" style={{ width: `${it.coverage.oficialismo}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                    Qué destaca quien lo cubre
                  </p>
                  <p className="mt-1 leading-relaxed text-white/80">{it.whatOneSideSays}</p>
                </div>
                <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Qué omite el otro polo
                  </p>
                  <p className="mt-1 leading-relaxed text-white/80">{it.whatOtherSideOmits}</p>
                </div>
              </div>

              {/* Dato oficial verificable gratis */}
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] p-3.5 text-xs">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <ShieldCheck size={13} /> Dato oficial verificable
                </p>
                <p className="mt-1 leading-relaxed text-emerald-100/95">{it.officialFact}</p>
                <p className="mt-1.5 text-[10px] text-white/50">Fuentes: {it.source}</p>
              </div>

              <ClaimFeedbackBar
                politicianId="punto-ciego"
                politicianName="Punto Ciego Argentino"
                kind="punto_ciego"
                claimTitle={it.title}
                claimText={it.officialFact}
              />
            </article>
          );
        })}
      </div>
    </div>
  );
}
