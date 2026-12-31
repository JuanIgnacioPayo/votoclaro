import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  addDoc,
  collection,
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { CheckCircle2, Flag, Info, Loader2, Send, ThumbsUp, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useModalBackClose } from '../lib/useModalBackClose';

const LIKED_STORAGE_KEY = 'vc_liked_claims_v1';

function readLikedMap() {
  try {
    return JSON.parse(localStorage.getItem(LIKED_STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function writeLikedMap(map) {
  try {
    localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function makeItemId(politicianId, kind, title) {
  const raw = `${politicianId || 'gen'}__${kind || 'item'}__${String(title || '').toLowerCase()}`;
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  return slug || 'item';
}

/**
 * Barra compacta al pie de cada tarjeta de análisis (Falacia, Eje o Crítica):
 * - Botón "Me gusta" con contador en vivo en Firestore (`claim_feedback/{itemId}`).
 * - Botón "Solicitar revisión" con modal que envía el argumento al filtro IA 24/7
 *   y muestra el veredicto en tiempo real (`revision_requests/{docId}`).
 */
export default function ClaimFeedbackBar({
  politicianId = '',
  politicianName = '',
  kind = 'falacia',
  claimTitle = '',
  claimText = '',
}) {
  const { isAdmin } = useAuth();
  const itemId = makeItemId(politicianId, kind, claimTitle);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(() => Boolean(readLikedMap()[itemId]));
  const [liking, setLiking] = useState(false);

  const [open, setOpen] = useState(false);
  const [argument, setArgument] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [requestId, setRequestId] = useState('');
  const [requestState, setRequestState] = useState(null);

  useModalBackClose(open, () => setOpen(false));

  // Bloquear scroll del fondo mientras el modal está abierto
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Escuchar contador de "Me gusta" en vivo
  useEffect(() => {
    if (!db || !itemId) return undefined;
    const unsub = onSnapshot(
      doc(db, 'claim_feedback', itemId),
      (snap) => {
        if (snap.exists()) {
          const val = Number(snap.data()?.likes ?? 0);
          setLikes(Number.isFinite(val) && val >= 0 ? val : 0);
        } else {
          setLikes(0);
        }
      },
      () => {},
    );
    return () => unsub();
  }, [itemId]);

  // Escuchar en tiempo real el veredicto de la IA para la solicitud recién enviada
  useEffect(() => {
    if (!db || !requestId) return undefined;
    const unsub = onSnapshot(
      doc(db, 'revision_requests', requestId),
      (snap) => {
        if (snap.exists()) {
          setRequestState(snap.data());
        }
      },
      () => {},
    );
    return () => unsub();
  }, [requestId]);

  const toggleLike = async () => {
    if (!db || liking) return;
    setLiking(true);
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikes((n) => Math.max(0, n + (nextLiked ? 1 : -1)));
    const map = readLikedMap();
    if (nextLiked) map[itemId] = 1;
    else delete map[itemId];
    writeLikedMap(map);

    try {
      await setDoc(
        doc(db, 'claim_feedback', itemId),
        { likes: increment(nextLiked ? 1 : -1) },
        { merge: true },
      );
    } catch {
      // Revertir si falló la escritura
      setLiked(!nextLiked);
      setLikes((n) => Math.max(0, n + (nextLiked ? -1 : 1)));
    } finally {
      setLiking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const arg = argument.trim();
    const src = sourceUrl.trim();
    if (arg.length < 15) {
      setErrorMsg('Escribí un argumento concreto de al menos 15 caracteres para que podamos analizarlo.');
      return;
    }
    if (src && !/^https?:\/\/.+/i.test(src)) {
      setErrorMsg('Si incluís un enlace de fuente, debe empezar con https:// o http://');
      return;
    }
    if (!db) {
      setErrorMsg('No se pudo conectar con la base de datos.');
      return;
    }
    setSubmitting(true);
    try {
      const ref = await addDoc(collection(db, 'revision_requests'), {
        politicianId: String(politicianId || 'general').slice(0, 120),
        politicianName: String(politicianName || politicianId || '').slice(0, 120),
        itemId,
        kind: String(kind || 'falacia').slice(0, 40),
        claimTitle: String(claimTitle || 'Análisis').slice(0, 240),
        claimText: String(claimText || '').slice(0, 1500),
        argument: arg.slice(0, 2000),
        sourceUrl: src.slice(0, 500),
        status: 'pending_ai',
        requestedByAdmin: Boolean(isAdmin),
        createdAt: serverTimestamp(),
      });
      setRequestId(ref.id);
      setRequestState({ status: 'pending_ai' });
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo enviar la solicitud. Intentá nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstantRevision = async () => {
    if (submitting || requestId) return;
    setErrorMsg('');
    if (!db) {
      setErrorMsg('No se pudo conectar con la base de datos.');
      return;
    }
    setSubmitting(true);
    setRequestState({ status: 'pending_ai' });
    try {
      const ref = await addDoc(collection(db, 'revision_requests'), {
        politicianId: String(politicianId || 'general').slice(0, 120),
        politicianName: String(politicianName || politicianId || '').slice(0, 120),
        itemId,
        kind: String(kind || 'falacia').slice(0, 40),
        claimTitle: String(claimTitle || 'Análisis').slice(0, 240),
        claimText: String(claimText || '').slice(0, 1500),
        argument: isAdmin
          ? 'Solicitud automática de verificación enviada con un clic por el administrador.'
          : 'Solicitud automática de verificación de fuente y exactitud enviada con un clic por un lector.',
        sourceUrl: '',
        status: 'pending_ai',
        requestedByAdmin: Boolean(isAdmin),
        createdAt: serverTimestamp(),
      });
      setRequestId(ref.id);
    } catch (err) {
      setRequestState(null);
      setErrorMsg(err?.message || 'No se pudo enviar la solicitud. Intentá nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetModal = () => {
    setOpen(false);
    setErrorMsg('');
  };

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
        <button
          type="button"
          onClick={toggleLike}
          disabled={liking}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
            liked
              ? 'border-brand-400/45 bg-brand-400/15 text-brand-200'
              : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white'
          }`}
          aria-pressed={liked}
          title="Me gusta este análisis"
        >
          <ThumbsUp size={12} className={liked ? 'fill-current text-brand-300' : ''} />
          <span>Me gusta</span>
          {likes > 0 && <span className="tabular-nums opacity-85">{likes}</span>}
        </button>

        <button
          type="button"
          onClick={handleInstantRevision}
          disabled={submitting || Boolean(requestId)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
            requestId || submitting
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
              : 'border-white/10 bg-white/[0.03] text-white/55 hover:border-amber-400/35 hover:bg-amber-400/10 hover:text-amber-200'
          }`}
          title="Enviar esta afirmación a revisión automática con un clic"
        >
          {submitting ? <Loader2 size={11} className="animate-spin" /> : <Flag size={11} />}
          <span>{requestId || submitting ? 'Revisión solicitada' : 'Solicitar revisión'}</span>
        </button>
      </div>

      {/* Cartel automático inline al solicitar revisión */}
      {requestState && (
        <div
          role="status"
          className={`mt-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${
            requestState.status === 'needs_human_review'
              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
              : requestState.status === 'rejected_by_ai'
                ? 'border-white/15 bg-white/[0.05] text-white/80'
                : 'border-amber-400/35 bg-amber-400/10 text-amber-100'
          }`}
        >
          {requestState.status === 'pending_ai' ? (
            <Loader2 size={13} className="mt-0.5 shrink-0 animate-spin text-amber-300" />
          ) : (
            <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-300" />
          )}
          <div className="min-w-0 flex-1">
            {requestState.status === 'pending_ai' && (
              <p>
                <strong className="font-bold text-amber-200">Se está analizando esta afirmación.</strong> Nuestro sistema automático ya está contrastando el dato con las fuentes del cuaderno; si detecta un error, pasa a revisión editorial humana.
              </p>
            )}
            {requestState.status === 'needs_human_review' && (
              <p>
                <strong className="font-bold text-emerald-200">En revisión humana:</strong> el filtro automático detectó un punto a verificar y notificó al equipo editorial.
                {requestState.aiReason ? ` ${requestState.aiReason}` : ''}
              </p>
            )}
            {(requestState.status === 'rejected_ai' || requestState.status === 'rejected_by_ai') && (
              <p>
                <strong className="font-bold text-white">Verificado:</strong>{' '}
                {requestState.aiReason || 'El dato coincide con las fuentes oficiales registradas en el archivo.'}
              </p>
            )}
          </div>
        </div>
      )}

      {errorMsg && !open && (
        <p className="mt-1.5 text-[11px] text-rose-300">{errorMsg}</p>
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:p-6"
            onClick={resetModal}
            role="dialog"
            aria-modal="true"
            aria-label="Solicitar revisión de análisis"
          >
            <div
              className="my-auto flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/12 bg-ink-950 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">Solicitar revisión</p>
                  <p className="truncate text-[11px] text-white/50">
                    {politicianName ? `${politicianName} · ` : ''}
                    {claimTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetModal}
                  aria-label="Cerrar"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/15 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
                {requestId && requestState ? (
                  <div className="space-y-4">
                    {requestState.status === 'pending_ai' && (
                      <div className="rounded-xl border border-brand-400/25 bg-brand-400/10 p-4 text-xs text-brand-100">
                        <div className="flex items-center gap-2 font-bold text-brand-200">
                          <Loader2 size={15} className="animate-spin" />
                          Analizando tu argumento automáticamente…
                        </div>
                        <p className="mt-1.5 leading-relaxed text-white/75">
                          Nuestra IA verificadora está contrastando tu planteo contra el expediente oficial del dirigente.
                          Si el argumento es válido, pasará automáticamente a revisión humana.
                        </p>
                      </div>
                    )}

                    {requestState.status === 'needs_human_review' && (
                      <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-xs">
                        <div className="flex items-center gap-2 font-bold text-emerald-200">
                          <CheckCircle2 size={16} />
                          Argumento válido · Enviado a revisión humana
                        </div>
                        <p className="mt-1.5 leading-relaxed text-emerald-100/90">
                          Tu argumento superó el filtro técnico inicial. Esta afirmación será revisada por un editor humano
                          y, si corresponde, actualizaremos la ficha pública.
                        </p>
                        {requestState.aiReason && (
                          <p className="mt-2 rounded-lg bg-black/30 p-2.5 text-[11px] text-white/75">
                            <strong>Filtro automático:</strong> {requestState.aiReason}
                          </p>
                        )}
                      </div>
                    )}

                    {requestState.status === 'rejected_ai' && (
                      <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-xs">
                        <div className="flex items-center gap-2 font-bold text-amber-200">
                          <Info size={16} />
                          Verificación original sostenida por el filtro automático
                        </div>
                        <p className="mt-1.5 leading-relaxed text-white/80">
                          {requestState.aiReason ||
                            'Con las fuentes oficiales disponibles, el argumento no alcanzó para invalidar el dato publicado.'}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRequestId('');
                          setRequestState(null);
                          setArgument('');
                          setSourceUrl('');
                        }}
                        className="btn-ghost py-2 text-xs"
                      >
                        Enviar otro argumento
                      </button>
                      <button type="button" onClick={resetModal} className="btn-primary py-2 text-xs">
                        Entendido
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    <p className="text-xs leading-relaxed text-white/70">
                      Si encontrás un error, un dato desactualizado o un matiz que falta, escribí tu argumento. Primero lo
                      evalúa automáticamente nuestra IA y, si tiene sustento verificable, pasa a <strong>revisión humana</strong>.
                    </p>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-white/75">
                        Tu argumento o corrección *
                      </label>
                      <textarea
                        rows={4}
                        value={argument}
                        onChange={(e) => setArgument(e.target.value)}
                        placeholder="Explicá con claridad qué dato considerás incorrecto o incompleto y por qué…"
                        className="input w-full resize-y text-xs"
                        required
                        minLength={15}
                        maxLength={2000}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-white/75">
                        Link de fuente oficial o nota (opcional)
                      </label>
                      <input
                        type="url"
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                        placeholder="https://..."
                        className="input w-full text-xs"
                      />
                    </div>

                    {errorMsg && (
                      <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                        {errorMsg}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button type="button" onClick={resetModal} className="btn-ghost py-2 text-xs">
                        Cancelar
                      </button>
                      <button type="submit" disabled={submitting} className="btn-primary py-2 text-xs">
                        {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
                        Enviar a análisis
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
