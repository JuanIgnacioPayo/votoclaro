import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, Loader2, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { isSafeHttpUrl } from '../../lib/video';
import Avatar from '../../components/Avatar';
import { Field, Flash, MultiSelectChips, SectionTitle, useFlash } from './ui';

const EMPTY = { id: '', name: '', party: '', role: '', district: '', photoUrl: '', bio: '', attributeIds: [] };

export default function ProfilesTab({ data, actions, initialPoliticianId = '', onSwitchTab }) {
  const { politicians, attributes, statements } = data;
  const { savePolitician, deletePolitician } = actions;
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [flash, show] = useFlash();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  useEffect(() => {
    if (!initialPoliticianId) return;
    const found = politicians.find((p) => p.id === initialPoliticianId);
    if (found) setForm({ ...EMPTY, ...found });
  }, [initialPoliticianId, politicians]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.photoUrl && !isSafeHttpUrl(form.photoUrl)) return show('La URL de la foto no es válida', 'error');
    setBusy(true);
    try {
      await savePolitician(form);
      show(form.id ? 'Perfil actualizado' : 'Perfil creado');
      setForm(EMPTY);
    } catch (err) {
      show(err?.message ?? 'Error al guardar', 'error');
    } finally {
      setBusy(false);
    }
    return null;
  };

  const onDelete = async (p) => {
    const n = statements.filter((s) => s.politicianId === p.id).length;
    if (!window.confirm(`¿Eliminar a ${p.name}${n ? ` y sus ${n} clips` : ''}?`)) return;
    try {
      await deletePolitician(p.id);
      show('Perfil eliminado');
    } catch (err) {
      show(err?.message, 'error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <SectionTitle>{form.id ? 'Editar perfil' : 'Alta de perfil'}</SectionTitle>
        <form onSubmit={onSubmit} className="card space-y-4 p-4 md:p-5">
        <div className="flex items-center gap-3">
          <Avatar name={form.name || '?'} src={form.photoUrl} size={56} />
          <Field label="Nombre completo" className="flex-1">
            <input className="input" value={form.name} onChange={set('name')} required minLength={2} maxLength={120} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Partido / espacio">
            <input className="input" value={form.party} onChange={set('party')} />
          </Field>
          <Field label="Cargo / candidatura">
            <input className="input" value={form.role} onChange={set('role')} />
          </Field>
        </div>
        <Field label="Distrito">
          <input className="input" value={form.district} onChange={set('district')} />
        </Field>
        <Field label="URL de foto" hint="Imagen pública (https). Si falla se muestran las iniciales.">
          <input className="input" type="url" value={form.photoUrl} onChange={set('photoUrl')} />
        </Field>
        <Field label="Bio breve">
          <textarea className="input min-h-20 resize-y" maxLength={500} value={form.bio} onChange={set('bio')} />
        </Field>
        <Field label="Atributos asignados" hint="Se mostrarán en el perfil; cada uno debería estar respaldado por clips.">
          <MultiSelectChips options={attributes} value={form.attributeIds} onChange={set('attributeIds')} emptyText="Sin atributos creados todavía." />
          {!attributes.length && (
            <button type="button" onClick={() => onSwitchTab?.('atributos')} className="btn-ghost mt-2 px-3 py-1.5 text-xs">
              <Plus size={13} /> Crear atributos ahora
            </button>
          )}
        </Field>
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="btn-primary flex-1">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            {form.id ? 'Guardar cambios' : 'Crear perfil'}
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
        <SectionTitle>Perfiles ({politicians.length})</SectionTitle>
        <ul className="space-y-2.5">
          {politicians.map((p) => (
            <li key={p.id} className="card flex items-center gap-3 p-3.5">
              <Avatar name={p.name} src={p.photoUrl} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{p.name}</p>
                <p className="truncate text-xs text-white/45">
                  {[p.party, p.role].filter(Boolean).join(' · ') || 'Sin partido/cargo'} ·{' '}
                  {statements.filter((s) => s.politicianId === p.id).length} clips
                </p>
              </div>
              <Link
                to={`/perfiles/${p.id}`}
                className="btn-ghost px-2.5 py-1.5 text-xs"
                title="Ver ficha pública"
              >
                <ExternalLink size={14} />
              </Link>
              <button
                type="button"
                onClick={() => onSwitchTab?.('notebooklm')}
                className="btn-ghost hidden px-2.5 py-1.5 text-xs sm:inline-flex"
                title="Analizar en NotebookLM"
              >
                <BookOpen size={14} />
              </button>
              <button type="button" onClick={() => setForm({ ...EMPTY, ...p })} className="btn-ghost px-2.5 py-1.5 text-xs" title="Editar">
                <Pencil size={14} />
              </button>
              <button type="button" onClick={() => onDelete(p)} className="btn-danger px-2.5 py-1.5 text-xs" title="Eliminar">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
          {!politicians.length && (
            <li className="card border-dashed p-6 text-center text-sm text-white/45">Todavía no hay perfiles cargados.</li>
          )}
        </ul>
      </div>
      <Flash flash={flash} />
    </div>
  );
}
