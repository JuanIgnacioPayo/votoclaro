import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildQueueMeta,
  COL,
  deleteAttribute as fsDeleteAttribute,
  deletePolitician as fsDeletePolitician,
  deleteQueueItem as fsDeleteQueueItem,
  deleteStatement as fsDeleteStatement,
  enqueueStatement as fsEnqueueStatement,
  importNotebookLMAnalysis as fsImportNotebookLMAnalysis,
  saveAttribute as fsSaveAttribute,
  savePolitician as fsSavePolitician,
  saveStatement as fsSaveStatement,
  slugify,
  subscribeCollection,
  updateQueueItem as fsUpdateQueueItem,
} from './api';
import { isFirebaseConfigured } from './firebase';
import { detectVideo } from './video';

const DataContext = createContext(null);
const LOCAL_STORAGE_KEY = 'votoclaro_local_store_v1';
const LOCAL_MODE_KEY = 'votoclaro_local_studio_mode';

function byDateDesc(a, b) {
  return String(b?.date ?? '').localeCompare(String(a?.date ?? ''));
}

function emptyStore() {
  return { politicians: [], attributes: [], statements: [], queue: [] };
}

function loadLocalStore() {
  try {
    const raw = window?.localStorage?.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    return {
      politicians: Array.isArray(parsed?.politicians) ? parsed.politicians : [],
      attributes: Array.isArray(parsed?.attributes) ? parsed.attributes : [],
      statements: Array.isArray(parsed?.statements) ? parsed.statements : [],
      queue: Array.isArray(parsed?.queue) ? parsed.queue : [],
    };
  } catch {
    return emptyStore();
  }
}

function persistLocalStore(state) {
  try {
    window?.localStorage?.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* webviews restrictivos */
  }
}

function loadLocalMode() {
  try {
    return window?.localStorage?.getItem(LOCAL_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

function toIsoIfTimestamp(val) {
  if (!val) return null;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  if (val instanceof Date) return val.toISOString();
  return val;
}

export function DataProvider({ children }) {
  const [politicians, setPoliticians] = useState(null);
  const [attributes, setAttributes] = useState(null);
  const [statements, setStatements] = useState(null);
  const [error, setError] = useState(null);
  const [localStore, setLocalStore] = useState(loadLocalStore);
  const [localStudio, setLocalStudioState] = useState(loadLocalMode);

  const setLocalStudio = useCallback((next) => {
    setLocalStudioState(Boolean(next));
    try {
      if (next) window?.localStorage?.setItem(LOCAL_MODE_KEY, '1');
      else window?.localStorage?.removeItem(LOCAL_MODE_KEY);
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    const onErr = (e) => {
      console.error('[VotoClaro] Firestore', e);
      setError(e?.message ?? String(e));
      setPoliticians((p) => p ?? []);
      setAttributes((a) => a ?? []);
      setStatements((s) => s ?? []);
    };
    const unsubs = [
      subscribeCollection(COL.politicians, setPoliticians, onErr),
      subscribeCollection(COL.attributes, setAttributes, onErr),
      subscribeCollection(COL.statements, setStatements, onErr),
    ];
    return () => unsubs.forEach((u) => u?.());
  }, []);

  const updateLocal = useCallback((updater) => {
    setLocalStore((prev) => {
      const next = updater(prev);
      persistLocalStore(next);
      return next;
    });
  }, []);

  const clearLocalStore = useCallback(() => {
    const fresh = emptyStore();
    persistLocalStore(fresh);
    setLocalStore(fresh);
  }, []);

  const localActions = useMemo(
    () => ({
      savePolitician: async (data) => {
        const id = data.id || `${slugify(data.name)}-${Math.random().toString(36).slice(2, 6)}`;
        const entry = {
          id,
          name: data.name?.trim() ?? '',
          party: data.party?.trim() ?? '',
          role: data.role?.trim() ?? '',
          district: data.district?.trim() ?? '',
          photoUrl: data.photoUrl?.trim() ?? '',
          bio: data.bio?.trim() ?? '',
          attributeIds: Array.isArray(data.attributeIds) ? data.attributeIds : [],
        };
        updateLocal((s) => ({
          ...s,
          politicians: data.id
            ? s.politicians.map((p) => (p.id === id ? { ...p, ...entry, ...(data.analysis ? { analysis: data.analysis } : {}) } : p))
            : [...s.politicians, { ...entry, ...(data.analysis ? { analysis: data.analysis } : {}) }],
        }));
        return id;
      },
      deletePolitician: async (id) => {
        updateLocal((s) => ({
          ...s,
          politicians: s.politicians.filter((p) => p.id !== id),
          statements: s.statements.filter((st) => st.politicianId !== id),
          queue: s.queue.filter((q) => q.politicianId !== id),
        }));
      },
      saveAttribute: async (data) => {
        const id = data.id || slugify(data.label) || `attr-${Date.now()}`;
        const entry = {
          id,
          label: data.label?.trim() ?? '',
          description: data.description?.trim() ?? '',
          color: data.color || '#38bdf8',
        };
        updateLocal((s) => ({
          ...s,
          attributes: s.attributes.some((a) => a.id === id)
            ? s.attributes.map((a) => (a.id === id ? entry : a))
            : [...s.attributes, entry],
        }));
        return id;
      },
      deleteAttribute: async (id) => {
        updateLocal((s) => ({ ...s, attributes: s.attributes.filter((a) => a.id !== id) }));
      },
      saveStatement: async (data) => {
        const { type, youtubeId } = detectVideo(data.videoUrl);
        if (!type) throw new Error('La URL del video no es válida.');
        const id = data.id || `clip-${Math.random().toString(36).slice(2, 7)}`;
        const entry = {
          id,
          politicianId: data.politicianId,
          attributeIds: Array.isArray(data.attributeIds) ? data.attributeIds : [],
          axisId: data.axisId?.trim() || null,
          angle: data.angle?.trim() || null,
          hook: data.hook?.trim() || '',
          startTime: data.startTime?.trim() || '',
          endTime: data.endTime?.trim() || '',
          videoUrl: data.videoUrl.trim(),
          videoType: type,
          youtubeId: youtubeId ?? null,
          quote: data.quote?.trim() ?? '',
          date: data.date ?? '',
          sourceName: data.sourceName?.trim() ?? '',
          sourceUrl: data.sourceUrl?.trim() ?? '',
        };
        updateLocal((s) => ({
          ...s,
          statements: data.id ? s.statements.map((st) => (st.id === id ? entry : st)) : [entry, ...s.statements],
        }));
        return id;
      },
      deleteStatement: async (id) => {
        updateLocal((s) => ({
          ...s,
          statements: s.statements.filter((st) => st.id !== id),
          queue: s.queue.filter((q) => q.statementId !== id),
        }));
      },
      enqueueStatement: async ({ statement, politician, attributes: attrs, platforms = ['youtube'] }) => {
        const meta = buildQueueMeta({ statement, politician, attributes: attrs });
        const id = `q-${Math.random().toString(36).slice(2, 7)}`;
        const item = {
          id,
          statementId: statement.id,
          politicianId: statement.politicianId,
          videoUrl: statement.videoUrl,
          videoType: statement.videoType ?? detectVideo(statement.videoUrl).type,
          status: 'Pendiente',
          platforms,
          title: meta.title,
          description: meta.description,
          hashtags: meta.hashtags,
          tags: meta.tags,
          scheduledAt: null,
          publishedAt: null,
          results: {},
          error: null,
          createdAt: new Date().toISOString(),
        };
        updateLocal((s) => ({ ...s, queue: [item, ...s.queue] }));
        return id;
      },
      updateQueueItem: async (id, patch) => {
        const normalized = {
          ...patch,
          ...('scheduledAt' in patch ? { scheduledAt: toIsoIfTimestamp(patch.scheduledAt) } : {}),
          ...('publishedAt' in patch ? { publishedAt: toIsoIfTimestamp(patch.publishedAt) } : {}),
        };
        updateLocal((s) => ({
          ...s,
          queue: s.queue.map((q) => (q.id === id ? { ...q, ...normalized } : q)),
        }));
      },
      deleteQueueItem: async (id) => {
        updateLocal((s) => ({ ...s, queue: s.queue.filter((q) => q.id !== id) }));
      },
      importNotebookLMAnalysis: async ({
        parsed,
        existingPoliticianId = '',
        enqueueClips = true,
        platforms = ['youtube'],
      }) => {
        const AUTO_COLORS = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f43f5e', '#818cf8'];
        const polId = existingPoliticianId || `${slugify(parsed.politician.name)}-${Math.random().toString(36).slice(2, 6)}`;
        let createdClips = 0;
        let pendingClips = 0;
        let queuedCount = 0;

        updateLocal((s) => {
          const existingAttrIds = new Set(s.attributes.map((a) => a.id));
          const addedAttrs = [];
          (parsed.politician.attributeIds ?? []).forEach((attrId, idx) => {
            if (!existingAttrIds.has(attrId)) {
              existingAttrIds.add(attrId);
              addedAttrs.push({
                id: attrId,
                label: attrId
                  .split('-')
                  .filter(Boolean)
                  .map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
                  .join(' '),
                description: 'Creado desde análisis NotebookLM.',
                color: AUTO_COLORS[idx % AUTO_COLORS.length],
              });
            }
          });
          const mergedAttrs = [...s.attributes, ...addedAttrs];

          const quoteToStmtId = new Map();
          const newStatements = [];
          const pendingSuggested = [];

          for (const clip of parsed.analysis.suggestedClips ?? []) {
            const det = detectVideo(clip.videoUrl);
            if (det.type) {
              const sid = `clip-${Math.random().toString(36).slice(2, 7)}`;
              const stmt = {
                id: sid,
                politicianId: polId,
                attributeIds: clip.attributeIds?.length ? clip.attributeIds : parsed.politician.attributeIds?.slice(0, 2) ?? [],
                axisId: clip.axisId ?? null,
                angle: clip.angle ?? null,
                hook: clip.hook ?? '',
                startTime: clip.startTime ?? '',
                endTime: clip.endTime ?? '',
                videoUrl: clip.videoUrl.trim(),
                videoType: det.type,
                youtubeId: det.youtubeId ?? null,
                quote: clip.quote,
                date: clip.date ?? '',
                sourceName: clip.sourceName ?? '',
                sourceUrl: clip.sourceUrl ?? '',
              };
              newStatements.push(stmt);
              quoteToStmtId.set(clip.quote.trim().toLowerCase(), sid);
            } else {
              pendingSuggested.push(clip);
            }
          }

          createdClips = newStatements.length;
          pendingClips = pendingSuggested.length;

          const matchStmt = (quote, fallback) => fallback || quoteToStmtId.get(String(quote ?? '').trim().toLowerCase()) || null;
          const linkedAnalysis = {
            ...parsed.analysis,
            axes: (parsed.analysis.axes ?? []).map((a) => ({ ...a, statementId: matchStmt(a.quote, a.statementId) })),
            promises: (parsed.analysis.promises ?? []).map((p) => ({ ...p, statementId: matchStmt(p.quote, p.statementId) })),
            archiveComparisons: (parsed.analysis.archiveComparisons ?? []).map((c) => ({
              ...c,
              before: { ...c.before, statementId: matchStmt(c.before?.quote, c.before?.statementId) },
              after: { ...c.after, statementId: matchStmt(c.after?.quote, c.after?.statementId) },
            })),
            suggestedClips: pendingSuggested,
          };

          const polEntry = { id: polId, ...parsed.politician, analysis: linkedAnalysis };
          const nextPoliticians = s.politicians.some((p) => p.id === polId)
            ? s.politicians.map((p) => (p.id === polId ? { ...p, ...polEntry } : p))
            : [...s.politicians, polEntry];

          const newQueueItems = [];
          if (enqueueClips && platforms.length) {
            for (const stmt of newStatements) {
              const meta = buildQueueMeta({ statement: stmt, politician: polEntry, attributes: mergedAttrs });
              newQueueItems.push({
                id: `q-${Math.random().toString(36).slice(2, 7)}`,
                statementId: stmt.id,
                politicianId: polId,
                videoUrl: stmt.videoUrl,
                videoType: stmt.videoType,
                status: 'Pendiente',
                platforms,
                title: meta.title,
                description: meta.description,
                hashtags: meta.hashtags,
                tags: meta.tags,
                scheduledAt: null,
                publishedAt: null,
                results: {},
                error: null,
                createdAt: new Date().toISOString(),
              });
            }
          }
          queuedCount = newQueueItems.length;

          return {
            ...s,
            attributes: mergedAttrs,
            politicians: nextPoliticians,
            statements: [...newStatements, ...s.statements],
            queue: [...newQueueItems, ...s.queue],
          };
        });

        return { politicianId: polId, createdClips, pendingClips, queuedCount };
      },
    }),
    [updateLocal],
  );

  const firestoreActions = useMemo(
    () => ({
      savePolitician: fsSavePolitician,
      deletePolitician: fsDeletePolitician,
      saveAttribute: fsSaveAttribute,
      deleteAttribute: fsDeleteAttribute,
      saveStatement: fsSaveStatement,
      deleteStatement: fsDeleteStatement,
      enqueueStatement: fsEnqueueStatement,
      updateQueueItem: fsUpdateQueueItem,
      deleteQueueItem: fsDeleteQueueItem,
      importNotebookLMAnalysis: fsImportNotebookLMAnalysis,
    }),
    [],
  );

  const value = useMemo(() => {
    const loading = politicians === null || attributes === null || statements === null;
    const hasFirestoreData = !loading && ((politicians?.length ?? 0) > 0 || (statements?.length ?? 0) > 0);
    // Si Firebase está configurado, la vidriera pública siempre muestra Firestore en vivo
    // (evita que un flag viejo de localStorage oculte candidatos/videos reales).
    const useLocal = !loading && !isFirebaseConfigured && (localStudio || localStore.politicians.length > 0);

    const pols = (useLocal ? localStore.politicians : politicians ?? [])
      .slice()
      .sort((a, b) => (a?.name ?? '').localeCompare(b?.name ?? '', 'es'));
    const attrs = (useLocal ? localStore.attributes : attributes ?? [])
      .slice()
      .sort((a, b) => (a?.label ?? '').localeCompare(b?.label ?? '', 'es'));
    const polIds = new Set(pols.map((p) => p.id));
    const stmts = (useLocal ? localStore.statements : statements ?? [])
      .filter((s) => s?.videoUrl && polIds.has(s?.politicianId))
      .slice()
      .sort(byDateDesc);

    const politiciansById = Object.fromEntries(pols.map((p) => [p.id, p]));
    const attributesById = Object.fromEntries(attrs.map((a) => [a.id, a]));

    const real = {
      politicians: (politicians ?? []).slice().sort((a, b) => (a?.name ?? '').localeCompare(b?.name ?? '', 'es')),
      attributes: (attributes ?? []).slice().sort((a, b) => (a?.label ?? '').localeCompare(b?.label ?? '', 'es')),
      statements: (statements ?? []).slice().sort(byDateDesc),
    };

    const localSorted = {
      politicians: localStore.politicians.slice().sort((a, b) => (a?.name ?? '').localeCompare(b?.name ?? '', 'es')),
      attributes: localStore.attributes.slice().sort((a, b) => (a?.label ?? '').localeCompare(b?.label ?? '', 'es')),
      statements: localStore.statements.slice().sort(byDateDesc),
      queue: localStore.queue,
    };

    return {
      loading,
      hasFirestoreData,
      usingLocal: useLocal,
      error,
      firebaseReady: isFirebaseConfigured,
      politicians: pols,
      attributes: attrs,
      statements: stmts,
      politiciansById,
      attributesById,
      real,
      localStudio,
      setLocalStudio,
      clearLocalStore,
      local: localSorted,
      localActions,
      firestoreActions,
    };
  }, [politicians, attributes, statements, error, localStore, localStudio, setLocalStudio, clearLocalStore, localActions, firestoreActions]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de <DataProvider>');
  return ctx;
}

/** Atributos de un perfil = asignados explícitamente ∪ presentes en sus declaraciones, con conteo de respaldo. */
export function getProfileAttributes(politician, statements, attributesById) {
  const counts = {};
  (statements ?? [])
    .filter((s) => s.politicianId === politician?.id)
    .forEach((s) => (s.attributeIds ?? []).forEach((a) => (counts[a] = (counts[a] ?? 0) + 1)));
  const ids = Array.from(new Set([...(politician?.attributeIds ?? []), ...Object.keys(counts)]));
  return ids
    .map((id) => ({ ...(attributesById?.[id] ?? { id, label: id, color: '#64748b' }), count: counts[id] ?? 0 }))
    .sort((a, b) => b.count - a.count || (a.label ?? '').localeCompare(b.label ?? '', 'es'));
}
