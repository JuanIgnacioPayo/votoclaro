#!/usr/bin/env node
/**
 * Publicador automático de la cola `publishQueue` de VotoClaro.
 *
 * - Cero dependencias externas (usa Node 20+ native fetch + node:crypto).
 * - Consulta en Firestore los ítems con status === "Programado" y scheduledAt <= ahora.
 * - Sube clips MP4 a YouTube Shorts vía YouTube Data API v3 (resumable upload).
 * - Opcionalmente dispara SOCIAL_WEBHOOK_URL (Make / n8n / Zapier) para TikTok, Reels y X.
 * - Actualiza cada ítem a "Publicado" (con link del Short) o "Error" (con el detalle).
 *
 * Cuota gratuita de YouTube Data API v3: 10.000 unidades/día (cada subida consume ~1.600).
 * Por defecto procesa hasta 5 ítems por corrida (--limit=5).
 *
 * Uso:
 *   node scripts/youtube-publisher.mjs [--dry-run] [--limit=5]
 */

import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePublishMeta } from '../shared/publishMeta.js';

const MAX_VIDEO_BYTES = 256 * 1024 * 1024; // 256 MB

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
const DRY_RUN = args.includes('--dry-run') || process.env.DRY_RUN === 'true';
const limitArg = args.find((a) => a.startsWith('--limit='));
const LIMIT = Math.max(1, Math.min(10, Number(limitArg?.split('=')[1] || process.env.PUBLISH_LIMIT || 5)));

/* ─────────────────────── Helpers de Service Account / Firestore REST ─────────────────────── */

function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  if (raw.startsWith('{')) return JSON.parse(raw);
  return JSON.parse(fs.readFileSync(raw, 'utf8'));
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

async function getGoogleServiceToken(sa, scope) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(
    JSON.stringify({
      iss: sa.client_email,
      scope,
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(sa.private_key, 'base64url');
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`No se pudo autenticar con Firebase Service Account (${res.status}): ${data.error_description || data.error}`);
  }
  return data.access_token;
}

function fromFsValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(fromFsValue);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields ?? {})) out[k] = fromFsValue(val);
    return out;
  }
  return null;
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

function docFromFs(doc) {
  const out = { id: doc.name.split('/').pop() };
  for (const [k, val] of Object.entries(doc.fields ?? {})) out[k] = fromFsValue(val);
  return out;
}

class FirestoreRest {
  constructor(projectId, token) {
    this.base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
    this.token = token;
  }

  async req(pathSuffix, options = {}) {
    const res = await fetch(`${this.base}${pathSuffix}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error(`Firestore ${res.status}: ${json?.error?.message || text}`);
    return json;
  }

  async getDoc(collection, id) {
    try {
      const doc = await this.req(`/${collection}/${encodeURIComponent(id)}`);
      return docFromFs(doc);
    } catch {
      return null;
    }
  }

  async listCollection(collection) {
    const data = await this.req(`/${collection}?pageSize=200`);
    return (data.documents ?? []).map(docFromFs);
  }

  async getDueQueueItems(limit) {
    const nowIso = new Date().toISOString();
    const rows = await this.req(':runQuery', {
      method: 'POST',
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'publishQueue' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'Programado' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'scheduledAt' },
                    op: 'LESS_THAN_OR_EQUAL',
                    value: { timestampValue: nowIso },
                  },
                },
              ],
            },
          },
          orderBy: [{ field: { fieldPath: 'scheduledAt' }, direction: 'ASCENDING' }],
          limit,
        },
      }),
    });
    return rows.filter((r) => r.document).map((r) => docFromFs(r.document));
  }

  async patchDoc(collection, id, fieldsObj) {
    const keys = Object.keys(fieldsObj);
    const mask = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
    const fields = {};
    for (const [k, v] of Object.entries(fieldsObj)) fields[k] = toFsValue(v);
    await this.req(`/${collection}/${encodeURIComponent(id)}?${mask}`, {
      method: 'PATCH',
      body: JSON.stringify({ fields }),
    });
  }
}

/* ─────────────────────── YouTube Data API v3 ─────────────────────── */

async function getYouTubeAccessToken() {
  const { YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN } = process.env;
  if (!YOUTUBE_CLIENT_ID || !YOUTUBE_CLIENT_SECRET || !YOUTUBE_REFRESH_TOKEN) {
    throw new Error('Faltan credenciales OAuth de YouTube (YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN).');
  }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: YOUTUBE_CLIENT_ID,
      client_secret: YOUTUBE_CLIENT_SECRET,
      refresh_token: YOUTUBE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Error al refrescar token de YouTube (${res.status}): ${data.error_description || data.error}`);
  }
  return data.access_token;
}

function isPrivateOrReservedIp(ip) {
  const clean = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  const kind = net.isIP(clean);
  if (kind === 4) {
    const [a, b] = clean.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  if (kind === 6) {
    const low = clean.toLowerCase();
    return low === '::' || low === '::1' || low.startsWith('fe80:') || low.startsWith('fc') || low.startsWith('fd');
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('URL de video inválida.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Sólo se permiten URLs HTTP/HTTPS para descargar el MP4.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error(`Host bloqueado por política SSRF: ${host}`);
  }
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) throw new Error(`IP privada/reservada bloqueada por política SSRF: ${host}`);
    return parsed;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error(`El host ${host} resuelve a una IP privada o reservada (bloqueado por SSRF).`);
  }
  return parsed;
}

async function downloadMp4(url) {
  let currentUrl = url;
  let res = null;
  for (let hop = 0; hop <= 3; hop += 1) {
    await assertPublicHttpUrl(currentUrl);
    res = await fetch(currentUrl, { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) throw new Error('Redirección sin destino.');
      currentUrl = new URL(loc, currentUrl).toString();
      continue;
    }
    break;
  }
  if (!res || !res.ok) throw new Error(`No se pudo descargar el video (${res?.status ?? 'sin respuesta'}).`);
  const contentType = res.headers.get('content-type') || 'video/mp4';
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_VIDEO_BYTES) throw new Error(`El archivo supera el límite de 256 MB (${Math.round(len / 1e6)} MB).`);

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.byteLength === 0) throw new Error('El archivo de video descargado está vacío.');
  if (buffer.byteLength > MAX_VIDEO_BYTES) throw new Error('El archivo supera el límite de 256 MB.');
  return { buffer, contentType: contentType.startsWith('video/') ? contentType : 'video/mp4' };
}

async function uploadToYouTube({ accessToken, videoUrl, title, description, tags }) {
  const { buffer, contentType } = await downloadMp4(videoUrl);
  const privacyStatus = process.env.YOUTUBE_PRIVACY_STATUS || 'private';
  const categoryId = process.env.YOUTUBE_CATEGORY_ID || '25'; // 25 = News & Politics

  // Asegura #Shorts en el título o descripción
  const safeTitle = /#shorts\b/i.test(title) ? title.slice(0, 100) : `${title.slice(0, 92)} #Shorts`;
  const safeDescription = /#shorts\b/i.test(description) ? description : `${description}\n\n#Shorts`;

  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(buffer.byteLength),
        'X-Upload-Content-Type': contentType,
      },
      body: JSON.stringify({
        snippet: {
          title: safeTitle,
          description: safeDescription,
          tags: Array.isArray(tags) ? tags : ['Shorts', 'VotoClaro'],
          categoryId,
          defaultLanguage: 'es',
        },
        status: {
          privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      }),
    },
  );

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`YouTube init falló (${initRes.status}): ${errText.slice(0, 300)}`);
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) throw new Error('YouTube no devolvió header Location para subida resumable.');

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType,
      'Content-Length': String(buffer.byteLength),
    },
    body: buffer,
  });
  const data = await putRes.json();
  if (!putRes.ok || !data.id) {
    throw new Error(`YouTube upload falló (${putRes.status}): ${JSON.stringify(data).slice(0, 300)}`);
  }
  return {
    videoId: data.id,
    url: `https://youtube.com/shorts/${data.id}`,
    privacyStatus,
  };
}

async function notifyWebhook(payload) {
  const url = process.env.SOCIAL_WEBHOOK_URL?.trim();
  if (!url) return null;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Webhook respondió HTTP ${res.status}`);
  return { delivered: true, status: res.status };
}

/* ─────────────────────── Main ─────────────────────── */

async function main() {
  const sa = loadServiceAccount();
  if (!sa) {
    console.log('⚠️  FIREBASE_SERVICE_ACCOUNT no está configurado. Salteando ejecución.');
    return;
  }

  const fsToken = await getGoogleServiceToken(sa, 'https://www.googleapis.com/auth/datastore');
  const fsClient = new FirestoreRest(sa.project_id, fsToken);

  const dueItems = await fsClient.getDueQueueItems(LIMIT);
  console.log(`[VotoClaro] Ítems listos para publicar: ${dueItems.length} (dry-run=${DRY_RUN}, limit=${LIMIT})`);
  if (dueItems.length === 0) return;

  let ytToken = null;
  const siteUrl = process.env.PUBLIC_SITE_URL || 'https://votoclaro-app.web.app';
  let allAttributes = null;

  for (const item of dueItems) {
    console.log(`→ Procesando ${item.id}: "${item.title}"`);
    try {
      let { title, description, hashtags, tags } = item;

      // Si faltan metadatos, los regenera automáticamente desde la declaración y perfil
      if (!title || !description) {
        const [stmt, pol] = await Promise.all([
          fsClient.getDoc('statements', item.statementId),
          fsClient.getDoc('politicians', item.politicianId),
        ]);
        if (!allAttributes) allAttributes = await fsClient.listCollection('attributes');
        const generated = generatePublishMeta({ statement: stmt ?? {}, politician: pol ?? {}, attributes: allAttributes, siteUrl });
        title = title || generated.title;
        description = description || generated.description;
        hashtags = hashtags?.length ? hashtags : generated.hashtags;
        tags = tags?.length ? tags : generated.tags;
      }

      const platforms = Array.isArray(item.platforms) ? item.platforms : ['youtube'];
      const results = { ...(item.results ?? {}) };

      if (DRY_RUN) {
        console.log(`  [dry-run] Plataformas=${platforms.join(',')} | videoType=${item.videoType} | título="${title}"`);
        continue;
      }

      if (platforms.includes('youtube')) {
        if (item.videoType === 'youtube') {
          results.youtube = { skipped: true, reason: 'El clip ya es un enlace de YouTube.' };
        } else {
          if (!ytToken) ytToken = await getYouTubeAccessToken();
          results.youtube = await uploadToYouTube({
            accessToken: ytToken,
            videoUrl: item.videoUrl,
            title,
            description,
            tags,
          });
          console.log(`  ✅ Subido a YouTube Shorts: ${results.youtube.url}`);
        }
      }

      const otherPlatforms = platforms.filter((p) => p !== 'youtube');
      if (process.env.SOCIAL_WEBHOOK_URL && (otherPlatforms.length > 0 || results.youtube?.videoId)) {
        results.webhook = await notifyWebhook({
          queueId: item.id,
          statementId: item.statementId,
          politicianId: item.politicianId,
          platforms,
          videoUrl: item.videoUrl,
          title,
          description,
          hashtags,
          tags,
          youtube: results.youtube ?? null,
        });
        console.log('  ✅ Webhook de redes notificado');
      }

      const now = new Date();
      await fsClient.patchDoc('publishQueue', item.id, {
        status: 'Publicado',
        title,
        description,
        hashtags: hashtags ?? [],
        tags: tags ?? [],
        results,
        error: null,
        publishedAt: now,
        updatedAt: now,
      });
    } catch (err) {
      console.error(`  ✗ Error en ${item.id}:`, err.message);
      if (!DRY_RUN) {
        await fsClient.patchDoc('publishQueue', item.id, {
          status: 'Error',
          error: err.message.slice(0, 500),
          updatedAt: new Date(),
        });
      }
    }
  }
}

main().catch((err) => {
  console.error('[VotoClaro] Error fatal:', err);
  process.exit(1);
});
