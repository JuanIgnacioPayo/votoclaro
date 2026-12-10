#!/usr/bin/env node
/**
 * Importador CLI de análisis de NotebookLM → Firestore (VotoClaro).
 * Cero dependencias externas (Node 20+ native fetch + node:crypto).
 * Ideal para encadenar con el MCP de NotebookLM o con JSON exportados manualmente.
 *
 * Uso:
 *   node scripts/notebooklm-import.mjs ruta/al/analisis.json [--dry-run] [--enqueue] [--politician-id=id]
 *   node scripts/notebooklm-import.mjs --print-prompt "Nombre del Candidato"
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNotebookLMPrompt, parseAndValidateAnalysis } from '../shared/analysisSchema.js';
import { generatePublishMeta } from '../shared/publishMeta.js';

const AUTO_COLORS = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f43f5e', '#818cf8'];

function loadDotEnv() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
    if (key && !(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv();

const args = process.argv.slice(2);

if (args.includes('--print-prompt')) {
  const idx = args.indexOf('--print-prompt');
  const name = args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : '[Nombre del candidato/a]';
  console.log(buildNotebookLMPrompt({ name }));
  process.exit(0);
}

const fileArg = args.find((a) => !a.startsWith('--'));
const DRY_RUN = args.includes('--dry-run');
const ENQUEUE = args.includes('--enqueue');
const polIdArg = args.find((a) => a.startsWith('--politician-id='))?.split('=')[1] || '';

if (!fileArg) {
  console.error('Uso: node scripts/notebooklm-import.mjs <archivo.json> [--dry-run] [--enqueue] [--politician-id=id]');
  console.error('     node scripts/notebooklm-import.mjs --print-prompt "Nombre del Candidato"');
  process.exit(1);
}

function slugify(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
}

function detectVideo(url = '') {
  const value = String(url ?? '').trim();
  const patterns = [
    /youtube\.com\/shorts\/([\w-]{11})/i,
    /youtube\.com\/watch\?(?:.*&)?v=([\w-]{11})/i,
    /youtube\.com\/embed\/([\w-]{11})/i,
    /youtu\.be\/([\w-]{11})/i,
  ];
  for (const re of patterns) {
    const m = value.match(re);
    if (m) return { type: 'youtube', youtubeId: m[1] };
  }
  if (/^https?:\/\/.+/i.test(value)) return { type: 'mp4', youtubeId: null };
  return { type: null, youtubeId: null };
}

function prettyLabel(id = '') {
  return String(id)
    .split('-')
    .filter(Boolean)
    .map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) throw new Error('Falta FIREBASE_SERVICE_ACCOUNT en .env o entorno (requerido para escribir en Firestore).');
  return raw.startsWith('{') ? JSON.parse(raw) : JSON.parse(fs.readFileSync(raw, 'utf8'));
}

async function getGoogleServiceToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const header = b64({ alg: 'RS256', typ: 'JWT' });
  const claim = b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const assertion = `${header}.${claim}.${signer.sign(sa.private_key, 'base64url')}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) throw new Error(`Auth Firebase falló (${res.status}): ${data.error_description || data.error}`);
  return data.access_token;
}

function toFsValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsValue) } };
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (val !== undefined) fields[k] = toFsValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function toFsFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = toFsValue(v);
  }
  return fields;
}

async function main() {
  const raw = fs.readFileSync(path.resolve(fileArg), 'utf8');
  const validation = parseAndValidateAnalysis(raw);
  if (!validation.ok) {
    console.error('❌ El archivo JSON no es válido:');
    validation.errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  const { data, stats, warnings } = validation;
  console.log(`✅ JSON válido (Matriz VotoClaro v${data.schemaVersion}): ${data.politician.name}`);
  console.log(
    `   Fuentes: ${stats.sourcesCount} | Ejes definidos: ${stats.definedAxes}/${stats.totalAxes} | Archivo: ${stats.archiveCount} | Promesas: ${stats.promisesCount} | Clips con video: ${stats.clipsWithVideo}/${stats.clipsCount}`,
  );
  warnings.forEach((w) => console.log(`   ⚠️  ${w}`));

  if (DRY_RUN) {
    console.log('\n[dry-run] Validación completada. No se escribió en Firestore.');
    return;
  }

  const sa = loadServiceAccount();
  const token = await getGoogleServiceToken(sa);
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const siteUrl = process.env.PUBLIC_SITE_URL || 'https://votoclaro-app.web.app';
  const now = new Date();

  const polId = polIdArg || `${slugify(data.politician.name)}-${crypto.randomBytes(2).toString('hex')}`;

  // 1. Crea atributos referenciados (merge)
  const attrObjects = [];
  for (const [idx, attrId] of (data.politician.attributeIds ?? []).entries()) {
    const label = prettyLabel(attrId);
    attrObjects.push({ id: attrId, label });
    const res = await fetch(`${base}/attributes/${encodeURIComponent(attrId)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        fields: toFsFields({
          label,
          description: 'Creado automáticamente desde análisis NotebookLM.',
          color: AUTO_COLORS[idx % AUTO_COLORS.length],
          updatedAt: now,
        }),
      }),
    });
    if (!res.ok) throw new Error(`Error creando atributo ${attrId}: ${await res.text()}`);
  }

  // 2. Crea statements para clips con videoUrl
  const quoteToStmtId = new Map();
  const createdStatements = [];
  const pendingSuggested = [];

  for (const clip of data.analysis.suggestedClips ?? []) {
    const det = detectVideo(clip.videoUrl);
    if (det.type) {
      const payload = {
        politicianId: polId,
        attributeIds: clip.attributeIds?.length ? clip.attributeIds : data.politician.attributeIds?.slice(0, 2) ?? [],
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
        createdAt: now,
        updatedAt: now,
      };
      const res = await fetch(`${base}/statements`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ fields: toFsFields(payload) }),
      });
      const created = await res.json();
      if (!res.ok) throw new Error(`Error creando clip: ${JSON.stringify(created)}`);
      const sid = created.name.split('/').pop();
      createdStatements.push({ id: sid, ...payload });
      quoteToStmtId.set(clip.quote.trim().toLowerCase(), sid);
    } else {
      pendingSuggested.push(clip);
    }
  }

  // 3. Vincula statementIds y guarda perfil
  const matchStmt = (q, fb) => fb || quoteToStmtId.get(String(q ?? '').trim().toLowerCase()) || null;
  const linkedAnalysis = {
    ...data.analysis,
    axes: data.analysis.axes.map((a) => ({ ...a, statementId: matchStmt(a.quote, a.statementId) })),
    promises: data.analysis.promises.map((p) => ({ ...p, statementId: matchStmt(p.quote, p.statementId) })),
    archiveComparisons: data.analysis.archiveComparisons.map((c) => ({
      ...c,
      before: { ...c.before, statementId: matchStmt(c.before?.quote, c.before?.statementId) },
      after: { ...c.after, statementId: matchStmt(c.after?.quote, c.after?.statementId) },
    })),
    suggestedClips: pendingSuggested,
  };

  const polRes = await fetch(`${base}/politicians/${encodeURIComponent(polId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      fields: toFsFields({
        ...data.politician,
        analysis: linkedAnalysis,
        createdAt: now,
        updatedAt: now,
      }),
    }),
  });
  if (!polRes.ok) throw new Error(`Error guardando perfil: ${await polRes.text()}`);

  // 4. Opcional: encolar en publishQueue
  let queued = 0;
  if (ENQUEUE) {
    const polForMeta = { id: polId, ...data.politician };
    for (const stmt of createdStatements) {
      const meta = generatePublishMeta({ statement: stmt, politician: polForMeta, attributes: attrObjects, siteUrl });
      const qRes = await fetch(`${base}/publishQueue`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fields: toFsFields({
            statementId: stmt.id,
            politicianId: polId,
            videoUrl: stmt.videoUrl,
            videoType: stmt.videoType,
            status: 'Pendiente',
            platforms: ['youtube'],
            title: meta.title,
            description: meta.description,
            hashtags: meta.hashtags,
            tags: meta.tags,
            scheduledAt: null,
            publishedAt: null,
            results: {},
            error: null,
            createdAt: now,
            updatedAt: now,
          }),
        }),
      });
      if (!qRes.ok) throw new Error(`Error encolando clip: ${await qRes.text()}`);
      queued += 1;
    }
  }

  console.log(`\n🎉 Importación completa → ${siteUrl.replace(/\/$/, '')}/perfiles/${polId}`);
  console.log(`   Clips creados: ${createdStatements.length} | Pendientes de video: ${pendingSuggested.length} | Encolados: ${queued}`);
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
