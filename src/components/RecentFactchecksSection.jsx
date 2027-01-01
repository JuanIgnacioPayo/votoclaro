import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { ArrowRight, CheckCheck, ExternalLink, Radio } from 'lucide-react';
import { db } from '../lib/firebase';
import { FACTCHECK_VERDICTS, RECENT_FACTCHECKS } from '../data/recentFactchecks';

/**
 * Bloque compacto en Home: «Chequeos recientes al Presidente».
 * Combina en tiempo real Firestore (`recent_factchecks`, actualizado cada 3h por la VPS)
 * con el seed verificado, para reflejar entrevistas del mismo día sin esperar un rebuild.
 */
export default function RecentFactchecksSection() {
  const [liveItems, setLiveItems] = useState([]);

  useEffect(() => {
    if (!db) return undefined;
    const unsub = onSnapshot(
      collection(db, 'recent_factchecks'),
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLiveItems(docs);
      },
      () => {},
    );
    return () => unsub();
  }, []);

  const items = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const it of [...liveItems, ...RECENT_FACTCHECKS]) {
      if (!it?.id || seen.has(it.id)) continue;
      seen.add(it.id);
      merged.push(it);
    }
    merged.sort((a, b) => String(b.publishedIso || '').localeCompare(String(a.publishedIso || '')));
    return merged.slice(0, 3);
  }, [liveItems]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Chequeos recientes al Presidente"
      className="mt-7 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.04] via-ink-900/90 to-brand-500/[0.05] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
              <Radio size={11} className="animate-pulse" /> Chequeo rápido · Fuentes primarias
            </span>
          </div>
          <h2 className="mt-1.5 flex items-center gap-2 text-base font-extrabold tracking-tight text-white sm:text-lg">
            <CheckCheck size={18} className="text-brand-300" />
            Chequeos recientes al Presidente
          </h2>
        </div>

        <Link
          to="/chequeos"
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-extrabold text-brand-200 transition hover:bg-brand-400/20"
        >
          Ver todos <ArrowRight size={13} />
        </Link>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-3">
        {items.map((item) => {
          const v = FACTCHECK_VERDICTS[item.verdict] || FACTCHECK_VERDICTS.en_debate;
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-black/35 p-3.5 transition hover:border-white/20"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${v.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${v.dot}`} />
                    {v.label}
                  </span>
                  <span className="text-[10px] font-bold text-white/45">{item.dateLabel}</span>
                </div>

                <p className="mt-2 text-[11px] font-semibold text-brand-300/85">
                  {item.mediaOutlet}
                </p>

                <h3 className="mt-1 line-clamp-3 text-xs font-extrabold leading-snug text-white sm:text-[13px]">
                  {item.quote}
                </h3>

                <p className="mt-2 line-clamp-4 text-[11px] leading-relaxed text-white/75">
                  {item.summary}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2 text-[10px] text-white/45">
                <span className="truncate font-semibold">{item.sources}</span>
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex shrink-0 items-center gap-0.5 font-bold text-brand-300 hover:underline"
                    title="Ver entrevista / nota"
                  >
                    Nota <ExternalLink size={10} />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
