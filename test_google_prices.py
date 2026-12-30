import unittest

from google_prices import PRICE_URL, fetch_google_prices


NOTICE = (
    "<p>Gemini 3.8 Flash, Gemini 3.7 Flash, and CodeMender using these models "
    "are offered with introductory pricing through December 31, 2026. "
    "Starting January 1, 2027, standard pricing will apply.</p>"
)


def table(body, tier=""):
    cols = ["Model", "Type", "Region"] + [
        f"<p>Price (/1M tokens)</p><p>{limit} 200K {kind} tokens{tier}</p>"
        for kind in ("input", "cached input") for limit in ("&lt;=", "&gt;")
    ]
    headers = "".join(f"<th>{c}</th>" for c in cols)
    return f"<table><thead><tr>{headers}</tr></thead><tbody>{body}</tbody></table>"


def rows(model, inp, out, cache):
    def row(*cells):
        return "<tr>" + "".join(f"<td>{cell}</td>" for cell in cells) + "</tr>"
    return (
        row(model, "Input (text, image, video, audio)", "Global", inp, inp, cache, cache)
        + row("", "", "Non-global", "$9", "$9", "$8", "$8")
        + row("", "<p>Text output (response and reasoning)</p>", "Global", out, out, "N/A", "N/A")
    )


def change(name):
    return (
        rows(f"<p>{name} *</p><p>through December 31, 2026</p>", "$0.75", "$3.75", "$0.075")
        + rows(f"<p>{name}</p><p>Starting January 1, 2027</p>", "$1.50", "$7.50", "$0.15")
    )


class GooglePriceTests(unittest.TestCase):
    def test_only_announced_standard_global_rates(self):
        models = change("Gemini 3.8 Flash") + change("Gemini 3.7 Flash")
        other = change("Gemini 3.8 Flash Cyber") + change("Gemini 3.6 Flash") + change("Gemini 3.8 Flash TTS")
        page = (NOTICE + table(models, " with Priority") + table(other + models)
                + table(models, " with Flex/Batch"))
        prices = fetch_google_prices({PRICE_URL: page}.__getitem__)
        self.assertEqual(prices, [
            dict(id=f"gemini-{v}-flash", name=f"Gemini {v} Flash", lab="google", platform="Vertex AI",
                 date="2027-01-01", before=dict(input=0.75, output=3.75, cache=0.075),
                 after=dict(input=1.5, output=7.5, cache=0.15), url=PRICE_URL)
            for v in ("3.8", "3.7")
        ])

    def test_new_schedule_without_cache_rates(self):
        page = ("<p>Gemini 4 Flash-Lite is offered with introductory pricing before standard pricing.</p>"
                + table(rows("Gemini 4 Flash-Lite through June 30, 2028", "$2", "$3", "N/A")
                        + rows("Gemini 4 Flash-Lite starting July 1, 2028", "$4", "$6", "N/A")))
        event, = fetch_google_prices(lambda _: page)
        self.assertEqual(event["date"], "2028-07-01")
        self.assertEqual(event["after"], {"input": 4, "output": 6})

    def test_regular_price_table_without_offers(self):
        page = table(rows("Gemini 3.8 Flash", "$1.5", "$7.5", "$0.15"))
        self.assertEqual(fetch_google_prices(lambda _: page), [])

    def test_invalid_schedule_cannot_overwrite_last_good_snapshot(self):
        body = change("Gemini 3.8 Flash") + change("Gemini 3.7 Flash")
        page = NOTICE + table(body)
        for bad in ("", table(""), table(body), NOTICE + table(body, " with Priority"),
                    NOTICE + table(change("Gemini 3.8 Flash")), page.replace("$0.75", "$1.25", 1),
                    page.replace("January 1", "January 3"), page.replace("Global", "Non-global"),
                    page.replace("Text output", "Audio output", 1), page.replace("/1M", "/1K")):
            with self.subTest(page=bad[:80]), self.assertRaises(ValueError):
                fetch_google_prices(lambda _: bad)
