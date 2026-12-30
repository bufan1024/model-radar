import unittest

from asia_notices import SOURCES, fetch


class AsiaNoticeTests(unittest.TestCase):
    def test_kimi_month_only_dates_and_explicit_windows(self):
        page = """# Platform Changelog
**December 2026**
### Kimi API promotion
Limited-time 50% off for `kimi-example`. Starts on December 15, 2026 and ends January 5, 2027.
### New Kimi model
New Kimi model priced at $1/M.
### Kimi Code membership
Limited-time 50% off for Kimi API subscribers.
### Batch API
Batch inference is still priced at 60% of standard rates.

**October 2025**
* Updated docs, ended the Kimi Turbo half-price promotion.
* Released a model and reduced Kimi Turbo prices; discontinued `kimi-thinking-preview`.

**September 2025**
* Price reduction for the `kimi-example` API effective September 15, 2025."""
        docs = {"https://platform.kimi.ai/docs/platform-changelog.md": page}
        promo, expired, turbo, cut = fetch("moonshotai", docs.__getitem__)
        self.assertEqual(promo["date"], "2026-12")
        self.assertEqual(promo["starts"], "2026-12-15")
        self.assertEqual(promo["ends"], "2027-01-05")
        self.assertEqual(expired["date"], "2025-10")
        self.assertTrue(expired["promo"])
        self.assertNotIn("ends", expired)
        self.assertNotIn("ids", turbo)
        self.assertEqual(cut["ids"], ["kimi-example"])
        self.assertEqual(cut["effective"], "2025-09-15")
        self.assertNotIn("promo", cut)

    def test_minimax_only_use_confirmed_launch_offer_and_article_date(self):
        documents = {
            SOURCES["minimax"][1] + ".md": """# Models
#### Nov. 10, 2026
> [card] [MiniMax X Image](https://www.minimax.io/blog/image-x)
> New image model.
#### Oct. 21, 2026
> [card] [MiniMax X](https://www.minimax.io/blog/x)
> New language model priced at $1.
#### Oct. 17, 2026
> [card] [MiniMax Y](https://www.minimax.io/news/y)
> Free model API calls. Offer ends November 7, 2026, at 00:00 UTC.
#### Apr. 2026
> [card] [MiniMax Z](https://www.minimax.io/news/z)
> API price cut""",
            "https://platform.minimax.io/docs/pricing/overview.md":
                "# Pricing Overview\n> Limited-time offer: 50% off MiniMax-X-Image",
            "https://www.minimax.io/blog/image-x":
                "<time>2026-11-11</time><p>MiniMax API launch</p><p>50% off 4K for launch week.</p>",
        }
        image, free = fetch("minimax", documents.__getitem__)
        self.assertEqual(image["date"], "2026-11-11")
        self.assertEqual(image["ids"], ["MiniMax-X-Image"])
        self.assertEqual(image["text"], "50% off 4K for launch week.")
        self.assertNotIn("ends", image)
        self.assertEqual(free["ends"], "2026-11-07T00:00:00+00:00")

    def test_zai_regions_and_subscription_exclusion(self):
        global_doc = """**2026-12-01**

GLM-Next

* GLM-Next price reduction for API calls.

**2026-11-30**

GLM Coding Plan

* Limited-time 50% off subscription.

**2026-11-28**

GLM-Next
* 50% gain over GLM-Previous. API prices start at $1."""
        cn = "**2026-11-30**\n\nGLM-Next 模型公告\n* API 价格下调"
        offer, = fetch("zhipuai", {"https://docs.z.ai/release-notes/new-released.md": global_doc}.__getitem__)
        local, = fetch("bigmodel", {"https://docs.bigmodel.cn/cn/update/new-releases.md": cn}.__getitem__)
        self.assertEqual(offer["platform"], "Z.ai API · Global")
        self.assertEqual(local["platform"], "BigModel API · CN")
        self.assertEqual(fetch("zhipuai", lambda _: "**2026-10-17**\nGLM-Next API release"), [])

    def test_missing_primary_document_raises(self):
        for lab in SOURCES:
            with self.subTest(lab=lab), self.assertRaises(ValueError):
                fetch(lab, lambda _: "Try again later")
