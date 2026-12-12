"""Generación de guion y metadatos para YouTube Shorts usando Gemini (google-genai) + Pydantic.

Reglas clave:
- Una sola llamada a `gemini-2.5-flash` (configurable vía GEMINI_MODEL) con Structured Outputs.
- Pre-vuelo obligatorio con `models.count_tokens` + buffer de 1200 tokens y freno al 85%.
- Post-vuelo obligatorio registrando `response.usage_metadata.total_token_count`.
- Tono estrictamente neutral, verificable y en español rioplatense periodístico (~130–165 palabras).
"""

from __future__ import annotations

import json
import logging
from typing import Any

from pydantic import BaseModel, Field

from automation.config import PipelineConfig
from automation.firestore_client import AnalysisUnit
from automation.quota_manager import QuotaManager

logger = logging.getLogger(__name__)


class QuotaExhaustedError(RuntimeError):
    """Se dispara cuando el cupo diario/semanal o RPD de Gemini impide realizar la llamada."""

    def __init__(self, reason: str, details: str = "") -> None:
        self.reason = reason
        super().__init__(details or f"Cupo de Gemini agotado: {reason}")


VALID_BEAT_ARCHETYPES = (
    "flash_title",
    "broadsheet_swap",
    "dossier_highlight",
    "stamp_verdict",
    "evidence_polaroid",
    "kinetic_stat",
)
VALID_BEAT_SFX = (
    "whoosh",
    "paper_rip",
    "stamp_slam",
    "marker_slash",
    "typewriter",
    "page_flip",
    "thud",
    "shutter",
    "crinkle",
    "pen",
    "pop",
)


class CitaVerificable(BaseModel):
    texto: str = Field(..., description="Cita textual o dato verificable breve para placa en pantalla (máx. 150 caracteres)")
    fuente: str = Field(..., description="Nombre del medio/discurso y fecha verificable")


class VisualBeat(BaseModel):
    archetype: str = Field(
        default="flash_title",
        description="Escena visual: flash_title | broadsheet_swap | dossier_highlight | stamp_verdict | evidence_polaroid | kinetic_stat",
    )
    hero_text: str = Field(
        ...,
        description="Titular visual ultracorto de 1 a 4 palabras de alto impacto (máx. 40 caracteres, sin párrafos).",
    )
    quote_text: str = Field(
        default="",
        description="Cita textual real del JSON (máx. 160 caracteres, solo para dossier_highlight o evidence_polaroid).",
    )
    highlight_phrase: str = Field(
        default="",
        description="Fragmento exacto de 2 a 6 palabras dentro de quote_text para subrayar en vivo con marcador.",
    )
    source_label: str = Field(
        default="",
        description="Etiqueta real de fuente/medio (ej. RADIO REALPOLITIK FM) sin inventar fechas.",
    )
    stamp_text: str = Field(
        default="",
        description="Texto breve de sello físico neutral de 1 a 2 palabras (ej. PROPUESTA, VERIFICABLE, EN ARCHIVO).",
    )
    weight: int = Field(
        default=2,
        ge=1,
        le=4,
        description="Peso relativo de duración del beat (1=rápido ~1.8s, 2=estándar ~2.8s, 3=cita subrayada ~4.0s).",
    )
    sfx: str = Field(
        default="whoosh",
        description="Efecto Foley sincronizado: whoosh | paper_rip | stamp_slam | marker_slash | typewriter | page_flip | thud | shutter | crinkle",
    )


class GuionShort(BaseModel):
    guion_locucion: str = Field(
        ...,
        description="Guion ágil y listo para locutar en español rioplatense neutro, objetivo y riguroso, entre 95 y 150 palabras (~35–55s).",
    )
    citas_verificables: list[CitaVerificable] = Field(
        ...,
        min_length=1,
        max_length=4,
        description="Lista de 1 a 4 citas textuales o datos concretos verificables del JSON con su fuente real (sin placas de relleno).",
    )
    visual_beats: list[VisualBeat] = Field(
        default_factory=list,
        max_length=12,
        description="Guion visual de 7 a 10 beats dinámicos de collage documental sincronizados al relato (nunca repetir el mismo archetype dos veces seguidas).",
    )
    titulo_yt: str = Field(
        ...,
        description="Título claro, informativo y neutral de máximo 90 caracteres que incluya #Shorts.",
    )
    descripcion_yt: str = Field(
        ...,
        description="Descripción neutral con resumen verificable, fuentes y enlace a https://votoclaro-app.web.app/.",
    )
    tags: list[str] = Field(
        ...,
        min_length=3,
        max_length=15,
        description="Etiquetas relevantes para YouTube (sin #).",
    )


def build_script_prompt(unit: AnalysisUnit, public_site_url: str) -> str:
    """Construye el prompt estructurado usando únicamente los datos verificables del análisis."""
    site = public_site_url.rstrip("/")
    profile_url = f"{site}/perfiles/{unit.personaje_id}"
    payload_json = json.dumps(unit.payload, ensure_ascii=False, indent=2)

    return f"""Sos redactor periodístico de VotoClaro, un medio cívico neutral de verificación política de Argentina.
Tu tarea es redactar el guion de un YouTube Short vertical (9:16) basado EXCLUSIVAMENTE en el siguiente análisis verificable proveniente de NotebookLM.

REGLAS EDITORIALES ESTRICTAS:
1. NO inventes ninguna cita, fecha, fuente, cargo ni dato que no esté presente en el JSON de entrada.
2. BLINDAJE ANTI-FUERA-DE-CONTEXTO (OBLIGATORIO): Nunca recortes una frase de modo que distorsione su sentido original. Antes o inmediatamente después de citar una frase textual, explicá brevemente en `guion_locucion` el contexto real en que la dijo (usando `context` y `summary` del JSON: ante qué pregunta/coyuntura respondió y qué condiciones o matices aclaró). Jamás presentes una ironía, hipótesis o cita de terceros como propuesta literal.
3. Mantené tono neutral, sobrio, periodístico y sin sesgo partidario. Usá español rioplatense neutro (argentino periodístico claro).
3. `guion_locucion`:
   - Extensión objetivo: entre 95 y 150 palabras (aproximadamente 35 a 55 segundos de locución ágil y clara para Shorts).
   - Escribilo listo para ser leído en voz alta por TTS: sin marcas escénicas, sin corchetes, sin asteriscos, sin emojis y sin URLs habladas. Usá puntuación clara (puntos y comas) para pausas naturales.
   - Empezá en los primeros 3 segundos con un gancho informativo directo (por ej. "¿Qué dijo [Nombre] sobre [tema]?" o "Esto declaró [Nombre] sobre [tema]."), citá textualmente sus declaraciones/datos con contexto y fuente, y cerrá de forma natural ("Todas las fuentes y videos completos están en VotoClaro.").
   - Evitá frases vacías o burocráticas como "este análisis se desprende del relevamiento de registros audiovisuales públicos".
4. `citas_verificables`:
   - Entre 1 y 4 placas cortas (máx. 150 caracteres por `texto`) con `fuente` concreta (medio/canal y fecha si consta en el JSON).
   - PROHIBIDO agregar placas de relleno genéricas o meta-comentarios (como "Análisis basado en fuentes relevadas por VotoClaro"). Si el JSON contiene una sola cita/dato verificable concreto, devolvé exactamente 1 placa (o 2 solo si el JSON aporta un segundo dato o postura concreta y verificable).
5. `visual_beats` (Storyboard Documentary Collage estilo Vox / EarnEdits):
   - Devolvé entre **7 y 9 beats visuales** que cubran toda la narración en orden cronológico (cada beat ~2–4s).
   - **NUNCA repitas el mismo `archetype` en dos beats consecutivos.** Alterná entre:
     * `flash_title`: gancho editorial minimalista con 1–4 palabras gigantes (`hero_text`).
     * `evidence_polaroid`: ficha/Polaroid 3D del personaje con titular de 2–4 palabras y fuente real.
     * `broadsheet_swap`: recorte de diario con fondo stop-motion de prensa y titular de 2–4 palabras (`sfx: "page_flip"` o `"paper_rip"`).
     * `dossier_highlight`: cita textual REAL del JSON (`quote_text`) con `highlight_phrase` exacta (2–6 palabras presentes textualmente en `quote_text`) para subrayar en vivo con marcador (`sfx: "marker_slash"`, `weight: 3`).
     * `stamp_verdict`: sello físico neutral (`stamp_text`: ej. `"PROPUESTA"`, `"EN ARCHIVO"`, `"CON FUENTE"`, `"VIGENTE"`) + `hero_text` breve (`sfx: "stamp_slam"`).
     * `kinetic_stat`: palabra clave o cifra/concepto central en tipografía condensada gigante (`sfx: "thud"` o `"whoosh"`).
   - Reservá el último beat para el cierre editorial de VotoClaro (`archetype: "stamp_verdict"`, `hero_text: "FUENTES COMPLETAS"`, `stamp_text: "VOTOCLARO"`, `sfx: "stamp_slam"`).
6. `titulo_yt`:
   - Máximo 90 caracteres en total, SIEMPRE incluyendo `#Shorts` al final.
7. `descripcion_yt`:
   - Resumen objetivo, mención a las fuentes y enlace directo a {profile_url} y {site}/ junto con `#Shorts #VotoClaro`.

CONTEXTO DEL ANÁLISIS:
- Personaje: {unit.personaje_nombre} ({unit.personaje_cargo or 'Figura política'}{f' · {unit.personaje_partido}' if unit.personaje_partido else ''})
- Tipo de pieza: {unit.kind}
- Enfoque: {unit.titulo_contexto}

DATOS VERIFICABLES (JSON):
{payload_json}
"""


def _normalize_script_output(script: GuionShort, unit: AnalysisUnit, public_site_url: str) -> dict[str, Any]:
    """Garantiza invariantes de YouTube Shorts (largo título, #Shorts y URL de VotoClaro)."""
    data = script.model_dump()
    site = public_site_url.rstrip("/")
    profile_url = f"{site}/perfiles/{unit.personaje_id}"

    # Título <= 90 caracteres e incluye #Shorts
    titulo = " ".join(str(data.get("titulo_yt") or "").split()).strip()
    if "#shorts" not in titulo.lower():
        room = 90 - len(" #Shorts")
        titulo = f"{titulo[:room].rstrip()} #Shorts"
    elif len(titulo) > 90:
        sin_tag = titulo.replace("#Shorts", "").replace("#shorts", "").strip()
        titulo = f"{sin_tag[: 90 - len(' #Shorts')].rstrip()} #Shorts"
    data["titulo_yt"] = titulo

    # Descripción incluye link a VotoClaro y #Shorts
    desc = str(data.get("descripcion_yt") or "").strip()
    if site not in desc:
        desc = f"{desc}\n\nPerfil verificable y fuentes: {profile_url}\n{site}/"
    if "#shorts" not in desc.lower():
        desc = f"{desc}\n\n#Shorts #VotoClaro"
    data["descripcion_yt"] = desc

    # Limpia marcas markdown residuales del guion de locución
    locucion = str(data.get("guion_locucion") or "").replace("**", "").replace("*", "").strip()
    data["guion_locucion"] = " ".join(locucion.split())

    # Tags sin '#' duplicados
    raw_tags = data.get("tags") or []
    clean_tags = [str(t).lstrip("#").strip() for t in raw_tags if str(t).strip()]
    for base_tag in ("VotoClaro", "Shorts", unit.personaje_nombre, "Política Argentina"):
        if base_tag and base_tag not in clean_tags:
            clean_tags.append(base_tag)
    data["tags"] = clean_tags[:15]

    # Normaliza visual_beats (garantiza enums válidos y cero repetición adyacente)
    raw_beats = data.get("visual_beats") or []
    clean_beats: list[dict[str, Any]] = []
    prev_arch = ""
    for idx, b in enumerate(raw_beats):
        if not isinstance(b, dict):
            continue
        arch = str(b.get("archetype") or "flash_title").strip().lower()
        if arch not in VALID_BEAT_ARCHETYPES:
            arch = VALID_BEAT_ARCHETYPES[idx % len(VALID_BEAT_ARCHETYPES)]
        if arch == prev_arch:
            arch = VALID_BEAT_ARCHETYPES[(VALID_BEAT_ARCHETYPES.index(arch) + 1) % len(VALID_BEAT_ARCHETYPES)]
        prev_arch = arch
        sfx = str(b.get("sfx") or "whoosh").strip().lower()
        if sfx not in VALID_BEAT_SFX:
            sfx = "whoosh"
        hero = " ".join(str(b.get("hero_text") or "").split()).strip()[:48]
        if not hero:
            continue
        clean_beats.append(
            {
                "archetype": arch,
                "hero_text": hero,
                "quote_text": " ".join(str(b.get("quote_text") or "").split()).strip()[:165],
                "highlight_phrase": " ".join(str(b.get("highlight_phrase") or "").split()).strip()[:60],
                "source_label": " ".join(str(b.get("source_label") or "").split()).strip()[:60],
                "stamp_text": " ".join(str(b.get("stamp_text") or "").split()).strip().upper()[:24],
                "weight": max(1, min(4, int(b.get("weight") or 2))),
                "sfx": sfx,
            }
        )
    data["visual_beats"] = clean_beats[:12]

    return data


class ScriptGenerator:
    """Genera guiones estructurados respetando el pre-vuelo y post-vuelo de cupo."""

    def __init__(
        self,
        config: PipelineConfig,
        quota_manager: QuotaManager,
        genai_client: Any | None = None,
    ) -> None:
        self.config = config
        self.quota_manager = quota_manager
        self._client = genai_client

    def _get_client(self) -> Any:
        if self._client is not None:
            return self._client
        if not self.config.gemini_api_key:
            raise ValueError("Falta GEMINI_API_KEY en el entorno.")
        from google import genai

        self._client = genai.Client(api_key=self.config.gemini_api_key)
        return self._client

    def _count_tokens(self, prompt_text: str) -> int:
        client = self._get_client()
        res = client.models.count_tokens(model=self.config.gemini_model, contents=prompt_text)
        total = getattr(res, "total_tokens", None)
        if total is None and isinstance(res, dict):
            total = res.get("total_tokens", 0)
        return int(total or 0)

    def generate(self, unit: AnalysisUnit) -> dict[str, Any]:
        """Ejecuta pre-vuelo, llama a Gemini una sola vez y registra el consumo real."""
        prompt = build_script_prompt(unit, self.config.public_site_url)

        check = self.quota_manager.can_consume_gemini(prompt, self._count_tokens)
        if not check.allowed:
            logger.warning(
                "Pre-vuelo Gemini bloqueado (%s): usados=%d, estimado=%d, tope_efectivo=%d, rpd=%d/%d",
                check.reason,
                check.tokens_used_today,
                check.estimated_tokens,
                check.daily_effective_limit,
                check.requests_used_today,
                check.daily_rpd_limit,
            )
            raise QuotaExhaustedError(
                check.reason,
                f"Cupo Gemini detenido preventivamente ({check.reason}): "
                f"{check.tokens_used_today}+{check.estimated_tokens} > {check.daily_effective_limit}",
            )

        logger.info(
            "Pre-vuelo Gemini OK (%s): estimado=%d tokens (hoy=%d/%d).",
            unit.analisis_id,
            check.estimated_tokens,
            check.tokens_used_today,
            check.daily_effective_limit,
        )

        client = self._get_client()
        try:
            from google.genai import types

            gen_config: Any = types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=GuionShort,
                temperature=0.3,
            )
        except ImportError:
            # Permite ejecución con mocks sin el paquete instalado
            gen_config = {
                "response_mime_type": "application/json",
                "response_schema": GuionShort,
                "temperature": 0.3,
            }

        response = client.models.generate_content(
            model=self.config.gemini_model,
            contents=prompt,
            config=gen_config,
        )

        # Post-vuelo: leer consumo real de tokens
        usage = getattr(response, "usage_metadata", None)
        total_tokens = getattr(usage, "total_token_count", None)
        if total_tokens is None and isinstance(usage, dict):
            total_tokens = usage.get("total_token_count")
        if total_tokens is None:
            total_tokens = check.estimated_tokens
        self.quota_manager.record_gemini_usage(int(total_tokens))

        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, GuionShort):
            guion = parsed
        elif isinstance(parsed, dict):
            guion = GuionShort.model_validate(parsed)
        else:
            raw_text = str(getattr(response, "text", "") or "").strip()
            guion = GuionShort.model_validate_json(raw_text)

        return _normalize_script_output(guion, unit, self.config.public_site_url)
