"""Cliente Firebase Admin y adaptador al esquema real de Firestore de VotoClaro.

Esquema verificado en Paso 0 (src/lib/api.js & shared/analysisSchema.js):
- Colección principal de personajes: `politicians/{politicianId}`
  Campos: name, party, role, district, bio, photoUrl, attributeIds, analysis (map)
  Campos auxiliares opcionales del pipeline: aliases (list[str]), manual_boost (num),
  coyuntura_score (int), coyuntura_updated_at (ISO str).
- Los análisis terminados de NotebookLM se almacenan dentro de `politicians/{id}.analysis`:
  - `archiveComparisons[]` (Archivo vs Presente)
  - `axes[]` (6 ejes temáticos; los definidos tienen `clarity != "Sin datos"`)
  - `promises[]` (Verificómetro de promesas)
  - `executiveSummary` + `discourseProfile` + `trajectory` + `notebook`
- También soporta de forma compatible subcolecciones `politicians/{id}/analyses` o
  colección raíz `analyses` si en el futuro se almacenan análisis como documentos independientes.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any


FINISHED_DOC_STATUSES = {"", "terminado", "completado", "finalizado", "ready", "published", "listo"}


@dataclass(frozen=True)
class AnalysisUnit:
    """Unidad atómica de análisis lista para convertirse en un Short 9:16."""

    analisis_id: str
    personaje_id: str
    personaje_nombre: str
    personaje_partido: str
    personaje_cargo: str
    personaje_distrito: str
    kind: str  # archivo_vs_presente | eje_tematico | promesa | resumen_general | documento
    titulo_contexto: str
    payload: dict[str, Any]


def _safe_doc_id(value: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "-", str(value or "").strip()).strip("-")
    return cleaned[:100] or "item"


def init_firestore(service_account_raw: str) -> Any:
    """Inicializa Firebase Admin SDK desde JSON en env var o ruta de archivo."""
    if not service_account_raw:
        raise ValueError(
            "Falta FIREBASE_SERVICE_ACCOUNT (JSON de cuenta de servicio o ruta al archivo .json)."
        )

    import firebase_admin
    from firebase_admin import credentials, firestore

    if not firebase_admin._apps:
        if service_account_raw.lstrip().startswith("{"):
            cred_dict = json.loads(service_account_raw)
            cred = credentials.Certificate(cred_dict)
        else:
            sa_path = Path(service_account_raw)
            if not sa_path.is_file():
                raise FileNotFoundError(f"No se encontró el archivo de Service Account: {sa_path}")
            cred = credentials.Certificate(str(sa_path))
        firebase_admin.initialize_app(cred)

    return firestore.client()


def get_politician_aliases(politician_doc: dict[str, Any]) -> list[str]:
    """Devuelve aliases del personaje con fallback seguro al campo `name` si no existen."""
    raw_aliases = politician_doc.get("aliases")
    if isinstance(raw_aliases, list):
        cleaned = [str(a).strip() for a in raw_aliases if isinstance(a, str) and str(a).strip()]
        if cleaned:
            return list(dict.fromkeys(cleaned))

    name = str(politician_doc.get("name") or politician_doc.get("nombre") or "").strip()
    if not name:
        return []

    aliases = [name]
    parts = [p for p in name.split() if p]
    # Fallback útil: agrega el apellido si tiene al menos 4 caracteres para capturar titulares periodísticos
    if len(parts) >= 2 and len(parts[-1]) >= 4:
        aliases.append(parts[-1])
    return list(dict.fromkeys(aliases))


def get_manual_boost(politician_doc: dict[str, Any]) -> int:
    """Devuelve `manual_boost` con fallback seguro a 0."""
    raw = politician_doc.get("manual_boost", 0)
    try:
        return int(raw or 0)
    except (TypeError, ValueError):
        return 0


def list_politicians(db: Any, collection_name: str = "politicians") -> list[dict[str, Any]]:
    """Lista todos los personajes en Firestore como dicts con clave `id`."""
    results: list[dict[str, Any]] = []
    for snap in db.collection(collection_name).stream():
        data = snap.to_dict() or {}
        data["id"] = snap.id
        results.append(data)
    return results


def get_politician(db: Any, pol_id: str, collection_name: str = "politicians") -> dict[str, Any] | None:
    snap = db.collection(collection_name).document(pol_id).get()
    if not snap.exists:
        return None
    data = snap.to_dict() or {}
    data["id"] = snap.id
    return data


def _extract_embedded_analyses(
    pol_id: str,
    pol_doc: dict[str, Any],
    granularity: str = "items",
) -> list[AnalysisUnit]:
    """Extrae unidades de análisis verificables desde `politicians/{id}.analysis`."""
    analysis = pol_doc.get("analysis")
    if not isinstance(analysis, dict) or not analysis:
        return []

    nombre = str(pol_doc.get("name") or pol_doc.get("nombre") or pol_id).strip()
    partido = str(pol_doc.get("party") or "").strip()
    cargo = str(pol_doc.get("role") or "").strip()
    distrito = str(pol_doc.get("district") or "").strip()
    notebook = analysis.get("notebook") if isinstance(analysis.get("notebook"), dict) else {}

    def _make_unit(suffix: str, kind: str, titulo: str, body: dict[str, Any]) -> AnalysisUnit:
        return AnalysisUnit(
            analisis_id=_safe_doc_id(f"{pol_id}__{suffix}"),
            personaje_id=pol_id,
            personaje_nombre=nombre,
            personaje_partido=partido,
            personaje_cargo=cargo,
            personaje_distrito=distrito,
            kind=kind,
            titulo_contexto=titulo,
            payload={
                "personaje": {"nombre": nombre, "partido": partido, "cargo": cargo, "distrito": distrito},
                "notebook": {
                    "sourcesCount": notebook.get("sourcesCount", 0),
                    "sourcesSummary": notebook.get("sourcesSummary", ""),
                    "analyzedAt": notebook.get("analyzedAt", ""),
                },
                "tipo_analisis": kind,
                **body,
            },
        )

    units: list[AnalysisUnit] = []
    defined_axes = [
        ax
        for ax in (analysis.get("axes") or [])
        if isinstance(ax, dict)
        and str(ax.get("clarity") or "Sin datos").strip().lower() != "sin datos"
        and (str(ax.get("summary") or "").strip() or str(ax.get("quote") or "").strip())
    ]
    comparisons = [
        c
        for c in (analysis.get("archiveComparisons") or [])
        if isinstance(c, dict)
        and (
            str((c.get("before") or {}).get("quote") or "").strip()
            or str((c.get("after") or {}).get("quote") or "").strip()
        )
    ]
    promises = [
        p
        for p in (analysis.get("promises") or [])
        if isinstance(p, dict) and (str(p.get("quote") or "").strip() or str(p.get("title") or "").strip())
    ]
    exec_summary = str(analysis.get("executiveSummary") or "").strip()

    if granularity == "summary":
        if exec_summary or defined_axes or comparisons or promises:
            units.append(
                _make_unit(
                    "resumen_integral",
                    "resumen_general",
                    f"Análisis integral de {nombre}",
                    {
                        "executiveSummary": exec_summary,
                        "trajectory": analysis.get("trajectory") or [],
                        "axes": defined_axes,
                        "archiveComparisons": comparisons[:3],
                        "promises": promises[:4],
                        "discourseProfile": analysis.get("discourseProfile") or {},
                    },
                )
            )
        return units

    # Granularidad "items": prioriza Archivo vs Presente, luego Ejes definidos, luego Promesas y Resumen general
    for idx, cmp_item in enumerate(comparisons, start=1):
        cmp_id = _safe_doc_id(cmp_item.get("id") or f"cmp-{idx}")
        topic = str(cmp_item.get("topic") or "Cambio de postura").strip()
        units.append(
            _make_unit(
                f"archivo__{cmp_id}",
                "archivo_vs_presente",
                f"Archivo vs Presente: {topic}",
                {"comparacion": cmp_item},
            )
        )

    for ax in defined_axes:
        axis_id = _safe_doc_id(ax.get("axisId") or ax.get("label") or "eje")
        label = str(ax.get("label") or axis_id).strip()
        units.append(
            _make_unit(
                f"eje__{axis_id}",
                "eje_tematico",
                f"Postura en {label}",
                {"eje": ax},
            )
        )

    for idx, prom in enumerate(promises, start=1):
        prom_id = _safe_doc_id(prom.get("id") or f"prom-{idx}")
        title = str(prom.get("title") or "Compromiso verificable").strip()
        units.append(
            _make_unit(
                f"promesa__{prom_id}",
                "promesa",
                f"Promesa: {title}",
                {"promesa": prom},
            )
        )

    if exec_summary:
        units.append(
            _make_unit(
                "resumen_general",
                "resumen_general",
                f"Perfil y discurso de {nombre}",
                {
                    "executiveSummary": exec_summary,
                    "trajectory": analysis.get("trajectory") or [],
                    "discourseProfile": analysis.get("discourseProfile") or {},
                    "ejes_definidos": [
                        {"label": a.get("label"), "clarity": a.get("clarity"), "summary": a.get("summary")}
                        for a in defined_axes[:4]
                    ],
                },
            )
        )

    return units


def _extract_standalone_analyses(
    db: Any,
    pol_id: str,
    pol_doc: dict[str, Any],
    collection_name: str = "politicians",
) -> list[AnalysisUnit]:
    """Descubre también documentos independientes en `politicians/{id}/analyses` si existieran."""
    units: list[AnalysisUnit] = []
    nombre = str(pol_doc.get("name") or pol_doc.get("nombre") or pol_id).strip()
    partido = str(pol_doc.get("party") or "").strip()
    cargo = str(pol_doc.get("role") or "").strip()
    distrito = str(pol_doc.get("district") or "").strip()

    try:
        sub_docs = db.collection(collection_name).document(pol_id).collection("analyses").stream()
    except Exception:
        return units

    for snap in sub_docs:
        doc = snap.to_dict() or {}
        status = str(doc.get("status") or "").strip().lower()
        if status and status not in FINISHED_DOC_STATUSES:
            continue
        titulo = str(doc.get("title") or doc.get("titulo") or f"Análisis {snap.id}").strip()
        units.append(
            AnalysisUnit(
                analisis_id=_safe_doc_id(f"{pol_id}__doc__{snap.id}"),
                personaje_id=pol_id,
                personaje_nombre=nombre,
                personaje_partido=partido,
                personaje_cargo=cargo,
                personaje_distrito=distrito,
                kind="documento",
                titulo_contexto=titulo,
                payload={
                    "personaje": {"nombre": nombre, "partido": partido, "cargo": cargo, "distrito": distrito},
                    "tipo_analisis": "documento",
                    "documento": doc,
                },
            )
        )
    return units


def extract_analyses_for_politician(
    db: Any,
    pol_id: str,
    pol_doc: dict[str, Any],
    granularity: str = "items",
    collection_name: str = "politicians",
) -> list[AnalysisUnit]:
    """Devuelve todos los análisis terminados y listos para video de un personaje."""
    embedded = _extract_embedded_analyses(pol_id, pol_doc, granularity=granularity)
    standalone = _extract_standalone_analyses(db, pol_id, pol_doc, collection_name=collection_name)
    seen: set[str] = set()
    merged: list[AnalysisUnit] = []
    for unit in [*embedded, *standalone]:
        if unit.analisis_id not in seen:
            seen.add(unit.analisis_id)
            merged.append(unit)
    return merged
