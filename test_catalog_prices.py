import json
import unittest
from datetime import date

from catalog_prices import catalog_prices
from model_updates import model_payload


def model(input_price=1, output_price=4, **cost):
    return {"name": "Test", "modalities": {"input": ["text", "image"], "output": ["text"]},
            "cost": dict(input=input_price, output=output_price, **cost)}


def observe(models, previous=None, day="2026-12-29"):
    raw = json.dumps({provider: {"models": rows} for provider, rows in models.items()})
    return catalog_prices(raw, previous or {}, day + "T10:00:00+00:00")


class CatalogPriceTests(unittest.TestCase):
    def test_new_model_is_listed_immediately_and_only_changes_make_news(self):
        today = date(2026, 12, 30)
        models = {"openai": {"existing": model()}}
        first = observe(models)
        models["openai"]["new-id"] = model(2)
        second = observe(models, first)
        payload = model_payload({"catalog_prices": second}, today)
        self.assertEqual({m["id"]: m["input"] for m in payload["rates"]}, {"existing": 1, "new-id": 2})
        self.assertEqual(payload["prices"], [])

        models["openai"]["new-id"] = model(0.5)
        third = observe(models, second, "2026-12-30")
        payload = model_payload({"catalog_prices": third}, today)
        update, = payload["prices"]
        self.assertEqual((update["id"], update["before"]["input"], update["after"]["input"]), ("new-id", 2, 0.5))
        self.assertEqual({m["id"]: m["input"] for m in payload["rates"]}, {"existing": 1, "new-id": 0.5})

    def test_current_prices_include_context_tiers_without_generating_events(self):
        cost = model(0.1, 0.5, cache_read=0.01,
                     tiers=[dict(tier=dict(type="context", size=100000), input=0.5, output=2.5, cache_read=0.05)],
                     context_over_200k=dict(input=99, output=99))
        snapshot = observe({"anthropic": {"haiku": dict(cost, name="Haiku", status="beta")},
                            "zai": {"glm": model(context_over_200k=dict(input=2, cache_read=None))}})
        payload = model_payload({"catalog_prices": snapshot}, date(2026, 12, 30))
        self.assertEqual(payload["prices"], [])
        haiku, glm = payload["rates"]
        self.assertEqual((haiku["provider"], haiku["name"], haiku["status"]), ("anthropic", "Haiku", "beta"))
        self.assertEqual((haiku["input"], haiku["output"], haiku["cache"]), (0.1, 0.5, 0.01))
        self.assertEqual(haiku["tiers"], [dict(size=100000, input=0.5, output=2.5, cache=0.05)])
        self.assertEqual((glm["provider"], glm["lab"], glm["platform"]), ("zai", "zhipuai", "Z.ai API"))
        self.assertTrue(glm["url"].endswith("/providers/zai/models/glm.toml"))
        self.assertNotIn("cache", glm)
        self.assertEqual(glm["tiers"], [dict(size=200000, input=2)])

    def test_rates_use_official_platform_and_exact_id_even_outside_history(self):
        today = date(2026, 12, 30)
        snapshots = {
            "catalog_prices": observe({"openai": {"old": model(), "new": model(), "new-alias": model(),
                                                  "today": model(), "legacy": dict(model(), status="deprecated")}}),
            "openai_retirements": {"items": [
                dict(id="old", platform="OpenAI API", date="2025-01-01"),
                dict(id="new", platform="OpenAI API", date="2027-01-01"),
                dict(id="today", platform="OpenAI API", date="2026-12-30")]},
            "gemini_retirements": {"items": [dict(id="new-alias", platform="Gemini API", date="2026-01-02")]},
        }
        payload = model_payload(snapshots, today)
        rows = {r["id"]: r for r in payload["rates"]}
        self.assertEqual(set(rows), {"new", "new-alias", "today", "legacy"})
        self.assertEqual(rows["new"]["retireDate"], "2027-01-01")
        self.assertEqual(rows["today"]["retireDate"], "2026-12-30")
        self.assertNotIn("retireDate", rows["new-alias"])
        self.assertEqual(rows["legacy"]["status"], "deprecated")

    def test_old_baseline_needs_no_migration_or_invented_tier_rates(self):
        previous = {"baseline": {"xai/grok": dict(model=None, tiers=[dict(type="context", size=200000)],
                                                 prices=dict(input=1, output=4))}, "items": []}
        old, = model_payload({"catalog_prices": previous}, date(2026, 12, 30))["rates"]
        self.assertEqual((old["name"], old["tiers"]), ("grok", [dict(size=200000)]))
        tier = dict(tier=dict(type="context", size=200000), input=4, output=8)
        first = observe({"xai": {"grok": model(tiers=[tier])}}, previous)
        self.assertEqual(first["items"], [])
        changed = observe({"xai": {"grok": model(2, tiers=[tier])}}, previous)
        self.assertEqual(changed["items"][0]["before"], dict(input=1, output=4))
        self.assertEqual(changed["items"][0]["after"], dict(input=2, output=4))

    def test_first_observation_and_changes_keep_exact_platform_and_timestamp(self):
        first = observe({"openai": {"gpt-test": model(cache_read=0.05)}})
        self.assertFalse(first["items"])
        saved = json.loads(json.dumps(first))
        second = observe({"openai": {"gpt-test": model(0.75, 3.75, cache_read=0.025)}}, saved)
        row, = second["items"]
        self.assertEqual(row["before"], {"input": 1, "output": 4, "cache": 0.05})
        self.assertEqual(row["after"], {"input": 0.75, "output": 3.75, "cache": 0.025})
        self.assertEqual(row["platform"], "OpenAI API")
        self.assertEqual(row["observedAt"], "2026-12-29T10:00:00+00:00")
        self.assertEqual(row["date"], "2026-12-29")
        self.assertTrue(row["url"].endswith("/providers/openai/models/gpt-test.toml"))
        self.assertEqual(first, saved)
        third = observe({"openai": {"gpt-test": model(0.75, 3.75, cache_read=0.025)}}, second)
        self.assertEqual(third, second)

    def test_missing_cache_and_missing_model_are_not_price_changes(self):
        first = observe({"anthropic": {"a": model(cache_read=0.3), "b": model()}})
        second = observe({"anthropic": {"a": model(), "c": model()}}, first)
        third = observe({"anthropic": {"a": model(cache_read=0.1), "b": model(2)}}, second)
        self.assertFalse(third["items"])
        fourth = observe({"anthropic": {"a": model(cache_read=0.2)}}, third)
        row, = fourth["items"]
        self.assertEqual((row["before"]["cache"], row["after"]["cache"]), (0.1, 0.2))
        final = observe({"anthropic": {"a": model(3)}}, fourth)
        self.assertNotIn("cache", final["items"][-1]["before"])
        self.assertNotIn("cache", final["items"][-1]["after"])

    def test_only_direct_billing_and_comparable_text_models(self):
        models = {
            "google": {"gemini": model(), "photo": dict(model(), modalities={"input": ["text"], "output": ["text", "image"]})},
            "google-vertex": {"gemini": model(7)},
            "minimax": {"other": dict(model(), canonical_model_id="deepseek/other")},
            "minimax-coding-plan": {"m": model()},
            "zai": {"glm": model()},
            "openai": {"bad": model(None), "bool": model(True), "zero": model(0), "missing": {"cost": {}},
                       "embedding": model(2, 0), "moving-latest": model(), "invalid": model(float("nan"))},
        }
        first = observe(models)
        self.assertEqual(set(first["baseline"]), {"google/gemini", "zai/glm"})
        models["google-vertex"]["gemini"] = model(3)
        models["zai"]["glm"] = model(0.5)
        row, = observe(models, first)["items"]
        self.assertEqual((row["id"], row["lab"]), ("glm", "zhipuai"))

    def test_deployment_or_tier_change_restarts_baseline(self):
        def snapshot(price, threshold, tier_price, canonical):
            tiers = [{"tier": {"type": "context", "size": threshold}, "input": tier_price}]
            return {"xai": {"grok": dict(model(price, tiers=tiers), canonical_model_id=canonical)}}

        first = observe(snapshot(1, 200000, 4, "xai/a"))
        second = observe(snapshot(1, 200000, 8, "xai/a"), first)
        third = observe(snapshot(2, 100000, 8, "xai/a"), second)
        fourth = observe(snapshot(3, 100000, 8, "xai/b"), third)
        self.assertFalse(fourth["items"])

    def test_history_window_and_invalid_input(self):
        saved = {"items": [{"date": "2026-07-02"}, {"date": "2026-07-03"}]}
        current = observe({"deepseek": {"d": model()}}, saved)
        self.assertEqual(current["items"], [{"date": "2026-07-03"}])
        with self.assertRaises(ValueError):
            catalog_prices("{}", saved, "2026-12-29T10:00:00+00:00")
