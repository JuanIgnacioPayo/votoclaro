# VotoClaro

**Lo que dicen, en video.** Aplicación web *mobile-first* (formato vertical 9:16) para explorar declaraciones verificables de figuras políticas —con fecha, cita textual y fuente— y administrar una cola de publicación automatizada hacia **YouTube Shorts** y otras redes sociales, con infraestructura de **costo $0**.

- **Producción (Firebase Hosting):** https://votoclaro-app.web.app
- **Proyecto Firebase:** `votoclaro-app` (Plan Spark gratuito · Firestore en `southamerica-east1`)

---

## Funcionalidades del MVP

1. **Feed Vertical (9:16) — `/`**
   - Scroll tipo Reels/Shorts con `scroll-snap`, reproducción automática del clip visible y soporte para **YouTube Shorts / YouTube** (embed sin cookies) y archivos **MP4**.
   - Filtros rápidos por figura política y por atributo, compartir nativo (Web Share API / portapapeles), enlace a la fuente original y atajos de teclado en desktop (`↑`/`↓` o `j`/`k`, `m` para silenciar).
2. **Perfiles Verificables — `/perfiles` y `/perfiles/:id`**
   - Directorio con buscador (nombre, partido, cargo, distrito) y filtro por atributo.
   - Ficha detallada con atributos asignados y contador de respaldo. Al tocar un atributo, se filtran y reproducen exactamente las declaraciones en video que respaldan ese atributo.
3. **Estudio / Panel de Carga — `/estudio`**
   - Alta y edición de **Perfiles**, **Atributos** y **Clips** vinculados a atributos específicos.
   - **Cola de publicación** (`Pendiente` → `Programado` → `Publicado`) con generación automática de título (≤ 100 caracteres con `#Shorts`), descripción estructurada (cita, figura, fecha, fuente, enlace al perfil) y hashtags.
   - Incluye un **modo demo local** en el Estudio (guardado en `localStorage`) para probar el flujo completo sin configurar cuentas admin, manteniendo Firestore protegido en producción.

---

## Stack (Costo $0)

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + Vite + Tailwind CSS v4 + React Router + Lucide Icons |
| Base de datos | Cloud Firestore (plan Spark) |
| Hosting | Firebase Hosting (plan Spark) |
| Autenticación | Firebase Authentication (Email/Password) + colección `/admins/{uid}` |
| Publicación automatizada | GitHub Actions (`cron` horario) + `scripts/youtube-publisher.mjs` (Node 20+ nativo, cero dependencias externas) → **YouTube Data API v3** + Webhook opcional |

---

## Desarrollo local

```bash
npm install
cp .env.example .env
# Completá las variables VITE_FIREBASE_* de tu Web App en .env
npm run dev
```

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Levanta el servidor local de Vite |
| `npm run build` | Genera el bundle de producción en `dist/` |
| `npm run deploy` | Compila y despliega Hosting + reglas/índices de Firestore |
| `npm run youtube:token` | Flujo OAuth 2.0 local para obtener `YOUTUBE_REFRESH_TOKEN` |
| `npm run youtube:publish` | Ejecuta el publicador de cola (acepta `--dry-run` y `--limit=5`) |

---

## Seguridad y alta de editores (Estudio en producción)

Las reglas en [`firestore.rules`](./firestore.rules) permiten **lectura pública** de `politicians`, `attributes` y `statements`, y restringen **todas las escrituras** y la lectura de `publishQueue` a usuarios autenticados cuyo UID exista en la colección `admins/{uid}`.

Para habilitar tu usuario administrador en `votoclaro-app`:

1. En [Firebase Console → Authentication](https://console.firebase.google.com/project/votoclaro-app/authentication/providers), habilitá el proveedor **Correo electrónico y contraseña** y creá tu usuario editor.
2. Copiá el **UID** del usuario creado.
3. En [Firebase Console → Firestore](https://console.firebase.google.com/project/votoclaro-app/firestore/databases/-default-/data), creá la colección `admins` y agregá un documento con **ID igual a tu UID** (por ejemplo con el campo `role: "admin"`).
4. Iniciá sesión en `/estudio` con ese email y contraseña.

---

## Variables de entorno y credenciales OAuth de YouTube Data API v3

> Nunca commitees el archivo `.env` ni archivos JSON de cuentas de servicio. En producción, cargá las credenciales como **Secrets** en GitHub (`Settings → Secrets and variables → Actions`).

### 1. Variables del Frontend (`.env` local)

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Sí | API key pública de la Web App de Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | Sí | Dominio de Auth (`votoclaro-app.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Sí | ID del proyecto (`votoclaro-app`) |
| `VITE_FIREBASE_STORAGE_BUCKET` | Sí | Bucket de Storage (`votoclaro-app.firebasestorage.app`) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sí | Sender ID de Firebase |
| `VITE_FIREBASE_APP_ID` | Sí | App ID de la Web App |
| `VITE_PUBLIC_SITE_URL` | No | URL pública incluida en las descripciones de YouTube (`https://votoclaro-app.web.app`) |

### 2. Variables / GitHub Secrets para publicar en YouTube Shorts y redes

| Variable / Secret | Obligatoria | Descripción |
| --- | --- | --- |
| `YOUTUBE_CLIENT_ID` | Sí (para YouTube) | OAuth 2.0 Client ID creado en Google Cloud Console |
| `YOUTUBE_CLIENT_SECRET` | Sí (para YouTube) | OAuth 2.0 Client Secret correspondiente |
| `YOUTUBE_REFRESH_TOKEN` | Sí (para YouTube) | Refresh token con scope `https://www.googleapis.com/auth/youtube.upload` |
| `YOUTUBE_PRIVACY_STATUS` | No | `private` (default seguro), `unlisted` o `public` |
| `YOUTUBE_CATEGORY_ID` | No | Categoría de YouTube (`25` = *News & Politics*, valor por defecto) |
| `FIREBASE_SERVICE_ACCOUNT` | Sí (para el worker) | JSON completo (en una sola línea) de la cuenta de servicio de Firebase con permisos sobre Firestore |
| `SOCIAL_WEBHOOK_URL` | No | Webhook (Make, n8n o Zapier) para replicar el clip en TikTok, Instagram Reels o X |
| `PUBLIC_SITE_URL` | No | Variable de repositorio (Actions *Variables*) con la URL pública de VotoClaro |

### Cómo obtener las credenciales OAuth de YouTube Data API v3

1. Entrá a [Google Cloud Console](https://console.cloud.google.com/) (podés usar el mismo proyecto `votoclaro-app`) y habilitá **YouTube Data API v3**.
2. En **APIs y servicios → Pantalla de consentimiento de OAuth**:
   - Configurá tipo **Externo** (en modo *Testing* agregá el correo propietario del canal como usuario de prueba; tené en cuenta que en modo *Testing* los refresh tokens vencen a los 7 días hasta publicar la app o pasar verificación).
   - Agregá el scope `https://www.googleapis.com/auth/youtube.upload`.
3. En **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth**:
   - Tipo de aplicación: **Aplicación web**.
   - URI de redirección autorizada: `http://localhost:3333/oauth2callback`.
   - Copiá `YOUTUBE_CLIENT_ID` y `YOUTUBE_CLIENT_SECRET` en tu `.env` local.
4. Ejecutá localmente:
   ```bash
   npm run youtube:token
   ```
   Abrí la URL que imprime la consola, autorizá el canal de YouTube de VotoClaro y copiá el `YOUTUBE_REFRESH_TOKEN` generado.
5. Para generar `FIREBASE_SERVICE_ACCOUNT`:
   - En [Firebase Console → Configuración del proyecto → Cuentas de servicio](https://console.firebase.google.com/project/votoclaro-app/settings/serviceaccounts/adminsdk), clic en **Generar nueva clave privada** y pegá el contenido JSON (minificado en una línea) como Secret `FIREBASE_SERVICE_ACCOUNT` en GitHub.
6. Probá sin subir nada usando `--dry-run`:
   ```bash
   node scripts/youtube-publisher.mjs --dry-run
   ```
7. Cargá los secrets en GitHub (`Settings → Secrets and variables → Actions`). El workflow [`.github/workflows/publish-youtube.yml`](./.github/workflows/publish-youtube.yml) se ejecuta automáticamente cada hora y también puede lanzarse manualmente desde la pestaña **Actions**.

> **Notas sobre YouTube Shorts y cuotas gratuitas:**
> - Para que YouTube clasifique el video como Short, el MP4 debe ser vertical (9:16 o cuadrado), durar **≤ 60 s** (o hasta 3 min según formato Shorts vigente) e incluir `#Shorts` en título/descripción (VotoClaro lo agrega automáticamente).
> - La cuota gratuita de YouTube Data API v3 es de **10.000 unidades/día** y cada subida (`videos.insert`) consume **1.600 unidades** (~6 subidas por día). El script limita por defecto a 5 clips por ejecución (`--limit=5`).
> - Sólo se suben a YouTube clips cuyo origen sea un archivo **MP4** accesible por HTTPS; los clips que ya son enlaces de YouTube se omiten en YouTube y pueden igualmente disparar el `SOCIAL_WEBHOOK_URL`.
