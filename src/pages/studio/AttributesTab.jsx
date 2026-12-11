import { useState } from 'react';
import { Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DEFAULT_ATTRIBUTES } from '../../../shared/analysisSchema';
import AttributeChip from '../../components/AttributeChip';
import { Field, Flash, SectionTitle, useFlash } from './ui';

const COLORS = ['#38bdf8', '#a78bfa', '#f59e0b', '#f43f5e', '#34d399', '#818cf8', '#fb923c', '#e879f9'];

export default function AttributesTab({ data, actions }) {
  const { attributes, statements } = data;
  const { saveAttribute, deleteAttribute } = actions;
  const [form, setForm] = useState({ label: '', description: '', color: COLORS[0] });
  const [busy, setBusy] = useState(false);
  const [flash, show] = useFlash();

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveAttribute(form);
      show('Atributo guardado');
      setForm({ label: '', description: '', color: COLORS[(attributes.length + 1) % COLORS.length] });
    } catch (err) {
      show(err?.message ?? 'Error', 'error');
    } finally {
      setBusy(false);
    }
  };

  const seedCatalog = async () => {
    setBusy(true);
    try {
      await Promise.all(DEFAULT_ATTRIBUTES.map((a) => saveAttribute(a)));
      show('6 categorías base creadas');
    } catch (err) {
      show(err?.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (a) => {
    const n = statements.filter((s) => (s.attributeIds ?? []).includes(a.id)).length;
    if (!window.confirm(`¿Eliminar "${a.label}"?${n ? ` Está vinculado a ${n} clips (quedarán sin este atributo visible).` : ''}`)) return;
    try {
      await deleteAttribute(a.id);
      show('Atributo eliminado');
    } catch (err) {
      show(err?.message, 'error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <SectionTitle>Nuevo atributo</SectionTitle>
        <form onSubmit={onSubmit} className="card space-y-4 p-4 md:p-5">
        <Field label="Nombre" hint="Ej.: Promesa de campaña, Cambio de postura, Educación…">
          <input
            className="input"
            value={form.label}
            onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
            required
            minLength={2}
            maxLength={60}
          />
        </Field>
        <Field label="Descripción">
          <input className="input" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={200} />
        </Field>
        <div>
          <span className="label">Color</span>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm((f) => ({ ...f, color: c }))}
                aria-label={`Color ${c}`}
                className={`h-8 w-8 rounded-full transition ${form.color === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-ink-900' : ''}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
        {form.label && (
          <div>
            <span className="label">Vista previa</span>
            <AttributeChip attribute={form} />
          </div>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Guardar atributo
        </button>
        </form>
      </div>

      <div className="lg:col-span-7">
        <SectionTitle
          action={
            !attributes.length && (
              <button type="button" onClick={seedCatalog} disabled={busy} className="btn-ghost px-3 py-1.5 text-xs">
                <Sparkles size={14} /> Crear 6 categorías base
              </button>
            )
          }
        >
          Catálogo ({attributes.length})
        </SectionTitle>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {attributes.map((a) => (
            <li key={a.id} className="card flex items-start gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <AttributeChip attribute={a} count={statements.filter((s) => (s.attributeIds ?? []).includes(a.id)).length} />
                {a.description && <p className="mt-1.5 text-xs text-white/45">{a.description}</p>}
              </div>
              <button type="button" onClick={() => onDelete(a)} className="btn-danger px-2.5 py-1.5 text-xs">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
          {!attributes.length && (
            <li className="card col-span-full border-dashed p-6 text-center text-sm text-white/45">
              Todavía no hay atributos creados.
            </li>
          )}
        </ul>
      </div>
      <Flash flash={flash} />
    </div>
  );
}
