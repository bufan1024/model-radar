import unittest

from gemini_retirements import GEMINI_URL, fetch_gemini_retirements


def section(heading, *entries):
    rows = "".join(
        f"<tr><th>`{model}`</th><th>May 1, 2024</th><th>{end}</th><th>{replacement}</th></tr>"
        for model, end, replacement in entries
    )
    return (f"### {heading}\n<table><thead><tr><th>Model</th><th>Release date</th>"
            "<th>Shutdown date</th><th>Recommended replacement</th></tr></thead>"
            f"<tbody>{rows}</tbody></table>\n")


class GeminiRetirementTests(unittest.TestCase):
    def test_only_completed_model_shutdowns(self):
        page = (
            section("Preview models", ("still-active", "June 1, 2024", ""))
            + section("Deprecated models {#live-api-deprecated-models}",
                      ("old-live", "June 3, 2024", "`new-live` or [a newer model](/docs/models)"),
                      ("still-routed", "June 1, 2024", "`new` (requests automatically route to `new`)"),
                      ("redirect", "June 2, 2024", "`new` (API requests to `old` route to `new`)"),
                      ("earliest", "No earlier than June 5, 2024", ""),
                      ("unknown", "No shutdown date announced", ""),
                      ("future", "June 2, 2999", ""))
            + section("Deprecated agents", ("old-agent", "July 1, 2024", ""))
            + section("Deprecated models", ("old-music", "July 4, 2024", "None (no automatic rerouting)"))
        )
        live, music = fetch_gemini_retirements(lambda _: page)
        self.assertEqual(live, dict(id="old-live", name="old-live", lab="google", platform="Gemini API",
                                    date="2024-06-03", replacement="new-live or a newer model",
                                    url=GEMINI_URL + "#live-api-deprecated-models"))
        self.assertEqual(music["replacement"], "")

    def test_changed_source_raises_instead_of_clearing_cache(self):
        body = section("Deprecated models", ("model", "May 1, 2025", ""))
        for page in ["", body.replace("Shutdown date", "Earliest shutdown date")]:
            with self.assertRaises(ValueError):
                fetch_gemini_retirements(lambda _: page)
