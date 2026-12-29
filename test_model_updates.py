import json
import unittest
from datetime import date, timedelta
from pathlib import Path
from subprocess import CompletedProcess
from tempfile import TemporaryDirectory
from unittest.mock import patch

from feeds import read
from model_updates import HISTORY_DAYS, model_payload, releases
from server import Store, now, update


class ModelUpdatesTests(unittest.TestCase):
    @patch("feeds.subprocess.run")
    def test_one_retry_for_interrupted_downloads(self, run):
        run.side_effect = [CompletedProcess([], 35, b"partial"), CompletedProcess([], 0, b"complete")]
        self.assertEqual(read("https://example.org/models"), "complete")
        self.assertEqual(run.call_count, 2)
        run.reset_mock()
        run.side_effect = [CompletedProcess([], 22, b"", b"Not found")]
        with self.assertRaises(OSError):
            read("https://example.org/missing")
        self.assertEqual(run.call_count, 1)

    def test_first_release_not_catalog_edit_listing_or_guess(self):
        today = date(2026, 12, 29)
        row = dict(name="Example One", release_date="2026-12-10", last_updated="2026-12-28",
                   limit={"context": 65536}, modalities={"input": ["text", "image"]},
                   links=[dict(url="https://example.org/guide", type="docs"),
                          dict(url="https://example.org/launch", type="announcement")])
        rows = {"lab/one": row, "lab/one-latest": row, "lab/month": dict(row, release_date="2026-12"),
                "lab/invalid": dict(row, release_date="2026-11-31"),
                "lab/next": dict(row, release_date="2026-12-30"),
                "lab/old": dict(row, release_date=(today - timedelta(days=HISTORY_DAYS)).isoformat())}
        model, = releases(json.dumps(rows), today)
        self.assertEqual((model["id"], model["date"]), ("lab/one", "2026-12-10"))
        self.assertEqual(model["url"], "https://example.org/launch")
        self.assertEqual(model["inputs"], ["text", "image"])
        self.assertEqual(model["context"], 65536)

    def test_empty_or_changed_catalog_preserves_cache(self):
        previous = dict(updated="2026-12-09T00:00:00Z", items=[dict(id="lab/old")])
        with patch("server.read", return_value="{}"), patch("builtins.print"):
            record = update("releases", previous)
        self.assertTrue(record["error"])
        self.assertEqual(record["items"], previous["items"])
        self.assertEqual(record["updated"], previous["updated"])

    def test_future_retirements_and_180_day_cutoff(self):
        today = date(2026, 12, 29)
        snapshots = {"openai_retirements": {"items": [
            dict(date=(today - timedelta(days=180)).isoformat(), id="old"),
            dict(date=(today - timedelta(days=179)).isoformat(), id="included"),
            dict(date="2027-02-01", id="future"),
        ]}}
        result = model_payload(snapshots, today)
        self.assertEqual([e["id"] for e in result["retirements"]], ["included", "future"])
        self.assertFalse(result["releases"])

    def test_models_do_not_affect_quota_events_or_providers(self):
        today = now().date().isoformat()
        release = dict(id="sample/name", lab="sample", date=today)
        retirement = dict(id="retiring", lab="openai", date=today)
        with TemporaryDirectory() as temp:
            store = Store(Path(temp) / "state.json")
            before = store.payload()
            store.state = {"snapshots": {
                "releases": dict(items=[release]), "openai_retirements": dict(items=[retirement])}}
            data = store.payload()
        for key in ("events", "sources", "providers"):
            self.assertEqual(before[key], data[key])
        self.assertEqual(data["models"]["releases"], [release])
        self.assertEqual(data["models"]["retirements"], [retirement])
