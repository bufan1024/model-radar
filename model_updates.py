"""Public model releases and model-specific shutdowns, independent of quota events."""
from datetime import date, datetime, timedelta, timezone
import json
import re
from urllib.parse import urlsplit

from gemini_retirements import GEMINI_URL, fetch_gemini_retirements
from retirements import RETIREMENTS, fetch_retirements
from google_prices import PRICE_URL, fetch_google_prices
from catalog_prices import CATALOG_PRICE_URL, current_rates
from official_notices import SOURCES as NOTICE_FEEDS, fetch_notices, in_window

CATALOG = "https://models.dev/models.json"
MODEL_FEEDS = {
    "releases": ("Models.dev", CATALOG),
    **RETIREMENTS,
    "gemini_retirements": ("Gemini API", GEMINI_URL),
    "vertex_prices": ("Google Cloud · Vertex AI", PRICE_URL),
    "catalog_prices": ("Models.dev · API", CATALOG_PRICE_URL),
    **NOTICE_FEEDS,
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
    if feed in NOTICE_FEEDS:
        return fetch_notices(feed, read)
    if feed == "vertex_prices":
        return fetch_google_prices(read)
    if feed == "catalog_prices":
        return read(CATALOG_PRICE_URL, max_bytes=20_000_000)
    if feed == "releases":
        return releases(read(CATALOG), datetime.now(timezone.utc).date())
    if feed == "gemini_retirements":
        return fetch_gemini_retirements(read)
    return fetch_retirements(feed, read)


def price_schedule(items, previous, today):
    # Retain past changes after they roll off the pricing page. A withdrawn
    # future change must disappear, and a corrected rate must replace its row.
    cutoff = (today - timedelta(days=HISTORY_DAYS - 1)).isoformat()
    history = {(r["id"], r["date"]): r for r in previous.get("items", [])
               if cutoff <= r["date"] <= today.isoformat()}
    for row in items:
        entry = dict(row, change="promo_end")
        if row["id"] in {"gemini-3.8-flash", "gemini-3.7-flash"} and row["date"] == "2027-01-01":
            # Google gives a date only. The site's reminder uses the supplied
            # Beijing time and is deliberately separate from the official date.
            entry["estimatedAt"] = "2027-01-01T16:00:00+08:00"
        if row["date"] >= cutoff:
            history[row["id"], row["date"]] = entry
    return list(history.values())


def model_payload(snapshots, today):
    cutoff = (today - timedelta(days=HISTORY_DAYS - 1)).isoformat()
    result = dict(releases=[], retirements=[], prices=[], notices=[], sources=[])
    # Official shutdowns still apply after they roll out of the activity feed.
    retirements = (row for key in MODEL_FEEDS if key.endswith("_retirements")
                   for row in snapshots.get(key, {}).get("items", []))
    result["rates"] = current_rates(snapshots.get("catalog_prices", {}).get("baseline", {}), retirements, today)
    for key, (name, url) in MODEL_FEEDS.items():
        source = snapshots.get(key, {})
        items = [m for m in source.get("items", []) if in_window(m, cutoff)]
        if key in NOTICE_FEEDS:
            result["notices"].extend(dict(m, feed=key) for m in items)
        elif key.endswith("_prices"):
            result["prices"].extend(dict(m, feed=key) for m in items)
        else:
            result["releases" if key == "releases" else "retirements"].extend(items)
        metadata = dict(id=key, name=name, url=url, updated=source.get("updated"),
                        error=source.get("error"), count=len(items))
        if key == "catalog_prices":
            metadata["tracked"] = len(source.get("baseline", {}))
        result["sources"].append(metadata)
    return result
