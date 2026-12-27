import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { db } from '../../lib/firebase';

const NOTEBOOK_URL = 'https://notebook.google.com/notebook/de2307a9-810d-48ec-8321-dc572bc736e3';

const STATUS_BADGE = {
  pending: { label: 'En cola VPS', cls: 'border-amber-400/30 bg-amber-400/10 text-amber-200', icon: Clock },
  processing: { label: 'Analizando…', cls: 'border-brand-400/35 bg-brand-400/15 text-brand-200', icon: Loader2, spin: true },
  processed: { label: 'En NotebookLM', cls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200', icon: CheckCircle2 },
  error: { label: 'Error', cls: 'border-rose-500/35 bg-rose-500/15 text-rose-200', icon: XCircle },
};

/**
 * Buzón editorial privado ("Vistos por Juan") en /estudio:
 * permite pegar links de videos de YouTube o notas para que el VPS los sume automáticamente
 * al cuaderno de NotebookLM y sugiera cómo contrastarlos con datos oficiales ($0).
 */
export default function EditorialInboxCard() {
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!db) return undefined;
    const q = query(collection(db, 'editorial_inbox'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })).slice(0, 15)),
      () => {},
    );
    return () => unsub();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setErr('');
    const cleanUrl = url.trim();
    if (!/^https?:\/\/.+/i.test(cleanUrl)) {
      setErr('Pegá un link válido que empiece con https:// (YouTube, nota o documento).');
      return;
    }
    if (!db) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'editorial_inbox'), {
        url: cleanUrl.slice(0, 500),
        note: note.trim().slice(0, 400),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setUrl('');
      setNote('');
    } catch (ex) {
      setErr(ex?.message || 'No se pudo guardar el link.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'editorial_inbox', id));
    } catch {
      // ignore
    }
  };

  return (
    <section className="card border-brand-400/25 bg-gradient-to-br from-brand-400/[0.06] via-white/[0.02] to-transparent p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
            <BookOpen size={17} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">Buzón editorial · Vistos por Juan</h2>
            <p className="text-xs text-white/55">
              Pegá links de videos de YouTube o notas: el VPS los suma automático a NotebookLM y los contrasta con datos oficiales ($0).
            </p>
          </div>
        </div>
        <a
          href={NOTEBOOK_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-bold text-white/80 hover:border-brand-400/45 hover:text-white"
        >
          Abrir cuaderno <ExternalLink size={12} />
        </a>
      </div>

      <form onSubmit={handleAdd} className="mt-4 space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... o link de nota"
            className="input flex-1 text-xs sm:text-sm"
            aria-label="Link de video o nota"
          />
          <button type="submit" disabled={saving || !url.trim()} className="btn-primary shrink-0 px-5 text-xs">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Sumar a Vistos por Juan
          </button>
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Nota opcional (ej.: fijate lo que dice sobre reservas o jubilaciones)"
          className="input w-full py-2 text-xs"
          aria-label="Nota editorial opcional"
        />
        {err && <p className="text-xs text-rose-300">{err}</p>}
      </form>

      {items.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-white/[0.07] pt-3">
          {items.map((it) => {
            const st = STATUS_BADGE[it.status] || STATUS_BADGE.pending;
            const Icon = st.icon;
            return (
              <li
                key={it.id}
                className="rounded-xl border border-white/[0.07] bg-black/30 p-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <a
                      href={it.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex max-w-full items-center gap-1 truncate font-bold text-brand-300 hover:underline"
                    >
                      <span className="truncate">{it.url}</span>
                      <ExternalLink size={11} className="shrink-0" />
                    </a>
                    {it.note && <p className="mt-0.5 text-[11px] text-white/60">Nota: {it.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>
                      <Icon size={11} className={st.spin ? 'animate-spin' : ''} />
                      {st.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(it.id)}
                      aria-label="Eliminar link"
                      className="rounded-lg p-1 text-white/35 hover:bg-white/10 hover:text-rose-300"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                {it.aiSummary && (
                  <div className="mt-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.05] p-2.5 text-[11px] leading-relaxed text-white/80">
                    {it.suggestedTarget && (
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        Destino sugerido: {it.suggestedTarget}
                      </p>
                    )}
                    <p>{it.aiSummary}</p>
                  </div>
                )}
                {it.errorMessage && (
                  <p className="mt-1.5 text-[11px] text-rose-300">{it.errorMessage}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
