import json
import unittest

from catalog_prices import catalog_prices


def model(input_price=1, output_price=4, **cost):
    return {"name": "Test", "modalities": {"input": ["text", "image"], "output": ["text"]},
            "cost": dict(input=input_price, output=output_price, **cost)}


def observe(models, previous=None, day="2026-12-29"):
    raw = json.dumps({provider: {"models": rows} for provider, rows in models.items()})
    return catalog_prices(raw, previous or {}, day + "T10:00:00+00:00")


class CatalogPriceTests(unittest.TestCase):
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
