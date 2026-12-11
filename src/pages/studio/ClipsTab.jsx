import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Film, ListPlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { detectVideo, isSafeHttpUrl } from '../../lib/video';
import { PLATFORMS, formatDateEs } from '../../../shared/publishMeta';
import { CLIP_ANGLES, STANDARD_AXES } from '../../../shared/analysisSchema';
import { Field, Flash, MultiSelectChips, SectionTitle, useFlash } from './ui';

const EMPTY = {
  id: '',
  politicianId: '',
  attributeIds: [],
  axisId: '',
  angle: '',
  hook: '',
  startTime: '',
  endTime: '',
  videoUrl: '',
  quote: '',
  date: new Date().toISOString().slice(0, 10),
  sourceName: '',
  sourceUrl: '',
};

export default function ClipsTab({ data, actions, initialPoliticianId = '', initialAxisId = '', onSwitchTab }) {
  const { politicians, attributes, statements } = data;
  const { saveStatement, deleteStatement, enqueueStatement } = actions;
  const [form, setForm] = useState({
    ...EMPTY,
    politicianId: initialPoliticianId || '',
    axisId: initialAxisId || '',
  });
  const [enqueue, setEnqueue] = useState(true);
  const [platforms, setPlatforms] = useState(['youtube']);
  const [busy, setBusy] = useState(false);
  const [flash, show] = useFlash();

  useEffect(() => {
    setForm((f) => ({
      ...f,
      ...(initialPoliticianId ? { politicianId: initialPoliticianId } : {}),
      ...(initialAxisId ? { axisId: initialAxisId } : {}),
    }));
  }, [initialPoliticianId, initialAxisId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const video = detectVideo(form.videoUrl);
  const politician = politicians.find((p) => p.id === form.politicianId);

  // Atributos sugeridos: primero los asignados al perfil
  const attrOptions = [...attributes].sort((a, b) => {
    const pa = politician?.attributeIds?.includes(a.id) ? 0 : 1;
    const pb = politician?.attributeIds?.includes(b.id) ? 0 : 1;
    return pa - pb;
  });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.politicianId) return show('Elegí una figura política', 'error');
    if (!video.type) return show('La URL del video no es válida', 'error');
    if (!form.attributeIds.length) return show('Vinculá al menos un atributo', 'error');
    if (form.sourceUrl && !isSafeHttpUrl(form.sourceUrl)) return show('La URL de la fuente no es válida', 'error');
    setBusy(true);
    try {
      const id = await saveStatement(form);
      if (!form.id && enqueue && platforms.length) {
        await enqueueStatement({
          statement: { ...form, id, videoType: video.type },
          politician,
          attributes,
          platforms,
        });
      }
      show(form.id ? 'Clip actualizado' : enqueue ? 'Clip guardado y agregado a la cola' : 'Clip guardado');
      setForm({ ...EMPTY, politicianId: form.politicianId });
    } catch (err) {
      show(err?.message ?? 'Error al guardar', 'error');
    } finally {
      setBusy(false);
    }
    return null;
  };

  const onDelete = async (s) => {
    if (!window.confirm('¿Eliminar este clip y sus ítems de cola?')) return;
    try {
      await deleteStatement(s.id);
      show('Clip eliminado');
    } catch (err) {
      show(err?.message, 'error');
    }
  };

  const onEnqueue = async (s) => {
    try {
      await enqueueStatement({ statement: s, politician: politicians.find((p) => p.id === s.politicianId), attributes });
      show('Agregado a la cola (Pendiente)');
    } catch (err) {
      show(err?.message, 'error');
    }
  };

  if (!politicians.length) {
    return (
      <div className="card space-y-3 border-dashed p-5 text-center">
        <p className="text-sm font-bold text-white">Primero necesitás al menos un perfil</p>
        <p className="text-xs text-white/55">
          Creá el perfil del candidato manualmente o importalo directo desde NotebookLM.
        </p>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => onSwitchTab?.('notebooklm')} className="btn-primary w-full text-xs">
            <BookOpen size={14} /> Importar desde NotebookLM
          </button>
          <button type="button" onClick={() => onSwitchTab?.('perfiles')} className="btn-ghost w-full text-xs">
            <Plus size={14} /> Crear primer perfil
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <SectionTitle>{form.id ? 'Editar clip' : 'Nuevo clip'}</SectionTitle>
        <form onSubmit={onSubmit} className="card space-y-4 p-4 md:p-5">
        <Field label="Figura política">
          <select className="input" value={form.politicianId} onChange={set('politicianId')} required>
            <option value="">Elegí un perfil…</option>
            {politicians.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.party ? `(${p.party})` : ''}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="URL del video"
          hint="YouTube Shorts / YouTube o archivo MP4 público (https://…/clip.mp4). Para publicar en YouTube se requiere MP4."
        >
          <input className="input" type="url" placeholder="https://youtube.com/shorts/… o https://…/clip.mp4" value={form.videoUrl} onChange={set('videoUrl')} required />
          {form.videoUrl && (
            <span
              className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                video.type ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300'
              }`}
            >
              {video.type === 'youtube' ? `YouTube · ${video.youtubeId}` : video.type === 'mp4' ? 'Archivo MP4' : 'URL no reconocida'}
            </span>
          )}
        </Field>

        <Field label="Cita textual">
          <textarea className="input min-h-24 resize-y" maxLength={1000} placeholder="Transcripción literal de lo dicho en el clip" value={form.quote} onChange={set('quote')} required />
        </Field>

        <Field label="Gancho para Short (opcional)" hint="Se usa como título automático en YouTube Shorts (≤ 100 chars con #Shorts).">
          <input className="input" maxLength={95} placeholder="Ej.: Promete 0% tasas municipales por 2 años" value={form.hook} onChange={set('hook')} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Eje temático">
            <select className="input" value={form.axisId} onChange={set('axisId')}>
              <option value="">Sin eje…</option>
              {STANDARD_AXES.map((ax) => (
                <option key={ax.id} value={ax.id}>
                  {ax.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ángulo editorial">
            <select className="input" value={form.angle} onChange={set('angle')}>
              <option value="">Sin ángulo…</option>
              {CLIP_ANGLES.map((ang) => (
                <option key={ang} value={ang}>
                  {ang}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha">
            <input className="input" type="date" value={form.date} onChange={set('date')} required />
          </Field>
          <Field label="Fuente">
            <input className="input" placeholder="Medio / programa" value={form.sourceName} onChange={set('sourceName')} required />
          </Field>
        </div>
        <Field label="URL de la fuente original">
          <input className="input" type="url" placeholder="https://…" value={form.sourceUrl} onChange={set('sourceUrl')} />
        </Field>

        <Field label="Atributos que respalda este clip">
          <MultiSelectChips
            options={attrOptions}
            value={form.attributeIds}
            onChange={set('attributeIds')}
            emptyText="No hay atributos creados todavía."
          />
          {!attrOptions.length && (
            <button
              type="button"
              onClick={() => onSwitchTab?.('atributos')}
              className="btn-ghost mt-2 px-3 py-1.5 text-xs"
            >
              <Plus size={13} /> Crear atributos ahora
            </button>
          )}
        </Field>

        {!form.id && (
          <div className="rounded-xl border border-white/10 bg-black/20 p-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-white">
              <input type="checkbox" checked={enqueue} onChange={(e) => setEnqueue(e.target.checked)} className="h-4 w-4 accent-sky-400" />
              <ListPlus size={16} /> Agregar a la cola de publicación
            </label>
            {enqueue && (
              <div className="mt-3">
                <MultiSelectChips options={PLATFORMS.map((p) => ({ id: p.id, label: p.label }))} value={platforms} onChange={setPlatforms} />
                {video.type === 'youtube' && platforms.includes('youtube') && (
                  <p className="mt-2 text-[11px] text-amber-300/80">
                    Este clip ya es de YouTube: el publicador sólo sube MP4 propios. Quedará en cola para redes/manual.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="btn-primary flex-1">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            {form.id ? 'Guardar cambios' : 'Guardar clip'}
          </button>
          {form.id && (
            <button type="button" onClick={() => setForm(EMPTY)} className="btn-ghost">
              Cancelar
            </button>
          )}
        </div>
        </form>
      </div>

      <div className="lg:col-span-7">
        <SectionTitle>Clips cargados ({statements.length})</SectionTitle>
        <ul className="space-y-2.5">
        {statements.map((s) => {
          const p = politicians.find((x) => x.id === s.politicianId);
          return (
            <li key={s.id} className="card p-3">
              <div className="flex items-start gap-2">
                <Film size={16} className="mt-0.5 shrink-0 text-white/40" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white/80">
                    {p?.name ?? '—'} · <span className="font-normal text-white/45">{formatDateEs(s.date)}</span>
                  </p>
                  <p className="line-clamp-2 text-sm text-white">“{s.quote}”</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(s.attributeIds ?? []).map((id) => {
                      const a = attributes.find((x) => x.id === id);
                      return (
                        <span key={id} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">
                          {a?.label ?? id}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex justify-end gap-1.5">
                <button type="button" onClick={() => onEnqueue(s)} className="btn-ghost px-2.5 py-1.5 text-xs" title="Agregar a cola">
                  <ListPlus size={14} /> Cola
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm({ ...EMPTY, ...s });
                    window.scrollTo?.({ top: 0, behavior: 'smooth' });
                    document.querySelector('.overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                >
                  <Pencil size={14} />
                </button>
                <button type="button" onClick={() => onDelete(s)} className="btn-danger px-2.5 py-1.5 text-xs">
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          );
        })}
        {!statements.length && <li className="card border-dashed p-6 text-center text-sm text-white/45">Todavía no hay clips cargados.</li>}
        </ul>
      </div>
      <Flash flash={flash} />
    </div>
  );
}
