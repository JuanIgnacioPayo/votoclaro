# VotoClaro — Pipeline Autogestionado de Audio + Video (9:16)

Pipeline en Python 3.11+ de **costo \$0** que toma los análisis políticos terminados en Firestore (`politicians/{id}.analysis`), prioriza personajes por coyuntura argentina (RSS a 0 tokens), genera guiones estructurados con **Gemini**, locución en voz argentina con **edge-tts** + subtítulos `.ass` sincronizados, renderiza videos **1080×1920 (9:16)** con **FFmpeg** (sin GPU) y los sube automáticamente a **YouTube Shorts**, dosificando la ejecución según cupo diario/semanal.

---

## Arquitectura del módulo (`/automation`)

| Archivo | Responsabilidad |
| --- | --- |
| `config.py` | Carga de variables de entorno (`.env` / GitHub Secrets) y límites conservadores del Free Tier. |
| `firestore_client.py` | Inicialización Firebase Admin y adaptador al esquema real (`politicians/{id}.analysis` + fallback seguro de `aliases` desde `name` y `manual_boost = 0`). |
| `quota_manager.py` | Control de dosis en `system_config/quota_state`: reset diario a las **05:00 ART** (`00:00 America/Los_Angeles`), pre-vuelo `countTokens + 1200` con freno al **85%**, post-vuelo con `usageMetadata.totalTokenCount` y límite diario de YouTube (`5`/día). |
| `radar_coyuntura.py` | Descarga feeds RSS de política argentina (Google News AR, Infobae, La Nación, Clarín, Ámbito y Página/12) a **0 tokens**, normaliza texto y guarda `coyuntura_score` + `coyuntura_updated_at`. |
| `queue_manager.py` | Lock secuencial estricto (`pipeline_state/current_lock`, 1 personaje a la vez con transacción en Firestore) y máquina de estados idempotente (`video_jobs/{analisisId}`). |
| `script_gen.py` | Llamada única a `gemini-3.5-flash-lite` (`google-genai` + Structured Outputs con Pydantic) para generar `guion_locucion`, `citas_verificables`, `visual_beats` (storyboard Documentary Collage), `titulo_yt`, `descripcion_yt` y `tags`. |
| `tts_generator.py` | Síntesis de voz argentina (`es-AR-TomasNeural` / `es-AR-ElenaNeural`) con `edge-tts`, restauración de puntuación y subtítulos `.ass` por bloques de 3–5 palabras (zona segura Shorts). |
| `tactile_assets.py` | Generación procedural de superficies táctiles (papel prensa, pergamino, kraft, papel oscuro de estudio), 4 hojas alternadas *broadsheet/ledger* y tarjetas Polaroid envejecidas. |
| `foley_synth.py` | Síntesis procedural de Foley documental (`whoosh`, `paper_rip`, `stamp_slam`, `marker_slash`, `typewriter`, `page_flip`, `thud`, `shutter`) + mezcla broadcast `-14 LUFS` con *sidechain ducking*. |
| `style_grade.py` | Acabado analógico forense calibrado: **Look A** (10fps Editorial Archival CRT con scanlines sinusoidales 240p y aberración RGB) y **Look B** (12fps Archivo/Pergamino cálido). |
| `collage_renderer.py` | Motor principal **Documentary Collage Motion** (HyperFrames + GSAP 3 + entradas físicas + Speed-Blur Seam Law + Foley + grading analógico + subtítulos quemados). |
| `video_renderer.py` | Motor legado (Pillow + FFmpeg, disponible con `VIDEO_ENGINE=legacy`) y utilidades compartidas de `ffprobe`. |
| `youtube_uploader.py` | Subida resumable a YouTube Data API v3 con OAuth 2.0 (`privacyStatus` por defecto `"private"`). |
| `main.py` | Orquestador principal con soporte `--dry-run`, `--max-videos` y limpieza automática de temporales. |
| `candidate_ingest.py` | Ingesta automática en la nube a costo \$0: descubre videos reales de YouTube (`yt-dlp`, 0 cuota API), baja transcripciones en español con timestamps (`youtube-transcript-api`), analiza con Gemini bajo `QuotaManager` (freno 85%) + anti-alucinación de URLs y guarda en Firestore. |
| `notebooklm_bridge.py` | Puente local con **NotebookLM real** vía `nlm` CLI / MCP (crea cuaderno, agrega fuentes, ejecuta Prompt Maestro, habilita enlace público y sincroniza a Firestore a 0 tokens Gemini). |
| `scripts/get_youtube_refresh_token.py` | Asistente OAuth 2.0 local para generar `YOUTUBE_REFRESH_TOKEN` por única vez. |

### Colecciones en Firestore
- **Lectura del esquema actual (sin modificar el frontend ni `firestore.rules`):** `politicians/{id}` (lee `name`, `party`, `role`, `district`, `analysis`, y usa fallback automático si faltan `aliases` o `manual_boost`).
- **Estado interno del pipeline (privado por `firestore.rules`, escrito vía Admin SDK):**
  - `system_config/quota_state`
  - `pipeline_state/current_lock`
  - `video_jobs/{analisisId}` (`pendiente` → `guion_generado` → `audio_generado` → `video_renderizado` → `publicado` | `error_manual`)

---

## GitHub Secrets y Variables de Entorno

Cargá los **Secrets** en tu repositorio GitHub (`Settings → Secrets and variables → Actions → Secrets`):

| Secret | Obligatorio | Descripción |
| --- | --- | --- |
| `FIREBASE_SERVICE_ACCOUNT` | Sí | JSON completo (una línea) de la Service Account de `votoclaro-app` *(ya usado por el workflow previo)*. |
| `GEMINI_API_KEY` | Sí | API Key gratuita de Google AI Studio (`aistudio.google.com`). |
| `YOUTUBE_CLIENT_ID` | Sí (producción) | OAuth 2.0 Client ID con YouTube Data API v3 habilitada. |
| `YOUTUBE_CLIENT_SECRET` | Sí (producción) | OAuth 2.0 Client Secret correspondiente. |
| `YOUTUBE_REFRESH_TOKEN` | Sí (producción) | Refresh token generado una sola vez con `get_youtube_refresh_token.py`. |
| `YOUTUBE_PRIVACY_STATUS` | No | `private` (default seguro), `unlisted` o `public`. |

**Variables opcionales** (`Settings → Secrets and variables → Actions → Variables` o en tu `.env` local):

| Variable | Default | Descripción |
| --- | --- | --- |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Modelo Gemini activo para generar el guion estructurado (también soporta `gemini-3.5-flash` o `gemini-flash-latest`). |
| `TTS_VOICE` | `es-AR-TomasNeural` | Voz argentina (`es-AR-TomasNeural` o `es-AR-ElenaNeural`). |
| `DAILY_TOKEN_LIMIT` | `250000` | Límite diario de tokens de Gemini (se frena al `SAFETY_MARGIN`). |
| `WEEKLY_TOKEN_LIMIT` | `1400000` | Límite semanal de tokens de Gemini. |
| `DAILY_RPD_LIMIT` | `20` | Límite diario de requests a Gemini. |
| `YOUTUBE_DAILY_LIMIT` | `5` | Máximo de subidas por día (5 × 1.600 = 8.000 ≤ 10.000 unidades gratis). |
| `SAFETY_MARGIN` | `0.85` | Freno preventivo al 85% del cupo. |
| `YOUTUBE_CATEGORY_ID` | `25` | Categoría de YouTube (`25` = News & Politics). |
| `PUBLIC_SITE_URL` | `https://votoclaro-app.web.app/` | URL incluida en la descripción y pie del video. |
| `VIDEO_ENGINE` | `collage` | `collage` (HyperFrames + GSAP + Foley + grading analógico) o `legacy` (Pillow). |
| `VIDEO_LOOK` | `auto` | `auto` (Look B en *Archivo vs Presente*, Look A en resto), `A` (CRT 10fps) o `B` (Archivo 12fps). |
| `FOLEY_ENABLED` | `true` | Activa Foley documental procedural y cama sonora sutil con *ducking* a `-14 LUFS`. |

---

## Cómo obtener `YOUTUBE_REFRESH_TOKEN` (una sola vez)

```bash
pip install -r automation/requirements.txt
python automation/scripts/get_youtube_refresh_token.py
```
*(También podés pasar `--client-secrets ruta/al/client_secret.json`.)*

---

## Cómo probar en `--dry-run`

### Opción A: Localmente
1. Asegurate de tener **Python 3.11+** y **FFmpeg** instalados (`ffmpeg -version`).
2. Instalá dependencias:
   ```bash
   pip install -r automation/requirements.txt
   ```
3. Configurá `FIREBASE_SERVICE_ACCOUNT` (ruta al `.json` o JSON en una línea) y `GEMINI_API_KEY` en tu `.env` local.
4. Ejecutá:
   ```bash
   python -m automation.main --dry-run
   ```
El video vertical **1080×1920** quedará guardado en `automation/output/<analisisId>/<analisisId>.mp4` sin subir nada a YouTube.

### Opción B: Desde GitHub Actions (sin instalar FFmpeg en tu PC)
1. Cargá al menos `FIREBASE_SERVICE_ACCOUNT` y `GEMINI_API_KEY` en GitHub Secrets.
2. En **Actions → VotoClaro — Pipeline Audio + Video (9:16) → Run workflow**, marcá **`dry_run = true`** y ejecutalo.
3. Al finalizar, descargá el Artifact `votoclaro-short-preview-*` con el `.mp4` listo para previsualizar.

---

## Pruebas unitarias (sin consumir APIs)

```bash
python -m unittest discover -s automation/tests -v
```

---

## Ingesta automática de candidatos (Híbrido — Opción 3)

### A. En la nube (GitHub Actions, 1 clic)
1. Entrá a **Actions → VotoClaro — Ingesta Automática de Candidato (YouTube + Gemini) → Run workflow**.
2. Completá `candidate_name` (y opcionalmente `youtube_urls`, `party`, `role`, `aliases`).
3. Dejá `dry_run = true` la primera vez para revisar el JSON en Artifacts, y luego corrilo con `dry_run = false` para guardarlo directo en Firestore.

Localmente:
```bash
python -m automation.candidate_ingest --name "Nombre Apellido" --dry-run
```

### B. Desde tu PC con NotebookLM real (`nlm` CLI / MCP, 0 tokens de Gemini)
1. Autenticá `nlm` una sola vez: `nlm login`
2. Creá cuaderno, cargá fuentes, analizá y sincronizá en 1 comando:
```bash
python -m automation.notebooklm_bridge --name "Nombre Apellido" --youtube-urls "https://youtu.be/...,https://youtube.com/watch?v=..." --share-public
```
O consultá un cuaderno ya creado:
```bash
python -m automation.notebooklm_bridge --name "Nombre Apellido" --notebook-id <NOTEBOOK_ID>
```
