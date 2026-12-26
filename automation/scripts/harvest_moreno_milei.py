"""Cosecha masiva deduplicada en YouTube (Costo $0 en filtro) para Moreno vs. Milei (2023–2026 + Rosemblat).

Aplica Capas 1+2+3 (ID canónico + prioridad entrevistas largas + huella de transcripción Containment)
y devuelve un JSON limpio con los videos únicos listos para cargar en NotebookLM.

Uso:
    python automation/scripts/harvest_moreno_milei.py --max-unique 14
"""

from __future__ import annotations

import argparse
import json
import logging
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.youtube_dedup import (  # noqa: E402
    TranscriptDedupIndex,
    fetch_youtube_transcript_text,
    prioritize_long_interviews,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("votoclaro.harvest")

QUERIES = [
    ("milei_rosemblat", "ytsearch6:Javier Milei Pedro Rosemblat entrevista completa"),
    ("moreno_2023", "ytsearch10:Guillermo Moreno sobre Milei 2023 entrevista completa"),
    ("moreno_2024_2025", "ytsearch10:Guillermo Moreno economia Milei 2024 2025 entrevista completa"),
    ("moreno_2026", "ytsearch10:Guillermo Moreno Milei 2026 entrevista completa"),
]


def search_yt(query: str) -> list[dict[str, Any]]:
    proc = subprocess.run(
        [sys.executable, "-m", "yt_dlp", "--dump-json", "--flat-playlist", "--no-warnings", query],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=50,
    )
    out: list[dict[str, Any]] = []
    if proc.returncode != 0:
        return out
    for line in (proc.stdout or "").splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            info = json.loads(line)
            if info.get("id") and info.get("title"):
                out.append(info)
        except json.JSONDecodeError:
            continue
    return out


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-unique", type=int, default=14)
    parser.add_argument("--min-duration", type=int, default=420, help="Duración mínima en segundos (default 7 min)")
    parser.add_argument(
        "--index-path",
        type=str,
        default="automation/output/dedup_index/moreno_vs_milei.json",
    )
    parser.add_argument(
        "--out-json",
        type=str,
        default="automation/output/dedup_index/moreno_vs_milei_batch.json",
    )
    args = parser.parse_args()

    idx = TranscriptDedupIndex(Path(args.index_path))
    raw_by_id: dict[str, dict[str, Any]] = {}

    for tag, q in QUERIES:
        found = search_yt(q)
        logger.info("Frente '%s': %d resultados crudos en YouTube.", tag, len(found))
        for item in found:
            vid = str(item["id"]).strip()
            if vid not in raw_by_id:
                item["_tag"] = tag
                raw_by_id[vid] = item

    # Capa 2: entrevistas completas primero
    ordered = prioritize_long_interviews(list(raw_by_id.values()))
    approved: list[dict[str, Any]] = []
    blocked: list[dict[str, Any]] = []

    # Garantizamos incluir al menos la entrevista principal de Milei con Rosemblat primero
    rosemblat_first = [x for x in ordered if x.get("_tag") == "milei_rosemblat"]
    others = [x for x in ordered if x.get("_tag") != "milei_rosemblat"]
    ordered = rosemblat_first + others

    for info in ordered:
        if len(approved) >= args.max_unique:
            break
        vid = str(info["id"]).strip()
        title = str(info.get("title") or "").strip()
        dur = int(info.get("duration") or 0)
        channel = str(info.get("channel") or info.get("uploader") or "YouTube").strip()
        tag = str(info.get("_tag") or "")

        if dur > 0 and dur < args.min_duration:
            blocked.append({"id": vid, "title": title, "duration": dur, "reason": "clip_corto_descartado_capa2"})
            continue

        transcript = fetch_youtube_transcript_text(vid)
        match = idx.check_duplicate(video_id=vid, raw_transcript=transcript, duration_sec=dur)
        if match.is_duplicate:
            blocked.append(
                {
                    "id": vid,
                    "title": title,
                    "duration": dur,
                    "reason": match.reason,
                    "containment": match.containment,
                    "matched_id": match.matched_video_id,
                    "matched_title": match.matched_title,
                }
            )
            logger.info("BLOQUEADO ($0 tokens) [%s %.0f%%]: %s", match.reason, match.containment * 100, title[:70])
            continue

        n_hashes = idx.register(
            video_id=vid,
            title=title,
            raw_transcript=transcript,
            duration_sec=dur,
            channel=channel,
        )
        approved.append(
            {
                "id": vid,
                "url": f"https://www.youtube.com/watch?v={vid}",
                "title": title,
                "channel": channel,
                "duration_min": round(dur / 60.0, 1) if dur else 0,
                "tag": tag,
                "shingles_indexed": n_hashes,
            }
        )
        logger.info("APROBADO [%.1f min | %d hashes]: %s", dur / 60.0 if dur else 0, n_hashes, title[:70])

    idx.save()
    report = {
        "total_raw_unique_ids": len(raw_by_id),
        "approved_count": len(approved),
        "blocked_count": len(blocked),
        "approved": approved,
        "blocked": blocked,
    }
    out_path = Path(args.out_json)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nRESUMEN COSECHA: crudos={len(raw_by_id)} | aprobados={len(approved)} | bloqueados($0)={len(blocked)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
