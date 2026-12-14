#!/usr/bin/env bash
# Instalador automático 24/7 de VotoClaro (Asistente Gemini + NotebookLM + Investigación Diaria)
# Diseñado para Ubuntu 22.04 / 24.04 en Oracle Cloud Free Tier (Always Free) u otro VPS Linux.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/JuanIgnacioPayo/votoclaro.git}"
APP_DIR="${APP_DIR:-$HOME/votoclaro}"
CURRENT_USER="$(whoami)"

echo "==> 0/5 Verificando memoria RAM (crea 2 GB de swap automático en VMs de 1 GB como e2-micro)..."
MEM_MB=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
if [ "$MEM_MB" -lt 2048 ] && [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  echo "    Swap de 2 GB activado."
fi

echo "==> 1/5 Instalando dependencias del sistema (Python, pip, venv, ffmpeg, git)..."
sudo apt-get update -y
sudo apt-get install -y python3 python3-pip python3-venv git ffmpeg curl

echo "==> 2/5 Clonando o actualizando VotoClaro en $APP_DIR..."
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone "$REPO_URL" "$APP_DIR"
fi

echo "==> 3/5 Creando entorno virtual e instalando dependencias Python + nlm CLI..."
python3 -m venv "$APP_DIR/.venv"
"$APP_DIR/.venv/bin/pip" install --upgrade pip
"$APP_DIR/.venv/bin/pip" install -r "$APP_DIR/automation/requirements.txt" notebooklm-mcp-cli

echo "==> 4/5 Configurando servicio systemd 24/7 (votoclaro-assistant)..."
SERVICE_FILE="/etc/systemd/system/votoclaro-assistant.service"
sudo tee "$SERVICE_FILE" >/dev/null <<EOF
[Unit]
Description=VotoClaro Asistente Gemini + NotebookLM (24/7)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$CURRENT_USER
WorkingDirectory=$APP_DIR
Environment=PATH=$APP_DIR/.venv/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=$APP_DIR/.venv/bin/python -m automation.assistant_worker
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable votoclaro-assistant

echo "==> 5/5 Programando investigación diaria (06:00 ART) y auto-actualización desde GitHub (cada 15 min)..."
chmod +x "$APP_DIR/automation/vps/auto_update.sh"
# Permitir reinicio de votoclaro-assistant sin contraseña para el auto-actualizador cron
echo "$CURRENT_USER ALL=(ALL) NOPASSWD: /bin/systemctl restart votoclaro-assistant" | sudo tee /etc/sudoers.d/votoclaro-restart >/dev/null
sudo chmod 440 /etc/sudoers.d/votoclaro-restart

CRON_RESEARCH="0 9 * * * cd $APP_DIR && PATH=$APP_DIR/.venv/bin:/usr/local/bin:/usr/bin:/bin $APP_DIR/.venv/bin/python -m automation.daily_research >> $APP_DIR/daily_research.log 2>&1"
CRON_UPDATE="*/15 * * * * bash $APP_DIR/automation/vps/auto_update.sh >> $APP_DIR/auto_update.log 2>&1"
(
  crontab -l 2>/dev/null | grep -v "automation.daily_research" | grep -v "auto_update.sh" || true
  echo "$CRON_RESEARCH"
  echo "$CRON_UPDATE"
) | crontab -

echo ""
echo "================================================================="
echo "  Instalación lista en $APP_DIR"
echo "================================================================="
echo "Siguientes pasos (1 sola vez):"
echo "  1. Subí tu archivo .env y service-account.json a $APP_DIR"
echo "     (recordá ajustar FIREBASE_SERVICE_ACCOUNT=$APP_DIR/service-account.json en .env)"
echo "  2. Copiá tu sesión de NotebookLM (~/.notebooklm-mcp-cli) desde tu PC"
echo "  3. Iniciá el agente 24/7:"
echo "       sudo systemctl start votoclaro-assistant"
echo "       sudo systemctl status votoclaro-assistant"
echo "================================================================="
