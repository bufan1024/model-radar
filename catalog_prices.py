"""Changes in Models.dev's standard USD prices per million text tokens."""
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


def _snapshot(model, lab):
    modes = model.get("modalities") or {}
    if "text" not in modes.get("input", []) or modes.get("output") != ["text"]:
        return None
    canonical = model.get("canonical_model_id")
    if model.get("provider") or (canonical and not canonical.startswith(lab + "/")):
        return None
    cost = model.get("cost") or {}
    if not _price(cost.get("input")) or not _price(cost.get("output")):
        return None
    prices = {"input": cost["input"], "output": cost["output"]}
    if _price(cost.get("cache_read")):
        prices["cache"] = cost["cache_read"]
    # Only compare base rates. Changes to the base context band or underlying
    # model require a fresh baseline, not a price change.
    tiers = [row["tier"] for row in cost.get("tiers", [])]
    if not tiers and cost.get("context_over_200k"):
        tiers = [{"type": "context", "size": 200000}]
    return dict(model=canonical, tiers=tiers, prices=prices)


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
            if not old or old["model"] != snapshot["model"] or old["tiers"] != snapshot["tiers"]:
                continue
            # Cache coverage varies. Newly reported or missing rates are not zero.
            before, after = old["prices"].copy(), snapshot["prices"].copy()
            if "cache" not in before or "cache" not in after:
                before.pop("cache", None)
                after.pop("cache", None)
            if before != after:
                items.append(dict(id=model_id, name=model.get("name") or model_id, lab=lab, platform=platform,
                                  before=before, after=after, date=observed_day.isoformat(), observedAt=observed_at,
                                  url=f"https://github.com/anomalyco/models.dev/blob/dev/providers/{provider}/models/{model_id}.toml"))
    if not baseline:
        raise ValueError("No comparable model prices in the catalog")
    return dict(baseline=baseline, items=items)
