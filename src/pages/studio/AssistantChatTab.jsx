import { useEffect, useMemo, useRef, useState } from 'react';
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
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { db } from '../../lib/firebase';

const QUICK_PROMPTS = [
  'Listá mis cuadernos de NotebookLM',
  'Mostrame qué candidatos están publicados en A Quién Voto',
  'Creá un cuaderno en NotebookLM para un nuevo candidato',
  'Resumime las fuentes del cuaderno de César Biondini',
];

function isWorkerOnline(worker) {
  if (!worker || worker.status !== 'online' || !worker.lastSeenAt) return false;
  const diffMs = Date.now() - Date.parse(worker.lastSeenAt);
  return Number.isFinite(diffMs) && diffMs < 65_000;
}

function formatElapsed(createdAt) {
  const ms =
    typeof createdAt?.toMillis === 'function'
      ? createdAt.toMillis()
      : createdAt
        ? Date.parse(createdAt)
        : NaN;
  if (!Number.isFinite(ms)) return '0:00';
  const secs = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function LiveProgressCard({ message, online }) {
  const rawSteps = Array.isArray(message?.progress?.steps) ? message.progress.steps : [];
  const steps =
    rawSteps.length > 0
      ? rawSteps
      : [
          { title: 'Pedido recibido en cola', detail: 'Guardado en Firestore', status: 'done' },
          {
            title: online ? 'Tomando tarea desde tu PC' : 'Esperando que enciendas el agente local',
            detail: online ? 'Iniciando Gemini + NotebookLM' : 'Corré npm run assistant en tu PC',
            status: 'in_progress',
          },
        ];

  const doneCount = steps.filter((s) => s.status === 'done' || s.status === 'error').length;
  const pct = Math.max(12, Math.min(95, Math.round((doneCount / Math.max(1, steps.length)) * 100)));
  const currentLabel = message?.progress?.currentStep || (online ? 'Ejecutando pasos…' : 'En cola…');

  return (
    <div className="flex justify-start gap-2.5">
      <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-400/15 text-brand-300">
        <Bot size={15} />
      </div>
      <div className="w-full max-w-[85%] space-y-3 rounded-2xl border border-brand-400/25 bg-white/[0.04] p-3.5 sm:max-w-[75%]">
        {/* Cabecera de progreso + reloj en vivo */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-white">{currentLabel}</p>
            <p className="text-[11px] text-white/45">
              {doneCount} de {steps.length} {steps.length === 1 ? 'paso' : 'pasos'} completados
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[11px] text-brand-300">
            {formatElapsed(message?.createdAt)}
          </span>
        </div>

        {/* Barra de progreso */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-400 to-violet-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Checklist de objetivos/subtareas */}
        <ul className="space-y-2">
          {steps.map((st, idx) => (
            <li key={`${st.title}-${idx}`} className="flex items-start gap-2 text-xs">
              <span className="mt-0.5 shrink-0">
                {st.status === 'done' && <CheckCircle2 size={14} className="text-emerald-400" />}
                {st.status === 'in_progress' && <Loader2 size={14} className="animate-spin text-brand-300" />}
                {st.status === 'error' && <AlertCircle size={14} className="text-rose-400" />}
                {st.status === 'pending' && <Clock size={14} className="text-white/35" />}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`font-semibold leading-snug ${
                    st.status === 'in_progress'
                      ? 'text-white'
                      : st.status === 'done'
                        ? 'text-white/60'
                        : st.status === 'error'
                          ? 'text-rose-200'
                          : 'text-white/45'
                  }`}
                >
                  {st.title}
                </p>
                {st.detail && (
                  <p className="truncate text-[11px] text-white/45">{st.detail}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function AssistantChatTab({ user }) {
  const [messages, setMessages] = useState([]);
  const [worker, setWorker] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [, setTick] = useState(0);
  const listRef = useRef(null);

  // Refrescar estado online/offline y el cronómetro de subtareas activas cada segundo si hay algo ejecutándose
  const hasActive = messages.some((m) => m.role === 'user' && (m.status === 'pending' || m.status === 'processing'));
  useEffect(() => {
    const intervalMs = hasActive ? 1000 : 15_000;
    const id = window.setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [hasActive]);

  useEffect(() => {
    if (!db) return undefined;
    const q = query(collection(db, 'assistant_messages'), orderBy('createdAt', 'asc'));
    const unsubMsgs = onSnapshot(
      q,
      (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err?.message ?? 'No se pudo leer el chat.'),
    );
    const unsubWorker = onSnapshot(
      doc(db, 'pipeline_state', 'assistant_worker'),
      (snap) => setWorker(snap.exists() ? snap.data() : null),
      () => {},
    );
    return () => {
      unsubMsgs();
      unsubWorker();
    };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const online = isWorkerOnline(worker);
  const repliedIds = useMemo(
    () => new Set(messages.filter((m) => m.role === 'assistant' && m.replyTo).map((m) => m.replyTo)),
    [messages],
  );
  const hasPending = useMemo(
    () =>
      messages.some(
        (m) =>
          m.role === 'user' &&
          !repliedIds.has(m.id) &&
          (m.status === 'pending' || m.status === 'processing'),
      ),
    [messages, repliedIds],
  );

  const sendMessage = async (textOverride) => {
    const text = String(textOverride ?? input).trim();
    if (!text || !db || sending) return;
    setSending(true);
    setError(null);
    try {
      await addDoc(collection(db, 'assistant_messages'), {
        role: 'user',
        text: text.slice(0, 4000),
        status: 'pending',
        authorUid: user?.uid ?? '',
        createdAt: serverTimestamp(),
      });
      if (!textOverride) setInput('');
    } catch (err) {
      setError(err?.message ?? 'No se pudo enviar el mensaje.');
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    if (!db || messages.length === 0) return;
    if (!window.confirm('¿Vaciar el historial de este chat?')) return;
    try {
      await Promise.all(messages.map((m) => deleteDoc(doc(db, 'assistant_messages', m.id))));
    } catch (err) {
      setError(err?.message ?? 'No se pudo limpiar el historial.');
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <section className="card flex h-[min(74dvh,680px)] flex-col overflow-hidden">
      {/* Cabecera del chat + estado del worker local */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
            <Bot size={18} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white">Asistente Gemini + NotebookLM</h2>
            <p className="text-[11px] text-white/50">
              Chateá para gestionar cuadernos de NotebookLM y candidatos de A Quién Voto.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
              online
                ? 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
                : 'border-amber-400/35 bg-amber-400/15 text-amber-200'
            }`}
          >
            {online ? <Wifi size={12} /> : <WifiOff size={12} />}
            {online ? 'Agente PC conectado' : 'Modo cola (PC desconectada)'}
          </span>

          {online && worker?.notebooklmReady && (
            <span className="hidden items-center gap-1 rounded-full border border-violet-400/35 bg-violet-400/15 px-2.5 py-1 text-[11px] font-bold text-violet-200 sm:inline-flex">
              <BookOpen size={11} /> NotebookLM listo
            </span>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              title="Limpiar chat"
              className="rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-rose-300"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Aviso útil cuando el worker local no está corriendo */}
      {!online && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 bg-amber-400/[0.06] px-4 py-2 text-[11px] text-amber-200/90 sm:px-5">
          <span className="inline-flex items-center gap-1.5">
            <Terminal size={13} className="shrink-0" />
            Podés escribir igual (queda en cola). Para respuestas al instante, corré en tu PC:{' '}
            <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-100">npm run assistant</code>
          </span>
        </div>
      )}

      {/* Mensajes */}
      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-400/15 text-brand-300">
              <Sparkles size={22} />
            </div>
            <p className="mt-3 text-base font-bold text-white">¿Qué querés hacer en NotebookLM o A Quién Voto?</p>
            <p className="mt-1 text-xs text-white/50">
              Podés crear cuadernos, sumar links de YouTube, hacer preguntas a tus fuentes o importar un análisis directo a la web.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left text-xs font-medium text-white/80 transition hover:border-brand-400/40 hover:bg-brand-400/10 hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === 'user';
            const actions = Array.isArray(m.actions) ? m.actions : [];
            const isRunning =
              isUser && !repliedIds.has(m.id) && (m.status === 'pending' || m.status === 'processing');
            return (
              <div key={m.id} className="space-y-3">
                <div className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-400/15 text-brand-300">
                      <Bot size={15} />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] space-y-2 rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                      isUser
                        ? 'border-brand-400/30 bg-brand-400/15 text-white'
                        : m.status === 'error'
                          ? 'border-rose-400/30 bg-rose-500/10 text-rose-100'
                          : 'border-white/10 bg-white/[0.04] text-white/90'
                    }`}
                  >
                    {actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-2">
                        {actions.map((act, i) => (
                          <span
                            key={`${act.tool}-${i}`}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              act.ok === '0'
                                ? 'border-rose-400/30 bg-rose-500/15 text-rose-200'
                                : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                            }`}
                          >
                            {act.ok === '0' ? <AlertCircle size={10} /> : <CheckCircle2 size={10} />}
                            {act.tool}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words">{m.text}</p>

                    {isUser && m.status === 'error' && !repliedIds.has(m.id) && (
                      <div className="flex items-center justify-end gap-1 text-[10px] font-semibold text-rose-300">
                        <AlertCircle size={11} /> Error
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-white/75">
                      <User size={14} />
                    </div>
                  )}
                </div>

                {isRunning && <LiveProgressCard message={m} online={online} />}
              </div>
            );
          })
        )}
      </div>

      {error && (
        <p className="border-t border-rose-400/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">{error}</p>
      )}

      {/* Input inferior */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-end gap-2 border-t border-white/[0.08] bg-black/25 p-3 sm:px-4"
      >
        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Pedile a Gemini que haga algo en NotebookLM o A Quién Voto…"
          className="input max-h-32 min-h-[42px] flex-1 resize-none py-2.5 text-sm"
          aria-label="Mensaje para el asistente"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="btn-primary h-[42px] shrink-0 px-4"
          aria-label="Enviar mensaje"
        >
          {sending || hasPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          <span className="hidden sm:inline">Enviar</span>
        </button>
      </form>
    </section>
  );
}
