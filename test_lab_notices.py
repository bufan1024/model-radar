import unittest

from lab_notices import fetch


class LabNoticeTests(unittest.TestCase):
    def test_deepseek_announcement_uses_its_own_date_and_source(self):
        doc = """# Change Log
## Date: 2026-08-13
### DeepSeek-V4-Pro Update

**API Pricing Adjustment**

We will [adjust API pricing](https://api-docs.deepseek.com/rates) and adopt peak/off-peak pricing.
The new prices will take effect at 16:00 (UTC Time) on August 16, 2026.

See [the announcement](https://api-docs.deepseek.com/news/news260813.md).

### Another model
The API pricing remains unchanged.
"""
        row, = fetch("deepseek", lambda _: doc)
        self.assertEqual(row["date"], "2026-08-13")
        self.assertEqual(row["effective"], "2026-08-16T16:00:00+00:00")
        self.assertEqual(row["url"], "https://api-docs.deepseek.com/news/news260813")
        self.assertIn("adjust API pricing", row["text"])
        self.assertNotIn("promo", row)

    def test_temporary_api_offer_only(self):
        doc = """## Date: 2027-03-01
### Mobile subscription
App subscribers get a limited-time discount.
### Model launch
New API model, priced at $2 per million tokens. Batch API offers a 50% discount.
### Faster model
The API method and pricing remain unchanged. Tasks finish at lower cost.
### New API offer
Limited-time API pricing starting March 3, 2027 through March 6, 2027.
"""
        row, = fetch("deepseek", lambda _: doc)
        self.assertEqual((row["starts"], row["ends"], row["promo"]), ("2027-03-03", "2027-03-06", True))

    def test_xai_html_day_can_cover_multiple_entries(self):
        doc = """
<script>{"dateModified":"2026-12-16T00:00:00Z"}</script>
<h2>November</h2>
<div>November 2<span></span></div>
<h3 id="voice">Grok Voice</h3><p>Grok API now available at the same price.</p>
<h3 id="move">grok-image retired</h3>
<p>Requests are now served by <code>grok-new</code> at a lower per-image price.</p>
<h2>October 2025</h2>
<div>Oct 1<span></span></div>
<h3 id="change">Grok API</h3><p>We reduced API prices.</p></main>"""
        rows = fetch("xai", lambda _: doc)
        self.assertEqual([r["date"] for r in rows], ["2026-11-02", "2025-10-01"])
        self.assertTrue(rows[0]["url"].endswith("#move"))
        self.assertIn("served by grok-new", rows[0]["text"])
        with self.assertRaises(ValueError):
            fetch("xai", lambda _: doc.replace("November 2", "October 2"))

    def test_mistral_checks_body_and_avoids_non_api_posts(self):
        docs = {
            "https://docs.mistral.ai/llms.txt": """
  - [Price cut](/resources/release-notes/chat.md): 2027-01-05 · Improvement · Vibe Work
  - [Pricing update](/resources/release-notes/fees.md): 2027-01-04 · Improvement · API, Cloud
  - [New API model](/resources/release-notes/next.md): 2027-01-02 · Major release · API
""",
            "https://docs.mistral.ai/resources/release-notes/fees.md":
                "# Pricing update\n\n> 2027-01-04 · Improvement · API\n\nWe reduced the API token cost.",
        }
        row, = fetch("mistral", docs.__getitem__)
        self.assertEqual(row["url"], "https://docs.mistral.ai/resources/release-notes/fees")
        self.assertEqual(row["date"], "2027-01-04")
        docs[row["url"] + ".md"] = "# Price\n\n> 2027-01-04 · API\n\nAPI pricing starts at $2."
        self.assertEqual(fetch("mistral", docs.__getitem__), [])

    def test_structure_loss_is_distinct_from_no_price_changes(self):
        for lab in ("xai", "deepseek", "mistral"):
            with self.subTest(lab=lab), self.assertRaises(ValueError):
                fetch(lab, lambda _: "<html>Unavailable</html>")
        self.assertEqual(fetch("deepseek", lambda _: "## Date: 2026-10-01\n### New API\nNow available."), [])
