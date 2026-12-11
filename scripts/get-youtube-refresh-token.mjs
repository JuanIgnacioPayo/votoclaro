#!/usr/bin/env node
/**
 * Obtiene un YOUTUBE_REFRESH_TOKEN mediante OAuth 2.0 (flujo local, sin dependencias).
 *
 * Uso:
 *   1. Completá YOUTUBE_CLIENT_ID y YOUTUBE_CLIENT_SECRET en .env
 *   2. En Google Cloud Console → Credenciales → OAuth 2.0, agregá como URI de redirección:
 *        http://localhost:3333/oauth2callback
 *   3. Ejecutá: npm run youtube:token
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;
const PORT = Number(process.env.OAUTH_PORT || 3333);
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;
const SCOPE = 'https://www.googleapis.com/auth/youtube.upload';

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Faltan YOUTUBE_CLIENT_ID y/o YOUTUBE_CLIENT_SECRET en tu .env o variables de entorno.');
  process.exit(1);
}

const state = crypto.randomBytes(16).toString('hex');
const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
authUrl.searchParams.set('client_id', CLIENT_ID);
authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', SCOPE);
authUrl.searchParams.set('access_type', 'offline');
authUrl.searchParams.set('prompt', 'select_account consent');
if (process.env.YOUTUBE_LOGIN_HINT) {
  authUrl.searchParams.set('login_hint', process.env.YOUTUBE_LOGIN_HINT);
}
authUrl.searchParams.set('state', state);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname !== '/oauth2callback') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Ruta no encontrada.');
      return;
    }

    if (url.searchParams.get('error')) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Autorización cancelada: ${url.searchParams.get('error')}`);
      server.close();
      process.exit(1);
    }

    if (url.searchParams.get('state') !== state) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Error de validación (state inválido).');
      return;
    }

    const code = url.searchParams.get('code');
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.refresh_token) {
      console.error('Error al intercambiar el código por refresh_token:', data);
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('No se recibió refresh_token. Revisá la consola y asegurate de revocar accesos previos si ya autorizaste.');
      server.close();
      process.exit(1);
    }

    console.log('\n✅ Token obtenido con éxito. Guardalo en tus GitHub Secrets (NO lo subas a Git):\n');
    console.log(`YOUTUBE_REFRESH_TOKEN=${data.refresh_token}\n`);

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>¡Listo! Ya podés cerrar esta pestaña y copiar el YOUTUBE_REFRESH_TOKEN de tu terminal.</h2>');
    server.close();
  } catch (err) {
    console.error('Error inesperado:', err);
    res.writeHead(500);
    res.end('Error interno');
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Abrí esta URL en tu navegador e iniciá sesión con el canal de YouTube de VotoClaro:\n');
  console.log(authUrl.toString());
  console.log(`\nEsperando respuesta en ${REDIRECT_URI} ...`);
});
