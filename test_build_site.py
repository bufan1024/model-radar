import json
from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from build_site import build
from server import now


class SiteTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.site = Path(directory.name) / "site"
        self.cache = self.site.parent / "cache.json"
        self.public = self.site / "api" / "events.json"
        self.previous = (now() - timedelta(hours=2)).isoformat()
        self.cache.write_text(json.dumps(dict(checked=self.previous, snapshots={
            "rss": dict(updated=self.previous, items=[self.event("old", "rss")]),
            "codex": dict(updated=self.previous, items=[self.event("reset", "codex")]),
        })))

    def event(self, key, feed):
        return dict(key=key, at=self.previous, provider="codex", title=key,
                    kind="gift" if feed == "rss" else "reset", sources=[dict(feed=feed)])

    @patch("builtins.print")
    def test_snapshot_preserves_history_and_failed_sources(self, _):
        def fetch(feed):
            if feed == "codex":
                raise OSError("offline")
            return [self.event("new", feed)] if feed == "rss" else []

        with patch("server.fetch", side_effect=fetch):
            build(self.site, self.cache)
        data = json.loads(self.public.read_text())
        self.assertTrue(data["readOnly"])
        self.assertNotIn("snapshots", data)
        self.assertEqual({e["key"] for e in data["events"]}, {"old", "new", "reset"})
        source = next(s for s in data["sources"] if s["id"] == "codex")
        self.assertTrue(source["error"])
        self.assertEqual(source["updated"], self.previous)

    @patch("builtins.print")
    def test_failed_or_empty_build_does_not_publish(self, _):
        self.public.parent.mkdir(parents=True)
        self.public.write_text("previous")
        with patch("server.fetch", side_effect=OSError("offline")), self.assertRaises(RuntimeError):
            build(self.site, self.cache)
        self.cache.unlink()
        with patch("server.fetch", return_value=[]), self.assertRaises(RuntimeError):
            build(self.site, self.cache)
        self.assertEqual(self.public.read_text(), "previous")


if __name__ == "__main__":
    unittest.main()
