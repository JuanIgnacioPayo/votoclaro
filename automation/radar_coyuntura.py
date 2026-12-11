"""Radar de coyuntura política argentina a 0 tokens (feeds RSS públicos).

Descarga titulares y resúmenes de las últimas 24–48 hs de medios políticos argentinos,
normaliza texto (sin tildes, minúsculas), cuenta menciones exactas contra los `aliases`
de cada personaje en Firestore (con fallback seguro al nombre) y actualiza
`coyuntura_score` y `coyuntura_updated_at`.
"""

from __future__ import annotations

import calendar
import logging
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Iterable
from urllib.request import Request, urlopen

from automation.firestore_client import get_manual_boost, get_politician_aliases, list_politicians

logger = logging.getLogger(__name__)

RSS_FETCH_TIMEOUT_SEC = 15
RSS_MAX_BYTES = 2 * 1024 * 1024  # 2 MB máximo por feed RSS

DEFAULT_RSS_FEEDS: list[tuple[str, str]] = [
    (
        "Google News AR Política",
        "https://news.google.com/rss/headlines/section/topic/POLITICS?hl=es-419&gl=AR&ceid=AR:es-419",
    ),
    ("Infobae Política", "https://www.infobae.com/arc/outboundfeeds/rss/category/politica/"),
    ("La Nación Política", "https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/politica/"),
    ("Clarín Política", "https://www.clarin.com/rss/politica/"),
    ("Ámbito Política", "https://www.ambito.com/rss/pages/politica.xml"),
    ("Perfil Política", "https://www.perfil.com/feed/politica"),
    ("El Cronista Economía y Política", "https://www.cronista.com/files/rss/economia-politica.xml"),
    ("Tiempo Argentino", "https://www.tiempoar.com.ar/feed/"),
]

RSS_USER_AGENT = "VotoClaro-Radar/1.0 (+https://votoclaro-app.web.app/)"


def normalize_text(text: str) -> str:
    """Normaliza texto en español: sin tildes, minúsculas y espacios simples."""
    nfd = unicodedata.normalize("NFD", str(text or ""))
    without_accents = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")
    lowered = without_accents.lower()
    cleaned = re.sub(r"[^a-z0-9]+", " ", lowered)
    return re.sub(r"\s+", " ", cleaned).strip()


def _entry_published_utc(entry: Any) -> datetime | None:
    parsed = entry.get("published_parsed") or entry.get("updated_parsed")
    if not parsed:
        return None
    try:
        ts = calendar.timegm(parsed)
        return datetime.fromtimestamp(ts, tz=timezone.utc)
    except (TypeError, ValueError, OverflowError):
        return None


def _default_fetch_and_parse(url: str) -> Any:
    """Descarga el RSS con timeout explícito (15s) y límite de tamaño antes de parsear."""
    import feedparser

    req = Request(url, headers={"User-Agent": RSS_USER_AGENT})
    with urlopen(req, timeout=RSS_FETCH_TIMEOUT_SEC) as resp:
        raw_bytes = resp.read(RSS_MAX_BYTES)
    return feedparser.parse(raw_bytes)


def fetch_recent_articles(
    feeds: Iterable[tuple[str, str]] = DEFAULT_RSS_FEEDS,
    max_age_hours: int = 48,
    now_utc: datetime | None = None,
    feed_parser_fn: Callable[..., Any] | None = None,
) -> list[dict[str, str]]:
    """Descarga y filtra artículos recientes de feeds RSS argentinos sin gastar tokens."""
    parser_fn = feed_parser_fn or _default_fetch_and_parse

    now = now_utc or datetime.now(timezone.utc)
    cutoff = now - timedelta(hours=max(1, int(max_age_hours)))
    articles: list[dict[str, str]] = []
    seen_titles: set[str] = set()

    for source_name, url in feeds:
        try:
            parsed = parser_fn(url)
        except Exception as exc:
            logger.warning("RSS falló (%s): %s", source_name, exc)
            continue

        entries = getattr(parsed, "entries", None)
        if entries is None and isinstance(parsed, dict):
            entries = parsed.get("entries", [])

        for entry in entries or []:
            pub_dt = _entry_published_utc(entry)
            if pub_dt is not None and pub_dt < cutoff:
                continue

            title = str(entry.get("title") or "").strip()
            summary = str(entry.get("summary") or entry.get("description") or "").strip()
            # Remueve tags HTML básicos del resumen RSS
            summary_plain = re.sub(r"<[^>]+>", " ", summary)
            norm_title = normalize_text(title)
            if not norm_title or norm_title in seen_titles:
                continue
            seen_titles.add(norm_title)

            articles.append(
                {
                    "source": source_name,
                    "title": title,
                    "text_norm": normalize_text(f"{title} {summary_plain}"),
                }
            )

    logger.info("Radar RSS recolectó %d artículos recientes (últimas %dh).", len(articles), max_age_hours)
    return articles


def count_mentions_for_aliases(articles: list[dict[str, str]], aliases: list[str]) -> int:
    """Cuenta en cuántos artículos recientes aparece mencionado exactamente alguno de los aliases."""
    norm_aliases = [normalize_text(a) for a in aliases if normalize_text(a)]
    if not norm_aliases:
        return 0

    patterns = [re.compile(rf"(?<!\w){re.escape(alias)}(?!\w)") for alias in norm_aliases]
    mentions = 0
    for article in articles:
        haystack = article.get("text_norm", "")
        if any(pat.search(haystack) for pat in patterns):
            mentions += 1
    return mentions


def compute_priority_score(politician_doc: dict[str, Any]) -> int:
    """Puntaje final de prioridad: `coyuntura_score + manual_boost`."""
    try:
        coyuntura = int(politician_doc.get("coyuntura_score") or 0)
    except (TypeError, ValueError):
        coyuntura = 0
    return coyuntura + get_manual_boost(politician_doc)


def update_coyuntura_scores(
    db: Any,
    collection_name: str = "politicians",
    max_age_hours: int = 48,
    feeds: Iterable[tuple[str, str]] = DEFAULT_RSS_FEEDS,
    dry_run: bool = False,
    now_utc: datetime | None = None,
    feed_parser_fn: Callable[..., Any] | None = None,
) -> dict[str, int]:
    """Ejecuta el radar RSS y guarda `coyuntura_score` y `coyuntura_updated_at` en cada personaje."""
    now = now_utc or datetime.now(timezone.utc)
    politicians = list_politicians(db, collection_name=collection_name)
    if not politicians:
        logger.info("Radar RSS: no hay personajes en '%s'.", collection_name)
        return {}

    articles = fetch_recent_articles(
        feeds=feeds,
        max_age_hours=max_age_hours,
        now_utc=now,
        feed_parser_fn=feed_parser_fn,
    )

    scores: dict[str, int] = {}
    updated_iso = now.isoformat()
    for pol in politicians:
        pol_id = pol["id"]
        aliases = get_politician_aliases(pol)
        score = count_mentions_for_aliases(articles, aliases)
        scores[pol_id] = score
        if not dry_run:
            db.collection(collection_name).document(pol_id).set(
                {
                    "coyuntura_score": score,
                    "coyuntura_updated_at": updated_iso,
                },
                merge=True,
            )
        logger.info(
            "Radar RSS → %s (%s): coyuntura=%d, manual_boost=%d, prioridad=%d",
            pol.get("name", pol_id),
            ", ".join(aliases),
            score,
            get_manual_boost(pol),
            score + get_manual_boost(pol),
        )

    return scores
