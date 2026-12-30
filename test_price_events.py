import json
from datetime import date, datetime, timezone
import unittest
from unittest.mock import patch

from model_updates import price_schedule, model_payload
from server import Store, update, ROOT
from test_catalog_prices import model


class PriceEventTests(unittest.TestCase):
    today = date(2026, 12, 30)

    def setUp(self):
        self.google = json.loads((ROOT / "data" / "vertex-prices.json").read_text())

    def test_estimate_is_scoped_to_the_actual_offer(self):
        items = self.google["items"]
        rows = price_schedule(items + [dict(items[0], date="2027-03-01"),
                                       dict(items[0], id="other")], {}, self.today)
        self.assertEqual(len(rows), 4)
        self.assertEqual({r["id"] for r in rows if 'estimatedAt' in r}, {"gemini-3.7-flash", "gemini-3.8-flash"})
        for row in rows[:2]:
            self.assertNotIn('effectiveAt', row)
            self.assertEqual(row["date"], '2027-01-01')
            self.assertEqual(datetime.fromisoformat(row["estimatedAt"]).astimezone(timezone.utc),
                             datetime(2027, 1, 1, 8, tzinfo=timezone.utc))

    def test_schedule_reconciles_corrections_withdrawals_and_history(self):
        previous = self.google
        self.assertEqual(price_schedule([], previous, self.today), [])
        corrected = dict(previous["items"][0], after=dict(input=2, output=8))
        rows = price_schedule([corrected], previous, self.today)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["after"]["output"], 8)
        self.assertEqual(price_schedule([], previous, date(2027, 1, 2)), previous["items"])
        self.assertEqual(price_schedule([], previous, date(2027, 7, 1)), [])

    @patch("builtins.print")
    @patch("server.fetch", side_effect=OSError("offline"))
    @patch("server.now", return_value=datetime(2026, 12, 30, 4, tzinfo=timezone.utc))
    def test_offline_snapshot_marks_failure_and_keeps_actual_timestamp(self, *_):
        seed = update("vertex_prices", {})
        self.assertTrue(seed["error"])
        self.assertEqual(seed["updated"], self.google["updated"])
        self.assertEqual(len(seed["items"]), 2)
        self.assertTrue(all(r["estimatedAt"] for r in seed["items"]))
        self.assertEqual(update("vertex_prices", seed), seed)

    @patch("builtins.print")
    def test_baseline_survives_failures_without_mixing_prices_into_resets(self, _):
        def read_price(value):
            return json.dumps({"openai":{"models":{"example":model(value,4)}}})
        with patch("server.fetch", side_effect=[read_price(1), OSError("offline"), read_price(2)]):
            initial = update("catalog_prices", {})
            failed = update("catalog_prices", initial)
            recovered = update("catalog_prices", failed)
        self.assertTrue(failed["error"])
        self.assertEqual(failed["baseline"], initial["baseline"])
        self.assertNotIn("error", recovered)
        self.assertEqual(len(recovered["items"]), 1)
        store = Store()
        store.state = dict(snapshots={"catalog_prices": recovered})
        data = store.payload()
        self.assertFalse(data["events"])
        self.assertEqual(len(data["models"]["prices"]), 1)
        self.assertNotIn("baseline", json.dumps(data))
        price, = data["models"]["prices"]
        self.assertNotIn("estimatedAt", price)
        self.assertEqual(price["observedAt"], recovered["updated"])
