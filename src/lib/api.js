import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, SITE_URL } from './firebase';
import { detectVideo } from './video';
import { generatePublishMeta } from '../../shared/publishMeta';

export const COL = {
  politicians: 'politicians',
  attributes: 'attributes',
  statements: 'statements',
  queue: 'publishQueue',
  admins: 'admins',
};

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado (revisá el archivo .env).');
  return db;
}

export function slugify(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
}

function mapSnap(snap) {
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Suscripción genérica a una colección. Devuelve la función para desuscribirse. */
export function subscribeCollection(name, onData, onError) {
  if (!db) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, name),
    (snap) => onData(mapSnap(snap)),
    (err) => onError?.(err),
  );
}

export function subscribeQueue(onData, onError) {
  const q = query(collection(requireDb(), COL.queue), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(mapSnap(snap)), onError);
}

/* ───────────── Perfiles ───────────── */

export async function savePolitician(data) {
  const d = requireDb();
  const payload = {
    name: data.name?.trim() ?? '',
    party: data.party?.trim() ?? '',
    role: data.role?.trim() ?? '',
    district: data.district?.trim() ?? '',
    photoUrl: data.photoUrl?.trim() ?? '',
    bio: data.bio?.trim() ?? '',
    attributeIds: Array.isArray(data.attributeIds) ? data.attributeIds : [],
    ...(data.analysis ? { analysis: data.analysis } : {}),
    updatedAt: serverTimestamp(),
  };
  if (data.id) {
    await updateDoc(doc(d, COL.politicians, data.id), payload);
    return data.id;
  }
  const id = `${slugify(payload.name)}-${Math.random().toString(36).slice(2, 6)}`;
  await setDoc(doc(d, COL.politicians, id), { ...payload, createdAt: serverTimestamp() });
  return id;
}

export async function deletePolitician(id) {
  const d = requireDb();
  // Borra también sus declaraciones y los ítems de cola asociados.
  const batch = writeBatch(d);
  const stmts = await getDocs(query(collection(d, COL.statements), where('politicianId', '==', id)));
  stmts.forEach((s) => batch.delete(s.ref));
  const items = await getDocs(query(collection(d, COL.queue), where('politicianId', '==', id)));
  items.forEach((s) => batch.delete(s.ref));
  batch.delete(doc(d, COL.politicians, id));
  await batch.commit();
}

/* ───────────── Atributos ───────────── */

export async function saveAttribute(data) {
  const d = requireDb();
  const payload = {
    label: data.label?.trim() ?? '',
    description: data.description?.trim() ?? '',
    color: data.color || '#38bdf8',
    updatedAt: serverTimestamp(),
  };
  const id = data.id || slugify(payload.label) || undefined;
  await setDoc(doc(d, COL.attributes, id), payload, { merge: true });
  return id;
}

export async function deleteAttribute(id) {
  await deleteDoc(doc(requireDb(), COL.attributes, id));
}

/* ───────────── Declaraciones (clips) ───────────── */

export async function saveStatement(data) {
  const d = requireDb();
  const { type, youtubeId } = detectVideo(data.videoUrl);
  if (!type) throw new Error('La URL del video no es válida.');
  const payload = {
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
    updatedAt: serverTimestamp(),
  };
  if (data.id) {
    await updateDoc(doc(d, COL.statements, data.id), payload);
    return data.id;
  }
  const ref = await addDoc(collection(d, COL.statements), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}

export async function deleteStatement(id) {
  const d = requireDb();
  const batch = writeBatch(d);
  const items = await getDocs(query(collection(d, COL.queue), where('statementId', '==', id)));
  items.forEach((s) => batch.delete(s.ref));
  batch.delete(doc(d, COL.statements, id));
  await batch.commit();
}

/* ───────────── Cola de publicación ───────────── */

export function buildQueueMeta({ statement, politician, attributes }) {
  return generatePublishMeta({ statement, politician, attributes, siteUrl: SITE_URL });
}

export async function enqueueStatement({ statement, politician, attributes, platforms = ['youtube'] }) {
  const d = requireDb();
  const meta = buildQueueMeta({ statement, politician, attributes });
  const ref = await addDoc(collection(d, COL.queue), {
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateQueueItem(id, patch) {
  await updateDoc(doc(requireDb(), COL.queue, id), { ...patch, updatedAt: serverTimestamp() });
}

export async function deleteQueueItem(id) {
  await deleteDoc(doc(requireDb(), COL.queue, id));
}

/* ───────────── Importación desde NotebookLM ───────────── */

const AUTO_COLORS = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f43f5e', '#818cf8'];

function prettyLabel(id = '') {
  return String(id)
    .split('-')
    .filter(Boolean)
    .map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

/**
 * Importa de forma atómica un análisis validado de NotebookLM:
 * - Crea o actualiza el perfil con su Matriz VotoClaro completa (`analysis`)
 * - Asegura que los atributos referenciados existan
 * - Crea los clips que tengan `videoUrl` válida y enlaza sus `statementId`
 * - Opcionalmente encola esos clips en `publishQueue`
 */
export async function importNotebookLMAnalysis({
  parsed,
  existingPoliticianId = '',
  existingAttributes = [],
  enqueueClips = true,
  platforms = ['youtube'],
}) {
  const d = requireDb();
  const batch = writeBatch(d);

  const polId = existingPoliticianId || `${slugify(parsed.politician.name)}-${Math.random().toString(36).slice(2, 6)}`;
  const existingAttrIds = new Set(existingAttributes.map((a) => a.id));
  const mergedAttributes = [...existingAttributes];

  // 1. Crea atributos faltantes referenciados en el análisis
  (parsed.politician.attributeIds ?? []).forEach((attrId, idx) => {
    if (!existingAttrIds.has(attrId)) {
      const attrDoc = {
        id: attrId,
        label: prettyLabel(attrId),
        description: 'Creado automáticamente desde análisis NotebookLM.',
        color: AUTO_COLORS[idx % AUTO_COLORS.length],
      };
      existingAttrIds.add(attrId);
      mergedAttributes.push(attrDoc);
      batch.set(doc(d, COL.attributes, attrId), {
        label: attrDoc.label,
        description: attrDoc.description,
        color: attrDoc.color,
        updatedAt: serverTimestamp(),
      });
    }
  });

  // 2. Crea statements para los clips que ya traen videoUrl y mapea citas → statementId
  const quoteToStmtId = new Map();
  const createdStatements = [];
  const pendingSuggested = [];

  for (const clip of parsed.analysis.suggestedClips ?? []) {
    const det = detectVideo(clip.videoUrl);
    if (det.type) {
      const stmtRef = doc(collection(d, COL.statements));
      const stmtPayload = {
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(stmtRef, stmtPayload);
      const saved = { id: stmtRef.id, ...stmtPayload };
      createdStatements.push(saved);
      quoteToStmtId.set(clip.quote.trim().toLowerCase(), stmtRef.id);
    } else {
      pendingSuggested.push(clip);
    }
  }

  // Vincula statementId cuando una cita del eje / promesa / archivo coincide con un clip recién creado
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

  // 3. Guarda o actualiza el perfil con su análisis
  const polDoc = {
    ...parsed.politician,
    analysis: linkedAnalysis,
    updatedAt: serverTimestamp(),
  };
  batch.set(
    doc(d, COL.politicians, polId),
    existingPoliticianId ? polDoc : { ...polDoc, createdAt: serverTimestamp() },
    { merge: true },
  );

  // 4. Opcionalmente encola los clips creados en publishQueue
  let queuedCount = 0;
  if (enqueueClips && platforms.length) {
    const polForMeta = { id: polId, ...parsed.politician };
    for (const stmt of createdStatements) {
      const meta = buildQueueMeta({ statement: stmt, politician: polForMeta, attributes: mergedAttributes });
      const qRef = doc(collection(d, COL.queue));
      batch.set(qRef, {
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      queuedCount += 1;
    }
  }

  await batch.commit();
  return {
    politicianId: polId,
    createdClips: createdStatements.length,
    pendingClips: pendingSuggested.length,
    queuedCount,
  };
}

/* ───────────── Datos de demo → Firestore ───────────── */

export async function importDemoData({ politicians, attributes, statements }) {
  const d = requireDb();
  const batch = writeBatch(d);
  attributes.forEach(({ id, ...rest }) => batch.set(doc(d, COL.attributes, id), { ...rest, updatedAt: serverTimestamp() }));
  politicians.forEach(({ id, ...rest }) =>
    batch.set(doc(d, COL.politicians, id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
  );
  statements.forEach(({ id, ...rest }) =>
    batch.set(doc(d, COL.statements, id), {
      ...rest,
      youtubeId: rest.youtubeId ?? null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
  await batch.commit();
}
