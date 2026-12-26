"""Sincroniza automáticamente `public/seed/top9-candidates.json` hacia Firestore (idempotente por SHA-256).

Se ejecuta automáticamente desde `automation/vps/auto_update.sh` cada vez que hay un `git push`
para que ningún cambio requiera clics manuales en `/estudio`.

Uso:
    python -m automation.scripts.sync_seed_to_firestore [--force]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import logging
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(".env")

from automation.config import PipelineConfig
from automation.firestore_client import init_firestore

logger = logging.getLogger("votoclaro.sync_seed")

SEED_PATH = Path("public/seed/top9-candidates.json")
STATE_PATH = Path("automation/output/dedup_index/.last_seed_sync.sha256")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="Fuerza la sincronización aunque el hash no haya cambiado.")
    args = parser.parse_args()

    if not SEED_PATH.is_file():
        logger.info("No existe %s; nada que sincronizar.", SEED_PATH)
        return 0

    raw_bytes = SEED_PATH.read_bytes()
    digest = hashlib.sha256(raw_bytes).hexdigest()
    prev = STATE_PATH.read_text(encoding="utf-8").strip() if STATE_PATH.is_file() else ""
    if not args.force and digest == prev:
        logger.info("Seed sin cambios (%s); se omite escritura en Firestore.", digest[:12])
        return 0

    config = PipelineConfig.from_env()
    db = init_firestore(config.firebase_service_account)
    payload = json.loads(raw_bytes.decode("utf-8"))
    now_iso = datetime.now(timezone.utc).isoformat()

    pol_count = 0
    for raw_pol in payload.get("politicians") or []:
        pol = dict(raw_pol)
        pid = str(pol.get("id") or "").strip()
        if not pid:
            continue
        preserve = bool(pol.pop("preserveExistingAnalysis", False))
        cross_patch = pol.pop("crossAccusationsPatch", None)

        if preserve:
            patch: dict = {"displayOrder": pol.get("displayOrder", 7), "updatedAt": now_iso}
            if pol.get("photoUrl"):
                patch["photoUrl"] = pol["photoUrl"]
            if isinstance(cross_patch, list) and cross_patch:
                patch["analysis"] = {"crossAccusations": cross_patch}
            db.collection("politicians").document(pid).set(patch, merge=True)
        else:
            pol["updatedAt"] = now_iso
            db.collection("politicians").document(pid).set(pol, merge=True)
        pol_count += 1

    st_count = 0
    for st in payload.get("statements") or []:
        sid = str(st.get("id") or "").strip()
        if not sid:
            continue
        st_doc = dict(st)
        st_doc["updatedAt"] = now_iso
        db.collection("statements").document(sid).set(st_doc, merge=True)
        st_count += 1

    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(digest, encoding="utf-8")
    logger.info("Firestore sincronizado automáticamente: %d candidatos, %d videos (%s).", pol_count, st_count, digest[:12])
    return 0


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    raise SystemExit(main())
