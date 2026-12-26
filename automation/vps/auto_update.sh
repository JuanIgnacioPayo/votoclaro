#!/usr/bin/env bash
# Auto-actualizador silencioso de VotoClaro en el VPS desde GitHub (`origin/main`).
# Pensado para correr por cron cada 15 minutos (o 1 vez al día):
#   - Si no hay commits nuevos, sale en < 1 segundo sin tocar nada.
#   - Si hay commits nuevos, hace `git pull --ff-only`, actualiza pip si cambió requirements.txt
#     y reinicia `votoclaro-assistant.service` automáticamente.
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/votoclaro}"
cd "$APP_DIR"

git fetch origin main --quiet

LOCAL_SHA="$(git rev-parse HEAD)"
REMOTE_SHA="$(git rev-parse origin/main)"

if [ "$LOCAL_SHA" = "$REMOTE_SHA" ]; then
  exit 0
fi

echo "[$(date -u '+%Y-%m-%dT%H:%M:%SZ')] Actualizando VotoClaro: ${LOCAL_SHA:0:7} -> ${REMOTE_SHA:0:7}"

REQ_CHANGED="$(git diff --name-only "$LOCAL_SHA" "$REMOTE_SHA" -- automation/requirements.txt || true)"
git pull --ff-only origin main --quiet

if [ -n "$REQ_CHANGED" ] && [ -x "$APP_DIR/.venv/bin/pip" ]; then
  echo "[$(date -u '+%Y-%m-%dT%H:%M:%SZ')] Actualizando dependencias Python..."
  "$APP_DIR/.venv/bin/pip" install -q -r "$APP_DIR/automation/requirements.txt"
fi

# Sincroniza automáticamente nuevos candidatos/cruces/videos hacia Firestore si cambió el seed
if [ -x "$APP_DIR/.venv/bin/python" ] && [ -f "$APP_DIR/automation/scripts/sync_seed_to_firestore.py" ]; then
  "$APP_DIR/.venv/bin/python" -m automation.scripts.sync_seed_to_firestore || true
fi

if systemctl list-unit-files | grep -q "votoclaro-assistant.service"; then
  sudo -n systemctl restart votoclaro-assistant 2>/dev/null || sudo systemctl restart votoclaro-assistant || true
  echo "[$(date -u '+%Y-%m-%dT%H:%M:%SZ')] Servicio votoclaro-assistant reiniciado."
fi
