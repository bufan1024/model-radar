from datetime import date
import json
import unittest
from unittest.mock import patch

from model_updates import fetch_models, model_payload
from server import update


class OfficialNoticeTests(unittest.TestCase):
    today = date(2026, 12, 30)

    def test_dated_promotion_has_one_record_and_isolated_status(self):
        text = ("Limited-time pricing for the Kimi API. Starts on January 1, 2027 at 09:30 UTC "
                "and ends on February 1, 2027 at 12:30 UTC.")
        doc = "**December 2026**\n" + ("### Kimi API offer\n" + text + "\n") * 2
        feed = "moonshotai_notices"
        result = fetch_models(feed, lambda _: doc)
        notice, = result
        self.assertEqual(notice["date"], "2026-12")
        self.assertEqual(notice["starts"], "2027-01-01T09:30:00+00:00")
        self.assertEqual(notice["ends"], "2027-02-01T12:30:00+00:00")
        payload = model_payload({feed: dict(items=result)}, self.today)
        self.assertEqual(payload["notices"], [dict(notice, feed=feed)])
        self.assertFalse(any(payload[k] for k in ("prices", "rates", "retirements", "releases")))
        self.assertEqual(next(s for s in payload["sources"] if s["id"] == feed)["count"], 1)

    def test_chinese_announcement_requires_explicit_zone_for_clock(self):
        source = "**2026-12-30**\nGLM-X 模型\n* API 限时半价，活动截至{}2027年1月2日 12:30。"
        for zone, expected in [("", "2027-01-02"), ("北京时间", "2027-01-02T12:30:00+08:00")]:
            offer, = fetch_models("bigmodel_notices", lambda _: source.format(zone))
            self.assertEqual(offer["ends"], expected)
            self.assertEqual(offer["lab"], "zhipuai")
            self.assertIn("CN", offer["platform"])

    def test_withdrawn_notice_and_failed_fetch_are_different(self):
        feed = "anthropic_notices"
        card = "### December 30, 2026\n* Limited-time pricing ends January 30, 2027."
        with patch("server.read", return_value=card):
            first = update(feed, {})
        with patch("server.read", return_value="offline"), patch("builtins.print"):
            stale = update(feed, json.loads(json.dumps(first)))
        self.assertTrue(stale["error"])
        self.assertEqual(stale["updated"], first["updated"])
        self.assertEqual(stale["items"], first["items"])
        self.assertEqual(len(stale["items"]), 1)
        with patch("server.read", return_value="### December 30, 2026\n* Added an API tool."):
            current = update(feed, stale)
        self.assertNotIn("error", current)
        self.assertEqual(current["items"], [])

    def test_window_keeps_active_offers_without_granting_extra_history(self):
        rows = [dict(date="2025-09", ends="2027-01-01"), dict(date="2025-05-01"),
                dict(date="2026-07"), dict(date="2026-06")]
        d = model_payload({"moonshotai_notices": dict(items=rows)}, self.today)
        self.assertEqual([r["date"] for r in d["notices"]], ["2025-09", "2026-07"])

    def test_invalid_schedule_cannot_be_published(self):
        doc = "### December 1, 2026\n* Promotional pricing starts December 9, 2026 and ends December 5, 2026."
        with self.assertRaises(ValueError):
            fetch_models("anthropic_notices", lambda _: doc)
