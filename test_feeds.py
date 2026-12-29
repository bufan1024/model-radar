import json
import unittest
from unittest.mock import patch

from feeds import api_items, instant, merge, minimax_offer, promotion_end, rss_items, schedule_items
from server import Store, update


class FeedTests(unittest.TestCase):
    def test_date_only_reset_and_banked_benefit(self):
        row = dict(id="q", announced=True, announced_at="2026-09-22", kind="reset",
                   reset_type="full", scope="existing Token Plan Personal Edition subscriptions")
        events = api_items("qwen", json.dumps({"data": [
            row, dict(row, id="gift", reset_type="banked", announced_at="2026-08-05"),
        ]}))
        rows = merge({"qwen": {"items": events}})
        self.assertEqual([(e["at"], e["kind"]) for e in rows],
                         [("2026-09-22", "reset"), ("2026-08-05", "card")])
        self.assertIn("个人版", rows[0]["scope"])

    def test_partial_restoration_does_not_limit_the_audience(self):
        row = dict(id="k", announced=True, announced_at="2026-10-25T20:14:44Z", kind="reset",
                   reset_type="partial", scope="every subscriber on every plan",
                   text="A reset restoring 25% of their monthly quota")
        entry, = api_items("kimi", json.dumps({"data": [row]}))
        self.assertIn("25%", entry["title"])
        self.assertEqual(entry["scope"], "所有订阅用户")

    def test_grok_unannounced_reports_excluded_and_bot_boost_separate(self):
        row = dict(id="g", announced=True, announced_at="2026-12-22T23:02:58Z", kind="policy",
                   text="Doubled weekly limits for all Grok Bot users through January 4.")
        entry, = api_items("grok", json.dumps({"data": [
            row, dict(row, id="unannounced", announced=False, kind="reset", reset_type="full"),
        ]}))
        self.assertEqual(entry["kind"], "boost")
        self.assertIn("Grok Bot", entry["scope"])
        self.assertIsNone(entry["end"])

    def test_new_rss_product_names(self):
        items = "".join(
            f"<item><category>{name}</category><title>额度重置</title>"
            "<pubDate>Thu, 24 Dec 2026 04:44:52 GMT</pubDate></item>"
            for name in ["Kimi Code", "Qwen", "GLM", "Grok Bot", "Muse Code"]
        )
        rows = rss_items(f"<rss><channel>{items}</channel></rss>")
        self.assertEqual([e["provider"] for e in rows], ["kimi", "qwen", "glm", "grok", "musecode"])

    def test_cross_year_promotion_in_pacific_time(self):
        start = instant("2026-12-21T19:45:12Z")
        self.assertEqual(promotion_end("2x usage until Jan 3, 4pm PT", start), "2027-01-04T00:00:00+00:00")
        self.assertIsNone(promotion_end("Tomorrow", start))

    def test_minimax_schedule_and_removed_offer(self):
        path = "\n## 活动时间\nPath: /m-plan/off-peak-offer\n"
        times = path + "每日 23:00 至次日 09:00（北京时间），结束时间另行公告。"
        entry, = minimax_offer(times, path + "双倍")
        self.assertEqual(entry["daily"], ["23:00", "09:00"])
        self.assertIsNone(entry["at"])
        with self.assertRaises(ValueError):
            minimax_offer(times, path + "已结束")

    def test_resolved_preview_and_distinct_grants(self):
        items = "".join(
            f"<item><category>MiniMax Code</category><title>{title}</title>"
            f"<link>https://example.org/{key}</link><pubDate>Thu, 24 Dec 2026 04:44:52 GMT</pubDate></item>"
            for key, title in [("a", "额度重置"), ("b", "赠送重置卡"), ("c-teaser", "额度即将重置（重置完成）"),
                               ("d", "即将发布新模型")]
        )
        rows = rss_items(f"<rss><channel>{items}</channel></rss>")
        self.assertEqual([e["kind"] for e in rows], ["reset", "card", "preview"])
        self.assertTrue(rows[-1]["resolved"])
        self.assertEqual(len(merge({"rss": {"items": rows}})), 3)

    def test_only_named_quota_and_no_inferred_reset(self):
        row = dict(id="a", announced=True, announced_at="2026-12-01T06:19:00Z", kind="reset", reset_type="full",
                   text="Resetting Gemini quota on AGY. Argon is leaving.")
        data = json.dumps({"data": [row, dict(row, id="b", announced=False)]})
        entry, = api_items("antigravity", data)
        self.assertNotIn("Argon", entry["title"])

    def test_failed_feed_keeps_previous_success(self):
        previous = dict(updated="2026-12-20T12:00:00Z", items=[{"key": "one"}])
        with patch("server.fetch", side_effect=OSError("offline")), patch("builtins.print"):
            snapshot = update("claude", previous)
        self.assertTrue(snapshot["error"])
        self.assertEqual(snapshot["updated"], previous["updated"])
        self.assertEqual(snapshot["items"], previous["items"])

    def test_only_explicit_future_direct_schedules(self):
        plan = dict(reset_type="full", status="pending", scheduled_for="2099-01-01T10:00:00+08:00",
                    observed_at="2026-12-29T00:58:05Z", tweet_url="https://example.org/post")
        def schedules(provider, row):
            return schedule_items(json.dumps({"data": [{"id": provider, "scheduled_reset": row,
                                                        "active_watch": {"expires_at": plan["scheduled_for"]}}]}))

        for row in [None, dict(plan, reset_type="banked"), dict(plan, status="awaiting_confirmation"),
                    dict(plan, scheduled_for="2020-01-01T00:00:00Z"), dict(plan, scheduled_for="2099-01-01")]:
            self.assertEqual(schedules("codex", row), [])
        self.assertEqual(schedules("gemini", dict(plan, text="Gemini quota reset")), [])
        ag, = schedules("gemini", dict(plan, text="Quota reset in Antigravity"))
        self.assertEqual(ag["provider"], "antigravity")

        row, = schedules("codex", plan)
        rss = dict(kind="preview", provider="codex", at="2026-12-29T01:00:00Z", title="重置预告",
                   sources=[{"feed": "rss"}], note="公告")
        snapshots = {"schedules": {"items": [row]}, "rss": {"items": [rss]}}
        merged, = merge(snapshots)
        self.assertEqual(merged["scheduledAt"], "2099-01-01T02:00:00+00:00")
        self.assertEqual(merged["at"], "2026-12-29T00:58:05+00:00")
        self.assertEqual([s["feed"] for s in merged["sources"]], ["schedules", "rss"])
        row["scheduledAt"] = "2020-01-01T00:00:00Z"
        self.assertEqual(merge(snapshots), [rss])

    def test_cache_before_schedules(self):
        with patch("server.CACHE") as cache:
            cache.read_text.return_value = json.dumps({"checked": "2026-12-29T00:00:00Z",
                                                       "snapshots": {"codex": {"items": []}}})
            store = Store()
        self.assertEqual(store.age(), float("inf"))
        self.assertEqual(next(s for s in store.payload()["sources"] if s["id"] == "schedules")["count"], 0)


if __name__ == "__main__":
    unittest.main()
