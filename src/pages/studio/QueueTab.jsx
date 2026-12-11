import { useEffect, useMemo, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import {
  CalendarClock,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  CheckCheck,
} from 'lucide-react';
import { buildQueueMeta, subscribeQueue } from '../../lib/api';
import { PLATFORMS, QUEUE_STATUSES } from '../../../shared/publishMeta';
import { Field, Flash, useFlash } from './ui';

const STATUS_STYLE = {
  Pendiente: 'bg-amber-400/15 text-amber-200 border-amber-300/30',
  Programado: 'bg-sky-400/15 text-sky-200 border-sky-300/30',
  Publicado: 'bg-emerald-400/15 text-emerald-200 border-emerald-300/30',
  Error: 'bg-rose-500/15 text-rose-200 border-rose-300/30',
};

function toDate(ts) {
  if (!ts) return null;
  if (typeof ts?.toDate === 'function') return ts.toDate();
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toLocalInput(date) {
  if (!date) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function QueueItem({ item, statement, politician, attributes, actions, onFlash }) {
  const { updateQueueItem, deleteQueueItem } = actions;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: item.title, description: item.description, hashtags: (item.hashtags ?? []).join(' ') });
  const [when, setWhen] = useState(toLocalInput(toDate(item.scheduledAt) ?? new Date(Date.now() + 3600_000)));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDraft({ title: item.title, description: item.description, hashtags: (item.hashtags ?? []).join(' ') });
  }, [item.title, item.description, item.hashtags]);

  const run = async (fn, okText) => {
    setBusy(true);
    try {
      await fn();
      if (okText) onFlash(okText);
    } catch (err) {
      onFlash(err?.message ?? 'Error', 'error');
    } finally {
      setBusy(false);
    }
  };

  const hashtagsArr = draft.hashtags
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((h) => (h.startsWith('#') ? h : `#${h}`));

  const saveDraft = () =>
    run(() => {
      if (draft.title.length > 100) throw new Error('El título supera 100 caracteres');
      return updateQueueItem(item.id, { title: draft.title, description: draft.description, hashtags: hashtagsArr });
    }, 'Metadatos guardados');

  const regenerate = () =>
    run(async () => {
      if (!statement) throw new Error('El clip original ya no existe');
      const meta = buildQueueMeta({ statement, politician, attributes });
      await updateQueueItem(item.id, meta);
    }, 'Metadatos regenerados');

  const schedule = (date) =>
    run(
      () => updateQueueItem(item.id, { status: 'Programado', scheduledAt: Timestamp.fromDate(date), error: null }),
      'Programado',
    );

  const youtubeResult = item?.results?.youtube;
  const scheduled = toDate(item.scheduledAt);
  const published = toDate(item.publishedAt);
  const titleLen = draft.title?.length ?? 0;

  return (
    <li className="card overflow-hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-3 p-3 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_STYLE[item.status] ?? ''}`}>
              {item.status}
            </span>
            {(item.platforms ?? []).map((p) => (
              <span key={p} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">
                {PLATFORMS.find((x) => x.id === p)?.label ?? p}
              </span>
            ))}
            {item.videoType === 'youtube' && (
              <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-200/80">fuente YouTube</span>
            )}
          </div>
          <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-white">{item.title}</p>
          <p className="mt-0.5 text-[11px] text-white/45">
            {politician?.name ?? '—'}
            {scheduled && item.status === 'Programado' && ` · ${scheduled.toLocaleString('es-AR')}`}
            {published && item.status === 'Publicado' && ` · publicado ${published.toLocaleString('es-AR')}`}
          </p>
          {item.error && <p className="mt-1 text-[11px] text-rose-300">⚠ {item.error}</p>}
        </div>
        <ChevronDown size={18} className={`mt-1 shrink-0 text-white/40 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="animate-fade-up grid gap-4 border-t border-white/5 p-3.5 md:grid-cols-12 md:p-4">
          <div className="space-y-3 md:col-span-7">
            <Field label={`Título (${titleLen}/100)`}>
              <input
                className={`input ${titleLen > 100 ? 'border-rose-400' : ''}`}
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              />
            </Field>
            <Field label="Descripción">
              <textarea
                className="input min-h-40 resize-y font-mono text-xs"
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              />
            </Field>
            <Field label="Hashtags" hint="Debe incluir #Shorts para que YouTube lo clasifique como Short.">
              <input className="input" value={draft.hashtags} onChange={(e) => setDraft((d) => ({ ...d, hashtags: e.target.value }))} />
            </Field>

            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={saveDraft} className="btn-primary px-3 py-2 text-xs">
                Guardar
              </button>
              <button type="button" disabled={busy} onClick={regenerate} className="btn-ghost px-3 py-2 text-xs">
                <RefreshCw size={14} /> Regenerar
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${draft.title}\n\n${draft.description}`);
                    onFlash('Copiado al portapapeles');
                  } catch {
                    onFlash('No se pudo copiar', 'error');
                  }
                }}
                className="btn-ghost px-3 py-2 text-xs"
              >
                <Copy size={14} /> Copiar
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 md:col-span-5">
            <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
              <span className="label">Programación</span>
              <div className="flex gap-2">
                <input type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} />
                <button
                  type="button"
                  disabled={busy || !when}
                  onClick={() => schedule(new Date(when))}
                  className="btn-ghost shrink-0 px-3 text-xs"
                >
                  <CalendarClock size={14} /> Programar
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => schedule(new Date())} className="btn-ghost px-3 py-2 text-xs">
                  <Send size={14} /> Publicar en la próxima corrida
                </button>
                {item.status !== 'Pendiente' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => updateQueueItem(item.id, { status: 'Pendiente', scheduledAt: null, error: null }), 'Vuelto a Pendiente')}
                    className="btn-ghost px-3 py-2 text-xs"
                  >
                    <RotateCcw size={14} /> A pendiente
                  </button>
                )}
                {item.status !== 'Publicado' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(() => updateQueueItem(item.id, { status: 'Publicado', publishedAt: Timestamp.now(), error: null }), 'Marcado como publicado')
                    }
                    className="btn-ghost px-3 py-2 text-xs"
                  >
                    <CheckCheck size={14} /> Marcar publicado (manual)
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-[11px] text-white/40">
                El workflow de GitHub Actions corre cada hora y publica en YouTube los ítems “Programado” cuya fecha ya pasó.
              </p>
            </div>

            {youtubeResult?.videoId && (
              <a
                href={`https://youtube.com/shorts/${youtubeResult.videoId}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-300 underline"
              >
                <ExternalLink size={14} /> Ver en YouTube
              </a>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => window.confirm('¿Quitar de la cola?') && run(() => deleteQueueItem(item.id), 'Eliminado de la cola')}
                className="btn-danger px-3 py-2 text-xs"
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Quitar
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

export default function QueueTab({ data, actions, isLocalMode = false, onSwitchTab }) {
  const [fsItems, setFsItems] = useState(null);
  const [status, setStatus] = useState('Pendiente');
  const [error, setError] = useState('');
  const [flash, show] = useFlash();

  useEffect(() => {
    if (isLocalMode) return undefined;
    try {
      return subscribeQueue(setFsItems, (e) => setError(e?.message ?? String(e)));
    } catch (e) {
      setError(e?.message);
      return undefined;
    }
  }, [isLocalMode]);

  const items = isLocalMode ? data.queue ?? [] : fsItems;

  const counts = useMemo(() => {
    const c = {};
    (items ?? []).forEach((i) => (c[i.status] = (c[i.status] ?? 0) + 1));
    return c;
  }, [items]);

  const statuses = [...QUEUE_STATUSES, ...(counts.Error ? ['Error'] : [])];
  const visible = (items ?? []).filter((i) => i.status === status);

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-2">
        {QUEUE_STATUSES.map((s) => (
          <div key={s} className="card px-2 py-2.5 text-center">
            <p className="text-lg font-extrabold text-white">{counts[s] ?? 0}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-white/45">{s}</p>
          </div>
        ))}
      </div>

      <div className="no-scrollbar mb-3 flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
        {statuses.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              status === s ? 'bg-white text-ink-950' : 'text-white/60'
            }`}
          >
            {s} {counts[s] ? `(${counts[s]})` : ''}
          </button>
        ))}
      </div>

      {error && <p className="card mb-3 p-3 text-xs text-rose-300">{error}</p>}
      {items === null && !error && (
        <div className="grid place-items-center py-10">
          <Loader2 className="animate-spin text-white/40" />
        </div>
      )}

      <ul className="space-y-2">
        {visible.map((item) => {
          const statement = data.statements.find((s) => s.id === item.statementId);
          const politician = data.politicians.find((p) => p.id === item.politicianId);
          return (
            <QueueItem
              key={item.id}
              item={item}
              statement={statement}
              politician={politician}
              attributes={data.attributes}
              actions={actions}
              onFlash={show}
            />
          );
        })}
        {items !== null && visible.length === 0 && (
          <li className="card space-y-3 border-dashed py-8 text-center text-sm text-white/45">
            <p>No hay ítems “{status}”.</p>
            {status === 'Pendiente' && (
              <button type="button" onClick={() => onSwitchTab?.('clips')} className="btn-ghost px-3 py-1.5 text-xs">
                <Plus size={13} /> Cargar y encolar un clip
              </button>
            )}
          </li>
        )}
      </ul>
      <Flash flash={flash} />
    </div>
  );
}
