"""Public model releases and model-specific shutdowns, independent of quota events."""
from datetime import date, datetime, timedelta, timezone
import json
import re
from urllib.parse import urlsplit

from gemini_retirements import GEMINI_URL, fetch_gemini_retirements
from retirements import RETIREMENTS, fetch_retirements

CATALOG = "https://models.dev/models.json"
MODEL_FEEDS = {
    "releases": ("Models.dev", CATALOG),
    **RETIREMENTS,
    "gemini_retirements": ("Gemini API", GEMINI_URL),
}
HISTORY_DAYS = 180


def _reference(model):
    # Prefer a launch announcement, then a model card or documentation.
    links = {}
    for item in (model.get("links") or []) + (model.get("weights") or []):
        url = item.get("url", "")
        if not isinstance(url, str) or not url.startswith("https://"):
            continue
        try:
            if urlsplit(url).hostname:
                links.setdefault(item.get("type", "weights"), url)
        except ValueError:
            continue
    for kind in ("announcement", "blog", "model_card", "docs", "weights", "paper"):
        if kind in links:
            return links[kind]
    return ""


def releases(raw, today):
    records = []
    for key, model in json.loads(raw).items():
        # Canonical IDs identify one model regardless of which services host it.
        if not re.fullmatch(r"[\w-]+/[\w][\w.:-]*", key) or key.lower().endswith("-latest"):
            continue
        day = model.get("release_date")
        if not isinstance(day, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
            continue
        try:
            age = (today - date.fromisoformat(day)).days
        except ValueError:
            continue
        if not 0 <= age < HISTORY_DAYS:
            continue
        limits = model.get("limit") or {}
        modes = model.get("modalities") or {}
        inputs, outputs = modes.get("input") or [], modes.get("output") or []
        if not isinstance(model.get("name"), str) or not model["name"].strip():
            continue
        if not all(isinstance(m, list) and all(isinstance(v, str) for v in m) for m in (inputs, outputs)):
            continue
        records.append(dict(id=key, lab=key.split("/")[0], name=model["name"], date=day,
                            inputs=inputs, outputs=outputs, context=limits.get("context"), maxOutput=limits.get("output"),
                            reasoning=model.get("reasoning"), tools=model.get("tool_call"),
                            openWeights=model.get("open_weights"), url=_reference(model)))
    if not records:
        raise ValueError("No dated recent model releases")
    return records


def fetch_models(feed, read):
    if feed == "releases":
        return releases(read(CATALOG), datetime.now(timezone.utc).date())
    if feed == "gemini_retirements":
        return fetch_gemini_retirements(read)
    return fetch_retirements(feed, read)


def model_payload(snapshots, today):
    cutoff = (today - timedelta(days=HISTORY_DAYS - 1)).isoformat()
    result = dict(releases=[], retirements=[], sources=[])
    for key, (name, url) in MODEL_FEEDS.items():
        source = snapshots.get(key, {})
        items = [m for m in source.get("items", []) if m["date"] >= cutoff]
        result["releases" if key == "releases" else "retirements"].extend(items)
        result["sources"].append(dict(id=key, name=name, url=url, updated=source.get("updated"),
                                      error=source.get("error"), count=len(items)))
    return result
