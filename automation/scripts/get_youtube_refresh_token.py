#!/usr/bin/env python3
"""Script auxiliar local (una sola vez) para generar `YOUTUBE_REFRESH_TOKEN` vía OAuth 2.0.

Requisitos:
  1. En Google Cloud Console → APIs y Servicios → Credenciales → OAuth 2.0 (Aplicación de escritorio o Web)
     habilitá YouTube Data API v3 y agregá `http://localhost:8080/` como URI de redirección (si es Web).
  2. Definí `YOUTUBE_CLIENT_ID` y `YOUTUBE_CLIENT_SECRET` en `.env` (o pasá `--client-secrets client_secret.json`).
  3. Ejecutá:
       python automation/scripts/get_youtube_refresh_token.py
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.config import PipelineConfig  # noqa: E402

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]


def _update_env_refresh_token(env_path: Path, refresh_token: str) -> None:
    """Actualiza o agrega YOUTUBE_REFRESH_TOKEN en `.env` localmente sin exponerlo en logs."""
    lines = env_path.read_text(encoding="utf-8").splitlines() if env_path.is_file() else []
    updated = False
    out: list[str] = []
    for line in lines:
        if line.strip().startswith("YOUTUBE_REFRESH_TOKEN="):
            out.append(f"YOUTUBE_REFRESH_TOKEN={refresh_token}")
            updated = True
        else:
            out.append(line)
    if not updated:
        out.append(f"YOUTUBE_REFRESH_TOKEN={refresh_token}")
    env_path.write_text("\n".join(out) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Obtiene YOUTUBE_REFRESH_TOKEN para VotoClaro.")
    parser.add_argument(
        "--client-secrets",
        type=str,
        default="",
        help="Ruta opcional al archivo client_secret_*.json descargado de Google Cloud Console.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8080,
        help="Puerto local para el callback OAuth (default 8080).",
    )
    parser.add_argument(
        "--save-env",
        action="store_true",
        help="Guarda automáticamente el nuevo YOUTUBE_REFRESH_TOKEN en .env.",
    )
    args = parser.parse_args()

    from google_auth_oauthlib.flow import InstalledAppFlow

    if args.client_secrets:
        flow = InstalledAppFlow.from_client_secrets_file(args.client_secrets, scopes=SCOPES)
    else:
        cfg = PipelineConfig.from_env()
        client_id = cfg.youtube_client_id or os.getenv("YOUTUBE_CLIENT_ID", "").strip()
        client_secret = cfg.youtube_client_secret or os.getenv("YOUTUBE_CLIENT_SECRET", "").strip()
        if not client_id or not client_secret:
            print(
                "Error: definí YOUTUBE_CLIENT_ID y YOUTUBE_CLIENT_SECRET en .env "
                "o pasá --client-secrets ruta/al/client_secret.json",
                file=sys.stderr,
            )
            return 1

        client_config = {
            "installed": {
                "client_id": client_id,
                "client_secret": client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [f"http://localhost:{args.port}/"],
            }
        }
        flow = InstalledAppFlow.from_client_config(client_config, scopes=SCOPES)

    creds = flow.run_local_server(
        port=args.port,
        access_type="offline",
        prompt="consent",
    )

    if not creds.refresh_token:
        print(
            "No se recibió refresh_token. Revocá el acceso previo de esta app en tu cuenta Google y reintentá.",
            file=sys.stderr,
        )
        return 1

    if args.save_env:
        _update_env_refresh_token(ROOT_DIR / ".env", creds.refresh_token)
        print("\n✅ YOUTUBE_REFRESH_TOKEN actualizado automáticamente en .env (no se imprime por seguridad).\n")
    else:
        print("\n✅ Token obtenido con éxito. Cargalo como Secret en GitHub (NO lo subas a Git):\n")
        print(f"YOUTUBE_REFRESH_TOKEN={creds.refresh_token}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
