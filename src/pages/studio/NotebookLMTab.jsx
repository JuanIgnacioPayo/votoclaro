import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  FileJson,
  FilePlus2,
  ListPlus,
  Loader2,
  Upload,
} from 'lucide-react';
import {
  buildEmptyNotebookLMTemplate,
  buildNotebookLMPrompt,
  parseAndValidateAnalysis,
  STANDARD_AXES,
} from '../../../shared/analysisSchema';
import { PLATFORMS } from '../../../shared/publishMeta';
import { Field, Flash, MultiSelectChips, SectionTitle, useFlash } from './ui';

export default function NotebookLMTab({ data, actions, initialPoliticianId = '' }) {
  const { politicians, attributes } = data;
  const [targetId, setTargetId] = useState(initialPoliticianId);
  const [meta, setMeta] = useState({ name: '', party: '', role: '', district: '', notebookUrl: '' });
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (!initialPoliticianId) return;
    const p = politicians.find((x) => x.id === initialPoliticianId);
    if (p) {
      setTargetId(p.id);
      setMeta({
        name: p.name ?? '',
        party: p.party ?? '',
        role: p.role ?? '',
        district: p.district ?? '',
        notebookUrl: p.analysis?.notebook?.notebookUrl ?? '',
      });
    }
  }, [initialPoliticianId, politicians]);

  const [rawJson, setRawJson] = useState('');
  const [enqueueClips, setEnqueueClips] = useState(true);
  const [platforms, setPlatforms] = useState(['youtube']);
  const [busy, setBusy] = useState(false);
  const [imported, setImported] = useState(null);
  const [flash, show] = useFlash();
  const fileRef = useRef(null);

  const onSelectExisting = (id) => {
    setTargetId(id);
    const p = politicians.find((x) => x.id === id);
    if (p) {
      setMeta({
        name: p.name ?? '',
        party: p.party ?? '',
        role: p.role ?? '',
        district: p.district ?? '',
        notebookUrl: p.analysis?.notebook?.notebookUrl ?? '',
      });
    }
  };

  const prompt = useMemo(
    () =>
      buildNotebookLMPrompt({
        name: meta.name || '[Nombre del candidato/a]',
        party: meta.party,
        role: meta.role,
        district: meta.district,
        notebookUrl: meta.notebookUrl,
        axes: STANDARD_AXES,
        attributes,
      }),
    [meta, attributes],
  );

  const validation = useMemo(() => (rawJson.trim() ? parseAndValidateAnalysis(rawJson) : null), [rawJson]);

  // Auto-sugiere actualizar perfil existente si coincide exactamente el nombre
  const matchedPolitician = useMemo(() => {
    if (targetId) return politicians.find((p) => p.id === targetId) ?? null;
    const name = validation?.data?.politician?.name?.toLowerCase();
    if (!name) return null;
    return politicians.find((p) => (p.name ?? '').trim().toLowerCase() === name) ?? null;
  }, [targetId, validation, politicians]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      show('Prompt Maestro copiado al portapapeles');
    } catch {
      show('No se pudo copiar automáticamente; desplegá el prompt y copialo', 'error');
      setShowPrompt(true);
    }
  };

  const onFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
      setImported(null);
      show(`Archivo "${file.name}" cargado`);
    } catch {
      show('No se pudo leer el archivo JSON', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const onImport = async () => {
    if (!validation?.ok) return;
    setBusy(true);
    setImported(null);
    try {
      const result = await actions.importNotebookLMAnalysis({
        parsed: validation.data,
        existingPoliticianId: matchedPolitician?.id ?? '',
        existingAttributes: attributes,
        enqueueClips,
        platforms,
      });
      setImported({
        ...result,
        name: validation.data.politician.name,
        updated: Boolean(matchedPolitician),
      });
      show(`Análisis de ${validation.data.politician.name} importado`);
    } catch (err) {
      show(err?.message ?? 'Error al importar análisis', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Paso 1: Prompt Maestro */}
      <div className="lg:col-span-5">
        <SectionTitle>1. Prompt Maestro para NotebookLM</SectionTitle>
        <div className="card space-y-3.5 p-4 md:p-5">
        <div className="flex items-start gap-2.5 text-xs text-white/65">
          <BookOpen size={16} className="mt-0.5 shrink-0 text-brand-300" />
          <p>
            Creá un cuaderno en <b className="text-white">NotebookLM</b> con los discursos, entrevistas (URLs de YouTube) y plataformas
            del candidato, copiá este prompt y pegá la respuesta JSON en el paso 2.
          </p>
        </div>

        {politicians.length > 0 && (
          <Field label="Precompletar con perfil existente (opcional)">
            <select className="input" value={targetId} onChange={(e) => onSelectExisting(e.target.value)}>
              <option value="">Nuevo candidato / perfil…</option>
              {politicians.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.party ? `(${p.party})` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Nombre">
            <input
              className="input"
              placeholder="Ej.: Juan Pérez"
              value={meta.name}
              onChange={(e) => setMeta((m) => ({ ...m, name: e.target.value }))}
            />
          </Field>
          <Field label="Partido / espacio">
            <input
              className="input"
              placeholder="Ej.: Frente..."
              value={meta.party}
              onChange={(e) => setMeta((m) => ({ ...m, party: e.target.value }))}
            />
          </Field>
          <Field label="Cargo / candidatura">
            <input
              className="input"
              placeholder="Ej.: Diputado"
              value={meta.role}
              onChange={(e) => setMeta((m) => ({ ...m, role: e.target.value }))}
            />
          </Field>
          <Field label="Distrito">
            <input
              className="input"
              placeholder="Ej.: Córdoba"
              value={meta.district}
              onChange={(e) => setMeta((m) => ({ ...m, district: e.target.value }))}
            />
          </Field>
        </div>

        <Field label="URL pública del Notebook (opcional)" hint="Si lo compartís en modo lectura, aparecerá el botón 'Fuentes' en la ficha.">
          <input
            className="input"
            type="url"
            placeholder="https://notebooklm.google.com/notebook/…"
            value={meta.notebookUrl}
            onChange={(e) => setMeta((m) => ({ ...m, notebookUrl: e.target.value }))}
          />
        </Field>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copyPrompt} className="btn-primary flex-1">
            <Copy size={15} /> Copiar Prompt Maestro
          </button>
          <button type="button" onClick={() => setShowPrompt((s) => !s)} className="btn-ghost px-3 text-xs">
            Ver prompt <ChevronDown size={14} className={`transition ${showPrompt ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showPrompt && (
          <pre className="no-scrollbar max-h-64 overflow-auto rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-white/75 whitespace-pre-wrap">
            {prompt}
          </pre>
        )}
        </div>
      </div>

      {/* Paso 2: Importar JSON */}
      <div className="lg:col-span-7">
        <SectionTitle>2. Importar salida JSON de NotebookLM</SectionTitle>
        <div className="card space-y-3.5 p-4 md:p-5">
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".json,application/json,text/plain" onChange={onFileUpload} className="hidden" />
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost px-3 py-2 text-xs">
            <Upload size={14} /> Subir .json
          </button>
          <button
            type="button"
            onClick={() => {
              setRawJson(buildEmptyNotebookLMTemplate(meta));
              setImported(null);
              show('Plantilla JSON vacía cargada');
            }}
            className="btn-ghost px-3 py-2 text-xs"
          >
            <FilePlus2 size={14} /> Plantilla vacía
          </button>
          {rawJson && (
            <button
              type="button"
              onClick={() => {
                setRawJson('');
                setImported(null);
              }}
              className="btn-ghost px-3 py-2 text-xs text-white/55"
            >
              Limpiar
            </button>
          )}
        </div>

        <Field
          label="JSON devuelto por NotebookLM"
          hint="Acepta el bloque ```json ... ``` completo tal cual lo devuelve NotebookLM."
        >
          <textarea
            className="input min-h-40 resize-y font-mono text-xs md:min-h-64"
            placeholder='{ "schemaVersion": "1.0", "politician": { "name": "..." }, ... }'
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              setImported(null);
            }}
          />
        </Field>

        {/* Resultado de validación */}
        {validation && !validation.ok && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle size={14} /> Revisá el JSON antes de importar:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              {validation.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {validation?.ok && (
          <div className="animate-fade-up space-y-3 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <FileJson size={14} /> JSON válido · Matriz v{validation.data.schemaVersion}
                </p>
                <p className="mt-1 text-base font-extrabold text-white">{validation.data.politician.name}</p>
                <p className="text-xs text-white/60">
                  {[validation.data.politician.role, validation.data.politician.party, validation.data.politician.district]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white">
                {matchedPolitician ? 'Actualiza perfil' : 'Perfil nuevo'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center">
              {[
                { k: `${validation.stats.definedAxes}/${validation.stats.totalAxes}`, l: 'Ejes' },
                { k: validation.stats.archiveCount, l: 'Archivo' },
                { k: validation.stats.promisesCount, l: 'Promesas' },
                { k: validation.stats.clipsWithVideo, l: 'Clips' },
              ].map((s) => (
                <div key={s.l} className="rounded-lg bg-black/30 py-2">
                  <p className="text-sm font-extrabold text-white">{s.k}</p>
                  <p className="text-[10px] text-white/50">{s.l}</p>
                </div>
              ))}
            </div>

            {validation.warnings.length > 0 && (
              <ul className="space-y-1 rounded-lg bg-amber-400/10 p-2.5 text-[11px] text-amber-200">
                {validation.warnings.map((w, i) => (
                  <li key={i}>⚠ {w}</li>
                ))}
              </ul>
            )}

            {validation.stats.clipsWithVideo > 0 && (
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-white">
                  <input
                    type="checkbox"
                    checked={enqueueClips}
                    onChange={(e) => setEnqueueClips(e.target.checked)}
                    className="h-4 w-4 accent-sky-400"
                  />
                  <ListPlus size={14} /> Enviar {validation.stats.clipsWithVideo}{' '}
                  {validation.stats.clipsWithVideo === 1 ? 'clip' : 'clips'} con video a la cola de publicación
                </label>
                {enqueueClips && (
                  <div className="mt-2.5">
                    <MultiSelectChips
                      options={PLATFORMS.map((p) => ({ id: p.id, label: p.label }))}
                      value={platforms}
                      onChange={setPlatforms}
                    />
                  </div>
                )}
              </div>
            )}

            <button type="button" onClick={onImport} disabled={busy} className="btn-primary w-full">
              {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              {matchedPolitician ? 'Actualizar perfil y análisis' : 'Importar perfil y análisis'}
            </button>
          </div>
        )}

        {imported && (
          <div className="animate-pop rounded-xl border border-brand-400/35 bg-brand-400/10 p-3.5 text-xs">
            <p className="font-bold text-white">
              ✅ {imported.name} {imported.updated ? 'actualizado' : 'creado'} con éxito
            </p>
            <p className="mt-1 text-white/70">
              {imported.createdClips} clips publicados en el perfil
              {imported.pendingClips > 0 ? ` · ${imported.pendingClips} guiones pendientes de video` : ''}
              {imported.queuedCount > 0 ? ` · ${imported.queuedCount} agregados a la cola` : ''}.
            </p>
            <Link
              to={`/perfiles/${imported.politicianId}`}
              className="btn-ghost mt-3 w-full py-2 text-xs"
            >
              Ver ficha verificable <ExternalLink size={13} />
            </Link>
          </div>
        )}
        </div>
      </div>

      <Flash flash={flash} />
    </div>
  );
}
