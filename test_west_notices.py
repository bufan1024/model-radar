import unittest

from west_notices import SOURCES, fetch


class WestNoticesTests(unittest.TestCase):
    def test_openai_repeated_heading_and_minimum_not_an_expiry(self):
        doc = """## What's new
Lowered the prices for an undated example.

## Changelog
### August, 2026
#### Aug 21

Feature

Added API cost reporting.

#### Aug 21

Update · Model: gpt-x

GPT-X now costs $4 per million input tokens. Promotional pricing is available at least through November 21, 2026. See [pricing](https://example.org).

### July, 2026
#### Jul 30

Update · Model: gpt-a · Model: gpt-b · Model: gpt-c

Starting July 30, GPT-A costs 80% less, while GPT-B costs 20% less.

GPT-C has a faster mode at twice the price.
"""
        promo, cut = fetch("openai", lambda url: doc)
        self.assertEqual(promo["date"], "2026-08-21")
        self.assertTrue(promo["promo"])
        self.assertNotIn("ends", promo)
        self.assertIn("at least through", promo["text"])
        self.assertNotIn("example.org", promo["text"])
        self.assertEqual(cut["ids"], ["gpt-a", "gpt-b"])
        self.assertEqual(cut["effective"], "2026-07-30")
        self.assertTrue(cut["url"].startswith(SOURCES["openai"][1] + "#"))

    def test_claude_cache_cut_and_rescinded_increase(self):
        doc = """### October 7, 2026
* We lowered the price of cache reads on Claude Sonnet 5.5 from $0.20 to $0.10. Cache writes are unchanged.
* Claude Code subscribers can use promotional pricing until January 1, 2027.

### September 4, 2026
* We launched **Claude Sonnet 5.5** (`claude-sonnet-5-5`). It costs $2 per MTok.

### August 10, 2026
* Introductory pricing for Claude Sonnet 5 is now the standard price. The announced price increase effective September 1, 2026, will not occur.
"""
        cut, cancelled = fetch("anthropic", lambda url: doc)
        self.assertEqual(cut["ids"], ["claude-sonnet-5-5"])
        self.assertTrue(cut["url"].endswith("#october-7-2026"))
        self.assertIn("unchanged", cut["text"])
        self.assertNotIn("promo", cancelled)
        self.assertNotIn("effective", cancelled)
        self.assertIn("will not occur", cancelled["text"])

    def test_explicit_promo_dates(self):
        doc = """### December 1, 2026
* Promotional pricing for Claude Example starts on December 2, 2026 and runs through January 15, 2027.
* Pricing for Claude Example on Amazon Bedrock will increase effective January 5, 2027.
"""
        item, = fetch("anthropic", lambda url: doc)
        self.assertEqual(item["date"], "2026-12-01")
        self.assertEqual(item["starts"], "2026-12-02")
        self.assertEqual(item["ends"], "2027-01-15")

    def test_launch_price_and_standard_discount_are_not_changes(self):
        doc = """## Changelog
### March, 2026
#### Mar 10

Feature · Model: gpt-x

Released GPT-X, which costs 50% less than GPT-Y. Standard pricing is $2 per MTok. Batch supports a 50% discount.
"""
        self.assertEqual(fetch("openai", lambda url: doc), [])

    def test_missing_changelog_fails_the_feed(self):
        for lab in SOURCES:
            with self.assertRaises(ValueError):
                fetch(lab, lambda url: "<html>Service unavailable</html>")
