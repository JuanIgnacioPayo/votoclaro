import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  ListTodo,
  Radio,
  Server,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useModalBackClose } from '../lib/useModalBackClose';

const SCHEDULED_VPS_JOBS = [
  {
    id: 'assistant-service',
    name: 'Asistente y revisiones automáticas',
    schedule: '24/7 continuo (systemd)',
    detail: 'Evalúa solicitudes de revisión buscando fuentes en NotebookLM ($0) y escucha órdenes.',
    cost: '$0',
  },
  {
    id: 'presidential-factcheck',
    name: 'Monitor rápido de dichos del Presidente (/chequeos)',
    schedule: 'Cada 3 horas (8 corridas/día)',
    detail: 'Detecta entrevistas y discursos nuevos del Presidente, audita con fuentes primarias y publica en vivo en Firestore.',
    cost: '$0',
  },
  {
    id: 'daily-research',
    name: 'Investigación profunda proactiva',
    schedule: 'Cada 4 horas (6 corridas/día)',
    detail: 'Suma hasta 6 fuentes verificables por corrida en los cuadernos de los 18 dirigentes.',
    cost: '$0',
  },
  {
    id: 'social-sync',
    name: 'Sincronización de videos y métricas',
    schedule: 'Cada hora (minuto 00)',
    detail: 'Actualiza vistas y nuevos videos publicados desde YouTube/redes.',
    cost: '$0',
  },
  {
    id: 'blindspot-weekly',
    name: 'Actualización de Punto Ciego',
    schedule: 'Lunes y jueves · 08:30 ART',
    detail: 'Releva contrastes de cobertura mediática y datos oficiales.',
    cost: '$0',
  },
  {
    id: 'historical-figures',
    name: 'Mapa de Personajes Históricos (/historia)',
    schedule: 'Todos los días · 01:30 ART',
    detail: 'Agrega hasta 10 figuras históricas por noche vía NotebookLM sin consumir API paga.',
    cost: '$0',
  },
  {
    id: 'rioplatense-audio',
    name: 'Motor Adversarial + Podcasts Rioplatenses 50/50 (es-AR)',
    schedule: 'Todos los días · 02:30 ART (3 por tanda)',
    detail: 'Releva críticas del espectro opositor → audita en NotebookLM y prioriza (1–10) → graba debate 50/50 en acento argentino.',
    cost: '$0',
  },
];

function parseTimestampMs(ts) {
  if (!ts) return 0;
  if (typeof ts?.toMillis === 'function') return ts.toMillis();
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return Number(ts) || 0;
}

function formatRelativeSeconds(ts) {
  const ms = parseTimestampMs(ts);
  if (!ms) return 'sin reporte';
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 60) return `hace ${diffSec}s`;
  if (diffSec < 3600) return `hace ${Math.floor(diffSec / 60)} min`;
  return `hace ${Math.floor(diffSec / 3600)} h`;
}

export default function AdminQueueDrawer() {
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [heartbeat, setHeartbeat] = useState(null);
  const [pendingRevisions, setPendingRevisions] = useState([]);
  const [pendingInbox, setPendingInbox] = useState([]);

  useModalBackClose(open, () => setOpen(false));

  // Solo suscribe listeners en vivo si el usuario autenticado es administrador
  useEffect(() => {
    if (!isAdmin || !db) return undefined;

    const unsubHb = onSnapshot(
      doc(db, 'pipeline_state', 'assistant_worker'),
      (snap) => {
        setHeartbeat(snap.exists() ? snap.data() : null);
      },
      () => {},
    );

    const qRev = query(
      collection(db, 'revision_requests'),
      where('status', 'in', ['pending_ai', 'needs_human_review']),
      limit(20),
    );
    const unsubRev = onSnapshot(
      qRev,
      (snap) => {
        setPendingRevisions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {},
    );

    const qInbox = query(
      collection(db, 'editorial_inbox'),
      where('status', 'in', ['pending', 'processing']),
      limit(20),
    );
    const unsubInbox = onSnapshot(
      qInbox,
      (snap) => {
        setPendingInbox(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {},
    );

    return () => {
      unsubHb();
      unsubRev();
      unsubInbox();
    };
  }, [isAdmin]);

  if (!isAdmin) return null;

  const totalActive = pendingRevisions.length + pendingInbox.length;
  const hbRaw = heartbeat?.lastSeenAt || heartbeat?.updatedAt;
  const hbMs = parseTimestampMs(hbRaw);
  const isWorkerOnline = heartbeat?.status === 'online' && hbMs > 0 && Date.now() - hbMs < 180_000;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-200 transition hover:border-emerald-300/60 hover:bg-emerald-500/25 hover:text-white sm:text-xs"
        title="Ver cola activa y tareas programadas (solo admin)"
        aria-label="Ver cola de tareas"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            isWorkerOnline ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
          }`}
        />
        <ListTodo size={13} />
        <span className="hidden sm:inline">Cola</span>
        {totalActive > 0 && (
          <span className="rounded-full bg-emerald-400 px-1.5 py-0.2 text-[10px] font-black text-ink-950">
            {totalActive}
          </span>
        )}
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Cola de tareas y automatizaciones"
          >
            <div
              className="dark-scroll flex h-full w-full max-w-md flex-col border-l border-white/10 bg-ink-950 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera del drawer */}
              <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-brand-300" />
                  <div>
                    <h2 className="text-sm font-extrabold text-white">
                      Cola y tareas programadas
                    </h2>
                    <p className="text-[10px] font-semibold text-white/50">
                      Vista rápida de administrador (sin entrar a Estudio)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar panel"
                  className="grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/15 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Contenido scrolleable */}
              <div className="dark-scroll flex-1 space-y-5 overflow-y-auto p-4">
                {/* 1. Estado del worker VPS */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/70">
                      <Server size={13} className="text-brand-300" /> VPS 24/7
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                        isWorkerOnline
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                      }`}
                    >
                      <Radio size={10} /> {isWorkerOnline ? 'Activo' : 'En espera / Sin señal'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-white/65">
                    Último latido: <strong className="text-white">{formatRelativeSeconds(hbRaw)}</strong>
                    {heartbeat?.hostname || heartbeat?.host ? ` · ${heartbeat.hostname || heartbeat.host}` : ''}
                    {heartbeat?.notebooklmReady ? ' · NotebookLM OK' : ''}
                  </p>
                </section>

                {/* 2. Cola en vivo (Firestore) */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-300">
                      En cola ahora ({totalActive})
                    </h3>
                  </div>

                  {totalActive === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.05] px-3 py-2.5 text-xs text-emerald-200">
                      <CheckCircle2 size={14} className="shrink-0" />
                      <span>Sin pendientes en cola: revisiones y bandeja editorial al día.</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {pendingRevisions.map((r) => (
                        <div
                          key={r.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            r.requestedByAdmin
                              ? 'border-violet-400/35 bg-violet-500/[0.08]'
                              : 'border-amber-400/25 bg-amber-500/[0.06]'
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between gap-1.5">
                            <span
                              className={`rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                                r.requestedByAdmin
                                  ? 'border-violet-400/45 bg-violet-500/20 text-violet-200'
                                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                              }`}
                            >
                              {r.requestedByAdmin ? 'Admin' : 'Lector externo'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-white">
                              Revisión · {r.politicianName || r.politicianId || 'General'}
                            </span>
                            <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 text-[9px] font-extrabold uppercase text-amber-100">
                              {r.status === 'pending_ai' ? 'Analizando NLM' : 'Revisión humana'}
                            </span>
                          </div>
                          {r.claimTitle && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-white/70">{r.claimTitle}</p>
                          )}
                        </div>
                      ))}

                      {pendingInbox.map((it) => (
                        <div
                          key={it.id}
                          className="rounded-xl border border-brand-400/25 bg-brand-400/[0.06] p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-extrabold text-white">
                              Fuente · {it.title || it.url || 'Enlace en cola'}
                            </span>
                            <span className="shrink-0 rounded-full border border-brand-400/40 bg-brand-400/20 px-2 py-0.5 text-[9px] font-extrabold uppercase text-brand-100">
                              {it.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 3. Tareas programadas en la VPS */}
                <section className="space-y-2.5">
                  <h3 className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/65">
                    <CalendarClock size={13} className="text-brand-300" /> Programado en la VPS
                  </h3>

                  <div className="space-y-2">
                    {SCHEDULED_VPS_JOBS.map((job) => (
                      <div
                        key={job.id}
                        className="rounded-xl border border-white/[0.08] bg-black/30 p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-extrabold text-white">{job.name}</p>
                          <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-200">
                            {job.cost}
                          </span>
                        </div>
                        <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-brand-300">
                          <Clock size={10} /> {job.schedule}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-white/65">{job.detail}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Pie del drawer */}
              <div className="border-t border-white/[0.08] p-3.5">
                <Link
                  to="/estudio"
                  onClick={() => setOpen(false)}
                  className="btn-primary flex w-full items-center justify-center gap-1.5 py-2 text-xs"
                >
                  Abrir panel de Estudio completo <ExternalLink size={13} />
                </Link>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
