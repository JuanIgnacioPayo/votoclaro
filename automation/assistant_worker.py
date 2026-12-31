"""Worker local híbrido para el chat Admin de VotoClaro (Gemini + NotebookLM + Firestore).

Escucha mensajes pendientes en `assistant_messages` (creados desde `/estudio` en PC o celular),
interpreta las órdenes con Gemini (Function Calling), ejecuta acciones reales en NotebookLM
(`nlm` CLI) y en Firestore de VotoClaro, y devuelve la respuesta en vivo al chat.

Uso:
  python -m automation.assistant_worker              # Loop continuo (ideal mientras la PC está prendida)
  python -m automation.assistant_worker --once       # Procesa mensajes pendientes y sale
"""

from __future__ import annotations

import argparse
import json
import logging
import shutil
import socket
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone
from typing import Any

from automation.candidate_ingest import is_safe_http_url, save_analysis_to_firestore
from automation.config import PipelineConfig
from automation.firestore_client import init_firestore, list_politicians
from automation.notebooklm_bridge import run_nlm_workflow

logger = logging.getLogger("votoclaro.assistant_worker")

COLLECTION_MESSAGES = "assistant_messages"
COLLECTION_REVISIONS = "revision_requests"
COLLECTION_EDITORIAL_INBOX = "editorial_inbox"
VISTOS_POR_JUAN_NOTEBOOK_ID = "de2307a9-810d-48ec-8321-dc572bc736e3"
HEARTBEAT_COLLECTION = "pipeline_state"
HEARTBEAT_DOC = "assistant_worker"

SYSTEM_INSTRUCTION = """Sos el Asistente Editorial de VotoClaro integrado en el panel Admin.
Tu trabajo es ayudar al administrador por chat en español rioplatense claro y conciso.
Podés operar directamente sobre NotebookLM (crear cuadernos, listar cuadernos, agregar fuentes URL/YouTube/texto,
hacer preguntas a cuadernos, iniciar búsquedas e importar análisis de un cuaderno a VotoClaro) y sobre
Firestore de VotoClaro (listar candidatos publicados y encolar candidatos para el pipeline automático).

Reglas importantes:
1. Cuando el usuario te pida algo concreto en NotebookLM o VotoClaro, ejecutá las herramientas necesarias directamente sin pedir confirmación innecesaria.
2. REGLA EDITORIAL PARA NUEVOS CANDIDATOS: Cuando el usuario pida crear, investigar o sumar un candidato a VotoClaro, SIEMPRE priorizá el análisis completo estándar (`votoclaro_enqueue_candidate`, que busca entrevistas públicas y fuentes nuevas en igualdad de condiciones para todos). Si ya existe un cuaderno previo en NotebookLM sobre esa persona, usalo únicamente como complemento adicional (por ejemplo, para consultar citas o sumar fuentes extra), NUNCA como única fuente exclusiva salvo que el usuario lo pida explícitamente.
3. Si `nlm` devuelve un error de sesión/login, indicá claramente que debe ejecutar `nlm login` en la PC.
4. Resumí lo que hiciste con claridad (incluyendo IDs/nombres de cuadernos o candidatos creados).
5. Nunca inventes resultados que no hayan salido de las herramientas."""


def _run_nlm_cmd(args: list[str], timeout: int = 180) -> str:
    """Ejecuta `nlm` sin shell=True y devuelve stdout recortado."""
    if not shutil.which("nlm"):
        raise RuntimeError("No se encontró `nlm` en el PATH de esta PC.")
    cmd = ["nlm", *args]
    logger.info("Ejecutando: %s", " ".join(cmd[:4]))
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    if proc.returncode != 0:
        msg = err or out or f"exit {proc.returncode}"
        if "login" in msg.lower() or "auth" in msg.lower() or "cookie" in msg.lower():
            raise RuntimeError("La sesión de NotebookLM caducó. Ejecutá `nlm login` en tu PC y reintentá.")
        raise RuntimeError(f"Error de NotebookLM ({proc.returncode}): {msg[:500]}")
    return out[:6000] if out else "OK (sin salida de texto)."


def _build_tools(
    db: Any,
    actions_log: list[dict[str, str]],
    on_step: Any | None = None,
) -> list[Any]:
    """Construye las funciones-herramienta que Gemini puede invocar en cada turno."""

    def _start(tool: str, detail: str = "") -> None:
        if callable(on_step):
            on_step("start", tool, detail[:120])

    def _record(tool: str, detail: str, ok: bool = True) -> None:
        actions_log.append({"tool": tool, "detail": detail[:160], "ok": "1" if ok else "0"})
        if callable(on_step):
            on_step("done" if ok else "error", tool, detail[:120])

    def nlm_list_notebooks() -> str:
        """Lista todos los cuadernos (notebooks) disponibles en la cuenta de NotebookLM."""
        _start("NotebookLM: listar cuadernos", "Consultando tus cuadernos")
        try:
            out = _run_nlm_cmd(["notebook", "list"])
            _record("NotebookLM: listar cuadernos", "Cuadernos obtenidos")
            return out
        except Exception as exc:
            _record("NotebookLM: listar cuadernos", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_create_notebook(title: str) -> str:
        """Crea un nuevo cuaderno en NotebookLM con el título indicado."""
        clean = str(title or "").strip()[:120]
        if not clean:
            return "ERROR: El título no puede estar vacío."
        _start("NotebookLM: crear cuaderno", clean)
        try:
            out = _run_nlm_cmd(["notebook", "create", clean])
            _record("NotebookLM: crear cuaderno", clean)
            return out
        except Exception as exc:
            _record("NotebookLM: crear cuaderno", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_describe_notebook(notebook_id: str) -> str:
        """Obtiene el resumen y las fuentes cargadas de un cuaderno de NotebookLM."""
        nb = str(notebook_id or "").strip()
        if not nb:
            return "ERROR: Falta notebook_id."
        _start("NotebookLM: describir cuaderno", nb[:36])
        try:
            out = _run_nlm_cmd(["notebook", "describe", nb])
            _record("NotebookLM: describir cuaderno", nb[:36])
            return out
        except Exception as exc:
            _record("NotebookLM: describir cuaderno", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_add_url_source(notebook_id: str, url: str) -> str:
        """Agrega una URL web o de YouTube como fuente en un cuaderno de NotebookLM."""
        nb = str(notebook_id or "").strip()
        u = str(url or "").strip()
        if not nb or not is_safe_http_url(u):
            return "ERROR: Indicá un notebook_id válido y una URL http/https válida."
        _start("NotebookLM: agregar URL", u[:80])
        try:
            out = _run_nlm_cmd(["source", "add", nb, "--url", u])
            _record("NotebookLM: agregar URL", u[:80])
            return out
        except Exception as exc:
            _record("NotebookLM: agregar URL", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_add_text_source(notebook_id: str, title: str, text: str) -> str:
        """Agrega un texto o transcripción como fuente en un cuaderno de NotebookLM."""
        nb = str(notebook_id or "").strip()
        t = str(title or "Nota").strip()[:100]
        body = str(text or "").strip()
        if not nb or not body:
            return "ERROR: Faltan notebook_id o texto."
        _start("NotebookLM: agregar texto", t)
        try:
            out = _run_nlm_cmd(["source", "add", nb, "--title", t, "--text", body])
            _record("NotebookLM: agregar texto", t)
            return out
        except Exception as exc:
            _record("NotebookLM: agregar texto", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_query_notebook(notebook_id: str, question: str) -> str:
        """Hace una pregunta sobre las fuentes cargadas en un cuaderno de NotebookLM."""
        nb = str(notebook_id or "").strip()
        q = str(question or "").strip()
        if not nb or not q:
            return "ERROR: Faltan notebook_id o pregunta."
        _start("NotebookLM: consultar cuaderno", q[:80])
        try:
            out = _run_nlm_cmd(["notebook", "query", nb, q], timeout=240)
            _record("NotebookLM: consultar cuaderno", q[:80])
            return out
        except Exception as exc:
            _record("NotebookLM: consultar cuaderno", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_start_research(notebook_id: str, query: str) -> str:
        """Inicia una investigación web automática dentro de un cuaderno de NotebookLM."""
        nb = str(notebook_id or "").strip()
        q = str(query or "").strip()
        if not nb or not q:
            return "ERROR: Faltan notebook_id o consulta de investigación."
        _start("NotebookLM: iniciar investigación", q[:80])
        try:
            out = _run_nlm_cmd(["research", "start", q, "--notebook-id", nb], timeout=180)
            _record("NotebookLM: iniciar investigación", q[:80])
            return out
        except Exception as exc:
            _record("NotebookLM: iniciar investigación", str(exc), ok=False)
            return f"ERROR: {exc}"

    def nlm_import_to_votoclaro(name: str, notebook_id: str, party: str = "", role: str = "") -> str:
        """Analiza un cuaderno existente de NotebookLM con el esquema VotoClaro y lo publica en Firestore."""
        clean_name = str(name or "").strip()
        nb = str(notebook_id or "").strip()
        if len(clean_name) < 2 or not nb:
            return "ERROR: Indicá nombre del candidato y notebook_id."
        _start("VotoClaro: importar desde NotebookLM", clean_name)
        try:
            parsed, _, nb_url, sources_count = run_nlm_workflow(
                name=clean_name,
                party=str(party or "").strip(),
                role=str(role or "").strip(),
                notebook_id=nb,
            )
            pol_id = save_analysis_to_firestore(db, parsed)
            _record("VotoClaro: importar desde NotebookLM", f"{clean_name} → /perfiles/{pol_id}")
            return json.dumps(
                {
                    "ok": True,
                    "politicianId": pol_id,
                    "name": clean_name,
                    "notebookUrl": nb_url,
                    "sourcesCount": sources_count,
                },
                ensure_ascii=False,
            )
        except Exception as exc:
            _record("VotoClaro: importar desde NotebookLM", str(exc), ok=False)
            return f"ERROR: {exc}"

    def votoclaro_list_politicians() -> str:
        """Lista los candidatos actualmente publicados en Firestore de VotoClaro."""
        _start("VotoClaro: listar candidatos", "Leyendo Firestore")
        try:
            pols = list_politicians(db)
            summary = []
            for p in pols:
                axes = (p.get("analysis") or {}).get("axes") or []
                defined = sum(1 for a in axes if a.get("clarity") and a.get("clarity") != "Sin datos")
                summary.append(
                    {
                        "id": p.get("id"),
                        "name": p.get("name"),
                        "party": p.get("party"),
                        "definedAxes": defined,
                        "totalAxes": len(axes) or 6,
                    }
                )
            _record("VotoClaro: listar candidatos", f"{len(summary)} candidatos")
            return json.dumps(summary, ensure_ascii=False)
        except Exception as exc:
            _record("VotoClaro: listar candidatos", str(exc), ok=False)
            return f"ERROR: {exc}"

    def votoclaro_enqueue_candidate(candidate_name: str, party: str = "", youtube_urls: str = "") -> str:
        """Encola un candidato en `ingest_requests` para investigación automática y generación de videos."""
        clean = str(candidate_name or "").strip()
        if len(clean) < 2:
            return "ERROR: El nombre del candidato debe tener al menos 2 caracteres."
        _start("VotoClaro: encolar candidato", clean)
        try:
            from firebase_admin import firestore as fb_fs

            ref = db.collection("ingest_requests").document()
            ref.set(
                {
                    "candidateName": clean,
                    "party": str(party or "").strip(),
                    "youtubeUrls": str(youtube_urls or "").strip(),
                    "status": "pendiente",
                    "requestedBy": "assistant_worker",
                    "createdAt": fb_fs.SERVER_TIMESTAMP,
                }
            )
            _record("VotoClaro: encolar candidato", clean)
            return json.dumps({"ok": True, "requestId": ref.id, "candidateName": clean}, ensure_ascii=False)
        except Exception as exc:
            _record("VotoClaro: encolar candidato", str(exc), ok=False)
            return f"ERROR: {exc}"

    return [
        nlm_list_notebooks,
        nlm_create_notebook,
        nlm_describe_notebook,
        nlm_add_url_source,
        nlm_add_text_source,
        nlm_query_notebook,
        nlm_start_research,
        nlm_import_to_votoclaro,
        votoclaro_list_politicians,
        votoclaro_enqueue_candidate,
    ]


def _update_heartbeat(db: Any, config: PipelineConfig, status: str = "online") -> None:
    try:
        db.collection(HEARTBEAT_COLLECTION).document(HEARTBEAT_DOC).set(
            {
                "status": status,
                "lastSeenAt": datetime.now(timezone.utc).isoformat(),
                "model": config.gemini_model,
                "notebooklmReady": bool(shutil.which("nlm")),
                "hostname": socket.gethostname()[:60],
            },
            merge=True,
        )
    except Exception as exc:
        logger.warning("No se pudo actualizar heartbeat: %s", exc)


def _load_recent_history(db: Any, limit: int = 12) -> list[dict[str, Any]]:
    docs = []
    for snap in db.collection(COLLECTION_MESSAGES).stream():
        d = snap.to_dict() or {}
        d["id"] = snap.id
        ts = d.get("createdAt")
        sort_key = ts.isoformat() if hasattr(ts, "isoformat") else str(ts or "")
        d["_sort"] = sort_key
        docs.append(d)
    docs.sort(key=lambda x: x["_sort"])
    return docs[-limit:]


def _process_pending_messages(db: Any, config: PipelineConfig) -> int:
    from firebase_admin import firestore as fb_fs
    from google import genai
    from google.genai import types

    all_msgs = []
    for snap in db.collection(COLLECTION_MESSAGES).stream():
        d = snap.to_dict() or {}
        d["id"] = snap.id
        ts = d.get("createdAt")
        d["_sort"] = ts.isoformat() if hasattr(ts, "isoformat") else str(ts or "")
        all_msgs.append(d)

    all_msgs.sort(key=lambda x: x["_sort"])
    pending = [m for m in all_msgs if m.get("role") == "user" and m.get("status") == "pending"]
    if not pending:
        return 0

    if not config.gemini_api_key:
        raise RuntimeError("Falta GEMINI_API_KEY en .env para ejecutar el asistente.")

    client = genai.Client(api_key=config.gemini_api_key)
    processed = 0

    for msg in pending:
        msg_id = msg["id"]
        user_text = str(msg.get("text") or "").strip()
        logger.info("Procesando mensaje %s: %s", msg_id, user_text[:80])

        steps_state: list[dict[str, str]] = [
            {"title": "Analizar pedido con Gemini", "detail": user_text[:80], "status": "in_progress"}
        ]

        def _push_progress(current_label: str) -> None:
            try:
                db.collection(COLLECTION_MESSAGES).document(msg_id).set(
                    {
                        "status": "processing",
                        "progress": {
                            "currentStep": current_label[:120],
                            "steps": steps_state[-12:],
                            "updatedAt": datetime.now(timezone.utc).isoformat(),
                        },
                    },
                    merge=True,
                )
            except Exception:
                pass

        def _on_step(event: str, tool_title: str, detail: str) -> None:
            if event == "start":
                for st in steps_state:
                    if st["status"] == "in_progress":
                        st["status"] = "done"
                steps_state.append({"title": tool_title, "detail": detail, "status": "in_progress"})
                _push_progress(f"{tool_title}…")
            else:
                for st in reversed(steps_state):
                    if st["title"] == tool_title and st["status"] == "in_progress":
                        st["status"] = "done" if event == "done" else "error"
                        if detail:
                            st["detail"] = detail
                        break
                steps_state.append(
                    {"title": "Evaluar resultados con Gemini", "detail": "Preparando siguiente paso o respuesta", "status": "in_progress"}
                )
                _push_progress("Evaluando resultados con Gemini…")

        _push_progress("Analizando tu pedido con Gemini…")

        actions_log: list[dict[str, str]] = []
        tools = _build_tools(db, actions_log, on_step=_on_step)

        # Historial reciente previo a este mensaje
        history = [m for m in all_msgs if m["id"] != msg_id and m.get("status") == "done"][-10:]
        contents: list[Any] = []
        for h in history:
            role = "model" if h.get("role") == "assistant" else "user"
            txt = str(h.get("text") or "").strip()
            if txt:
                contents.append(types.Content(role=role, parts=[types.Part.from_text(text=txt)]))
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=user_text)]))

        try:
            response = client.models.generate_content(
                model=config.gemini_model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    tools=tools,
                    temperature=0.3,
                ),
            )
            reply_text = (response.text or "").strip() or "Listo, completé la acción solicitada."
            db.collection(COLLECTION_MESSAGES).document().set(
                {
                    "role": "assistant",
                    "text": reply_text[:8000],
                    "actions": actions_log,
                    "replyTo": msg_id,
                    "status": "done",
                    "createdAt": fb_fs.SERVER_TIMESTAMP,
                }
            )
            for st in steps_state:
                if st["status"] == "in_progress":
                    st["status"] = "done"
            db.collection(COLLECTION_MESSAGES).document(msg_id).set(
                {
                    "status": "done",
                    "progress": {
                        "currentStep": "Completado",
                        "steps": steps_state[-12:],
                        "updatedAt": datetime.now(timezone.utc).isoformat(),
                    },
                },
                merge=True,
            )
            processed += 1
        except Exception as exc:
            logger.exception("Error procesando mensaje %s", msg_id)
            err_msg = str(exc)[:600]
            db.collection(COLLECTION_MESSAGES).document().set(
                {
                    "role": "assistant",
                    "text": f"No pude completar la acción: {err_msg}",
                    "actions": actions_log,
                    "replyTo": msg_id,
                    "status": "error",
                    "createdAt": fb_fs.SERVER_TIMESTAMP,
                }
            )
            db.collection(COLLECTION_MESSAGES).document(msg_id).set(
                {"status": "error", "errorMessage": err_msg}, merge=True
            )
            processed += 1

    return processed


def _enrich_notebook_for_revision(nb_id: str, pol_name: str, claim_title: str) -> str:
    """Usa NotebookLM fast research ($0) para buscar e importar nuevas fuentes web sobre el tema objetado."""
    import re

    query = f"{pol_name} {claim_title[:85]} datos oficiales INDEC BCRA OPC CIJ".strip()
    try:
        start_out = _run_nlm_cmd(
            ["research", "start", query, "--notebook-id", nb_id, "--mode", "fast", "--force"],
            timeout=90,
        )
        m_task = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", start_out, re.I)
        task_id = m_task.group(1) if m_task else ""
        # Esperar a que termine la búsqueda rápida (máx ~40s)
        _run_nlm_cmd(["research", "status", nb_id, "--max-wait", "40"], timeout=60)
        import_args = ["research", "import", nb_id]
        if task_id:
            import_args.append(task_id)
        imp_out = _run_nlm_cmd(import_args, timeout=60)
        logger.info("Búsqueda web NLM completada para %s (%s): %s", pol_name, nb_id[:8], imp_out[:140])
        return "Se buscaron e importaron nuevas fuentes web en NotebookLM antes de verificar."
    except Exception as exc:
        logger.warning("Búsqueda web NLM omitida/falló para %s (%s): %s", pol_name, nb_id[:8], exc)
        return ""


def _process_pending_revision_requests(db: Any) -> int:
    """Evalúa con NotebookLM ($0) solicitudes públicas de revisión en `revision_requests` (`status == pending_ai`).

    Primero busca e importa nuevas fuentes web en el cuaderno del dirigente (fast research $0)
    para cubrir faltantes, y luego contrasta la afirmación con reintento automático ante errores 500/502.
    """
    import re
    from firebase_admin import firestore as fb_fs

    pending_docs = list(
        db.collection(COLLECTION_REVISIONS)
        .where("status", "==", "pending_ai")
        .limit(5)
        .stream()
    )
    if not pending_docs:
        return 0

    processed = 0
    for snap in pending_docs:
        doc_id = snap.id
        data = snap.to_dict() or {}
        pol_id = str(data.get("politicianId") or "").strip()
        pol_name = str(data.get("politicianName") or pol_id).strip()
        claim_title = str(data.get("claimTitle") or "").strip()
        claim_text = str(data.get("claimText") or "").strip()
        argument = str(data.get("argument") or "").strip()
        source_url = str(data.get("sourceUrl") or "").strip()

        logger.info("Evaluando solicitud de revisión %s (%s · %s)...", doc_id, pol_name, claim_title[:50])

        # Buscar notebook_id del candidato en Firestore
        nb_id = ""
        if pol_id:
            pol_snap = db.collection("politicians").document(pol_id).get()
            if pol_snap.exists:
                nb = ((pol_snap.to_dict() or {}).get("analysis") or {}).get("notebook") or {}
                nb_id = str(nb.get("id") or nb.get("notebookId") or "").strip()

        valid_for_human = False
        reason = ""
        research_note = ""

        # Heurística mínima si no hay notebook_id
        if not nb_id or not shutil.which("nlm"):
            is_substantive = len(argument) >= 25
            valid_for_human = is_substantive
            reason = (
                "No se encontró cuaderno de NotebookLM vinculado; derivado a revisión humana."
                if is_substantive
                else "El planteo no incluye datos verificables."
            )
        else:
            # 1) Buscar nuevas fuentes web en NotebookLM ($0) para reforzar el cuaderno antes de juzgar
            research_note = _enrich_notebook_for_revision(nb_id, pol_name, claim_title or claim_text)

            eval_prompt = f"""Sos el verificador editorial automático de A Quién Voto (aquienvoto.com.ar).
Un lector pidió revisar esta afirmación publicada en la ficha de {pol_name}:
- Título: "{claim_title}"
- Texto publicado: "{claim_text}"
- Observación del lector: "{argument}"
- Fuente aportada: {source_url or 'Ninguna'}

Contrastá la afirmación contra TODAS las fuentes del cuaderno (incluidas las recién importadas) con rigor periodístico:
- PROTOCOLO DE FUENTES PRIMARIAS: NO cites a Chequeado si existen las fuentes primarias subyacentes (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, CIJ, CSJN, Boletín Oficial, Congreso). Citá siempre las fuentes primarias directas; solo usá Chequeado como último recurso si no existe ninguna otra fuente.
- Devolvé "valid": true si detectás un posible error fáctico, desactualización, dato del gobierno actual mal atribuido a un opositor, meta-texto interno o falta de fuente oficial suficiente (para que lo corrija un editor humano).
- Devolvé "valid": false SOLO si las fuentes oficiales del cuaderno confirman con claridad que la afirmación es exacta y está bien atribuida a {pol_name}.
Respondé SOLO un JSON válido (sin markdown):
{{"valid": true o false, "reason": "Explicación clara, concreta y con fuentes en 2 oraciones."}}"""

            last_exc = None
            raw = ""
            for attempt in range(2):
                try:
                    raw = _run_nlm_cmd(["notebook", "query", nb_id, eval_prompt, "--json"], timeout=130)
                    last_exc = None
                    break
                except Exception as exc:
                    last_exc = exc
                    logger.warning("Intento %d/2 filtro NLM falló en %s: %s", attempt + 1, doc_id, exc)
                    if attempt == 0:
                        time.sleep(6)

            if last_exc is None and raw:
                try:
                    txt = raw
                    try:
                        outer = json.loads(raw)
                        if isinstance(outer, dict):
                            if isinstance(outer.get("value"), dict) and "answer" in outer["value"]:
                                txt = str(outer["value"]["answer"])
                            elif isinstance(outer.get("answer"), str):
                                txt = outer["answer"]
                            elif isinstance(outer.get("response"), str):
                                txt = outer["response"]
                    except Exception:
                        pass
                    m = re.search(r"\{[\s\S]*\}", txt)
                    if m:
                        body = re.sub(r'\\(?!["\\/bfnrtu])', "", m.group(0))
                        parsed = json.loads(body)
                    else:
                        parsed = {}
                    valid_for_human = bool(parsed.get("valid", True))
                    reason = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", str(parsed.get("reason") or "")).strip()[:600]
                    if not reason and txt.strip():
                        clean_txt = re.sub(r"\[\d+(?:,\s*\d+)*\]", "", txt).strip()
                        if not clean_txt.startswith("{"):
                            reason = clean_txt[:500]
                except Exception as exc:
                    logger.warning("Error parseando JSON NLM en %s (%s); escalando a revisión humana.", doc_id, exc)
                    valid_for_human = True
                    reason = "El contraste automático requirió validación adicional; derivado a revisión humana."
            else:
                logger.warning("Fallo filtro NLM en revisión %s (%s); escalando a revisión humana por seguridad.", doc_id, last_exc)
                valid_for_human = True
                reason = "NotebookLM devolvió un error temporal al contrastar; derivamos el caso a revisión humana (podés re-intentarlo desde /estudio)."

        new_status = "needs_human_review" if valid_for_human else "rejected_ai"
        db.collection(COLLECTION_REVISIONS).document(doc_id).set(
            {
                "status": new_status,
                "aiValid": valid_for_human,
                "aiReason": reason or ("Derivado a revisión humana." if valid_for_human else "Verificado contra fuentes oficiales."),
                "webResearchNote": research_note,
                "aiReviewedAt": fb_fs.SERVER_TIMESTAMP,
            },
            merge=True,
        )
        logger.info("Revisión %s → %s", doc_id, new_status)
        processed += 1

    return processed


def _process_editorial_inbox(db: Any) -> int:
    """Procesa links pegados por el admin en `editorial_inbox` → cuaderno NotebookLM 'Vistos por Juan' ($0)."""
    import re
    from firebase_admin import firestore as fb_fs

    snaps = list(db.collection(COLLECTION_EDITORIAL_INBOX).where("status", "==", "pending").limit(5).stream())
    if not snaps:
        return 0

    processed = 0
    for snap in snaps:
        doc_id = snap.id
        data = snap.to_dict() or {}
        url = str(data.get("url") or "").strip()
        note = str(data.get("note") or "").strip()
        if not is_safe_http_url(url):
            db.collection(COLLECTION_EDITORIAL_INBOX).document(doc_id).set(
                {"status": "error", "errorMessage": "URL inválida (debe empezar con https:// o http://)."},
                merge=True,
            )
            continue

        db.collection(COLLECTION_EDITORIAL_INBOX).document(doc_id).set({"status": "processing"}, merge=True)
        try:
            _run_nlm_cmd(["source", "add", VISTOS_POR_JUAN_NOTEBOOK_ID, "--url", url], timeout=180)
            prompt = (
                f"Se acaba de agregar la fuente {url} al cuaderno 'Vistos por Juan'. "
                f"Nota del editor: {note or 'Sin nota adicional'}. "
                "Resumí en 3 líneas concretas: 1) qué datos o afirmaciones clave aporta esta fuente; "
                "2) a qué dirigente o sección de VotoClaro (Gestión Actual, Punto Ciego o ficha de candidato) conviene derivarla; "
                "3) qué dato oficial (INDEC, BCRA, OPC, SIPA, Boletín Oficial) habría que contrastar para mantener neutralidad. "
                "Respondé SOLO un JSON válido: {\"summary\": \"...\", \"suggestedTarget\": \"...\"}"
            )
            raw = _run_nlm_cmd(["notebook", "query", VISTOS_POR_JUAN_NOTEBOOK_ID, prompt, "--json"], timeout=150)
            txt = raw
            try:
                outer = json.loads(raw)
                if isinstance(outer, dict) and isinstance(outer.get("value"), dict) and "answer" in outer["value"]:
                    txt = str(outer["value"]["answer"])
            except Exception:
                pass
            m = re.search(r"\{[\s\S]*\}", txt)
            parsed = json.loads(m.group(0)) if m else {}
            summary = str(parsed.get("summary") or txt).strip()[:800]
            target = str(parsed.get("suggestedTarget") or "Gestión Actual / Revisión editorial").strip()[:140]
            db.collection(COLLECTION_EDITORIAL_INBOX).document(doc_id).set(
                {
                    "status": "processed",
                    "notebookId": VISTOS_POR_JUAN_NOTEBOOK_ID,
                    "aiSummary": summary,
                    "suggestedTarget": target,
                    "processedAt": fb_fs.SERVER_TIMESTAMP,
                },
                merge=True,
            )
            logger.info("Editorial inbox %s agregado a Vistos por Juan → %s", doc_id, target)
            processed += 1
        except Exception as exc:
            logger.warning("Error procesando editorial_inbox %s: %s", doc_id, exc)
            db.collection(COLLECTION_EDITORIAL_INBOX).document(doc_id).set(
                {"status": "error", "errorMessage": str(exc)[:400]},
                merge=True,
            )

    return processed


def main() -> int:
    parser = argparse.ArgumentParser(description="Worker local del Chat Híbrido (Gemini + NotebookLM) de VotoClaro.")
    parser.add_argument("--once", action="store_true", help="Procesa mensajes pendientes una sola vez y termina.")
    parser.add_argument("--poll-seconds", type=float, default=2.0, help="Intervalo de sondeo en segundos (default: 2).")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    config = PipelineConfig.from_env()
    db = init_firestore(config.firebase_service_account)

    logger.info(
        "Asistente local VotoClaro iniciado (modelo=%s, nlm=%s).",
        config.gemini_model,
        "OK" if shutil.which("nlm") else "NO ENCONTRADO",
    )
    _update_heartbeat(db, config, status="online")

    if args.once:
        count = _process_pending_messages(db, config)
        rev_count = _process_pending_revision_requests(db)
        inbox_count = _process_editorial_inbox(db)
        logger.info(
            "Modo --once finalizado (%d mensajes, %d revisiones, %d videos buzón procesados).",
            count,
            rev_count,
            inbox_count,
        )
        return 0

    # Heartbeat en hilo separado para que no se marque "desconectado" durante consultas largas de NotebookLM
    stop_event = threading.Event()

    def _heartbeat_loop() -> None:
        while not stop_event.wait(20.0):
            _update_heartbeat(db, config, status="online")

    hb_thread = threading.Thread(target=_heartbeat_loop, daemon=True)
    hb_thread.start()

    try:
        while True:
            try:
                _process_pending_messages(db, config)
                _process_pending_revision_requests(db)
                _process_editorial_inbox(db)
            except Exception:
                logger.exception("Error inesperado en ciclo del worker; reintentando en unos segundos…")
            time.sleep(max(1.0, args.poll_seconds))
    except KeyboardInterrupt:
        logger.info("Deteniendo asistente local…")
        stop_event.set()
        _update_heartbeat(db, config, status="offline")
        return 0


if __name__ == "__main__":
    sys.exit(main())
