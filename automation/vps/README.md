# VotoClaro 24/7 Gratis en Oracle Cloud Free Tier

Esta guía deja corriendo **24/7 sin tener tu PC prendida**:
- El chat **Asistente Gemini + NotebookLM** (`/estudio` siempre en verde).
- La **investigación diaria incremental** (`daily_research.py` todos los días a las 06:00 ART).

---

## Paso 1 · Crear tu cuenta gratuita en Oracle Cloud
1. Entrá a https://www.oracle.com/cloud/free/ y creá una cuenta **Always Free** (pide tarjeta solo para verificar identidad; mientras uses recursos marcados como **Always Free**, el costo es **\$0 para siempre**).
2. Elegí una región cercana (ej. *Brazil East - Sao Paulo* o *Chile*).

## Paso 2 · Crear el servidor Ubuntu (Always Free)
1. En la consola de Oracle Cloud, andá a **Compute → Instances → Create Instance**.
2. Nombre: `votoclaro-vps`.
3. **Image:** cambiá a **Canonical Ubuntu 24.04**.
4. **Shape:** elegí una opción con etiqueta **Always Free-eligible**:
   - Recomendada: **Ampere (`VM.Standard.A1.Flex`)** con `2 OCPU` y `12 GB RAM` (gratis de por vida, vuela).
   - Alternativa si no hay stock ARM: **`VM.Standard.E2.1.Micro`** (`1 OCPU`, `1 GB RAM`, también gratis).
5. **SSH keys:** tocá **"Save private key"** (guardá el archivo `.key` en tu PC, ej. `C:\Users\elque\oracle-votoclaro.key`).
6. Tocá **Create** y copiá la **Public IP address** que te asigna.

## Paso 3 · Instalar VotoClaro en 1 comando
Abrí PowerShell en tu PC y conectate al VPS (reemplazá `TU_IP` por la IP pública de Oracle):

```powershell
ssh -i C:\Users\elque\oracle-votoclaro.key ubuntu@TU_IP
```

Una vez adentro del VPS, ejecutá:

```bash
git clone https://github.com/JuanIgnacioPayo/votoclaro.git ~/votoclaro
bash ~/votoclaro/automation/vps/setup_vps.sh
```

*(Si tu repositorio es privado, creá un Personal Access Token de solo lectura en GitHub o subí los archivos desde tu PC con `scp`).*

## Paso 4 · Subir tus credenciales y sesión de NotebookLM (desde tu PC)
Desde PowerShell en tu PC (reemplazando `TU_IP`):

```powershell
# 1. Subir .env y el JSON de Firebase Admin
scp -i C:\Users\elque\oracle-votoclaro.key c:\votoClaro\.env ubuntu@TU_IP:~/votoclaro/.env
scp -i C:\Users\elque\oracle-votoclaro.key "C:\Users\elque\OneDrive\Escritorio\votoclaro-app-firebase-adminsdk-fbsvc-9b979f25a8.json" ubuntu@TU_IP:~/votoclaro/service-account.json

# 2. Subir tu perfil ya logueado de NotebookLM (nlm)
scp -i C:\Users\elque\oracle-votoclaro.key -r "$env:USERPROFILE\.notebooklm-mcp-cli" ubuntu@TU_IP:~/
```

## Paso 5 · Ajustar la ruta de Firebase en `.env` y prender el servicio 24/7
De vuelta en la terminal SSH del VPS:

```bash
sed -i 's|^FIREBASE_SERVICE_ACCOUNT=.*|FIREBASE_SERVICE_ACCOUNT=/home/ubuntu/votoclaro/service-account.json|' ~/votoclaro/.env
sudo systemctl start votoclaro-assistant
sudo systemctl status votoclaro-assistant
```

¡Listo! Entrá a https://votoclaro-app.web.app/estudio desde tu celular: vas a ver **"Agente PC conectado · NotebookLM listo"** funcionando las 24 horas con tu PC apagada.

### Comandos útiles en el VPS
- Ver logs en vivo del chat: `journalctl -u votoclaro-assistant -f`
- Ver log de la búsqueda diaria: `tail -n 50 ~/votoclaro/daily_research.log`
- Renovar cookies de NotebookLM (si vencen después de unas semanas): corré `nlm login` en tu PC y repetí solo el `scp -r "$env:USERPROFILE\.notebooklm-mcp-cli" ubuntu@TU_IP:~/` + `sudo systemctl restart votoclaro-assistant`.
