"""Models.dev's standard USD prices per million text tokens and observed changes."""
from datetime import date, timedelta
import json
import math
import re


CATALOG_PRICE_URL = "https://models.dev/api.json"
# Provider IDs are billing platforms. Exclude third-party hosts, regional
# conversions, subscriptions, and Vertex (tracked separately from Gemini API).
PLATFORMS = {
    "openai": ("openai", "OpenAI API"),
    "anthropic": ("anthropic", "Anthropic API"),
    "google": ("google", "Gemini API"),
    "deepseek": ("deepseek", "DeepSeek API"),
    "xai": ("xai", "xAI API"),
    "mistral": ("mistral", "Mistral API"),
    "moonshotai": ("moonshotai", "Moonshot AI API"),
    "minimax": ("minimax", "MiniMax API"),
    "zai": ("zhipuai", "Z.ai API"),
}


def _price(value):
    return type(value) in (int, float) and math.isfinite(value) and value > 0


def _rates(cost):
    return {key: cost[field] for key, field in (("input", "input"), ("output", "output"), ("cache", "cache_read"))
            if _price(cost.get(field))}


def _source(provider, model_id):
    return f"https://github.com/anomalyco/models.dev/blob/dev/providers/{provider}/models/{model_id}.toml"


def _snapshot(model, lab):
    modes = model.get("modalities") or {}
    if "text" not in modes.get("input", []) or modes.get("output") != ["text"]:
        return None
    canonical = model.get("canonical_model_id")
    if model.get("provider") or (canonical and not canonical.startswith(lab + "/")):
        return None
    cost = model.get("cost") or {}
    prices = _rates(cost)
    if "input" not in prices or "output" not in prices:
        return None
    tiers = []
    for row in cost.get("tiers") or []:
        tier = row["tier"]
        if tier.get("type") != "context" or not _price(tier.get("size")):
            return None
        tiers.append(dict(size=tier["size"], **_rates(row)))
    if not tiers and cost.get("context_over_200k"):
        tiers = [dict(size=200000, **_rates(cost["context_over_200k"]))]
    tiers.sort(key=lambda tier: tier["size"])
    return dict(model=canonical, tiers=tiers, prices=prices, name=model.get("name"), status=model.get("status"))


def _thresholds(snapshot):
    # Old snapshots stored only context thresholds. Tier prices and metadata
    # are for display and must not create or suppress a base-rate change.
    return sorted(tier["size"] for tier in snapshot["tiers"])


def current_rates(baseline, retirements, today):
    dates = {(row["platform"], row["id"]): row["date"] for row in retirements if row.get("platform")}
    rates = []
    for key, snapshot in baseline.items():
        provider, model_id = key.split("/", 1)
        if provider not in PLATFORMS:
            continue
        lab, platform = PLATFORMS[provider]
        retire_date = dates.get((platform, model_id))
        if retire_date and retire_date < today.isoformat():
            continue
        tiers = [{k: v for k, v in t.items() if k != "type"} for t in snapshot["tiers"]]
        row = dict(id=model_id, provider=provider, lab=lab, platform=platform, name=snapshot.get("name") or model_id,
                   tiers=tiers, url=_source(provider, model_id), **snapshot["prices"])
        if snapshot.get("status"):
            row["status"] = snapshot["status"]
        if retire_date:
            row["retireDate"] = retire_date
        rates.append(row)
    return rates


def catalog_prices(raw, previous, observed_at):
    catalog = json.loads(raw)
    if not isinstance(catalog, dict) or not PLATFORMS.keys() & catalog.keys():
        raise ValueError("Missing direct providers in Models.dev catalog")
    observed_day = date.fromisoformat(observed_at[:10])
    cutoff = (observed_day - timedelta(days=179)).isoformat()
    items = [item for item in previous.get("items", []) if item["date"] >= cutoff]
    prior = previous.get("baseline", {})
    baseline = {}
    for provider, (lab, platform) in PLATFORMS.items():
        if provider not in catalog:
            continue
        for model_id, model in catalog[provider]["models"].items():
            if not re.fullmatch(r"[\w.-]+", model_id) or model_id.lower().endswith("-latest"):
                continue
            snapshot = _snapshot(model, lab)
            if not snapshot or model.get("id", model_id) != model_id:
                continue
            key = provider + "/" + model_id
            baseline[key] = snapshot
            old = prior.get(key)
            if not old or old["model"] != snapshot["model"] or _thresholds(old) != _thresholds(snapshot):
                continue
            # Cache coverage varies. Newly reported or missing rates are not zero.
            before, after = old["prices"].copy(), snapshot["prices"].copy()
            if "cache" not in before or "cache" not in after:
                before.pop("cache", None)
                after.pop("cache", None)
            if before != after:
                items.append(dict(id=model_id, name=model.get("name") or model_id, lab=lab, platform=platform,
                                  before=before, after=after, date=observed_day.isoformat(), observedAt=observed_at,
                                  url=_source(provider, model_id)))
    if not baseline:
        raise ValueError("No comparable model prices in the catalog")
    return dict(baseline=baseline, items=items)
