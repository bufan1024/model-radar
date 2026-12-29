import unittest

from retirements import RETIREMENTS, fetch_retirements


OPENAI = """
## Upcoming deprecations
| Shutdown date | Affected model | Status | Recommended replacement | Notice date |
| --- | --- | --- | --- | --- |
| **Jan 14, 2027** | <a id="gpt4"></a>`gpt-4o`, `gpt-4o-2024-11-20` | Deprecated | `gpt-6-luna` | Oct 14, 2026 |

## Feature and endpoint deprecations
| Shutdown date | Affected feature or endpoint | Status | Recommended replacement | Notice date |
| --- | --- | --- | --- | --- |
| **Jan 11, 2027** | `gpt-5.2` with fast processing | Deprecated | Standard | Nov 18, 2026 |

## Past deprecations
| Shutdown date | Affected model or feature | Listed replacement | Notice date |
| --- | --- | --- | --- |
| **Mar 26, 2026** | `gpt-4-0314` | `gpt-5` | Sep 26, 2025 |
| **Mar 26, 2026** | `gpt-4-0125-preview` (including `gpt-4-turbo-preview` and `gpt-4-turbo-preview-completions`, which point to this snapshot) | `gpt-5` | Sep 26, 2025 |
| **Jun 13, 2024** Earliest estimate | `gpt-4-0314` | `gpt-4o` | Jun 13, 2023 |
| **Jan 4, 2024** | Fine-tuning on `ada` | `babbage-002` | Jul 6, 2023 |
| **Jan 4, 2024** | `/v1/edits` | `/v1/chat/completions` | Jul 6, 2023 |
"""

ANTHROPIC = """
## Model status
| API model name | Current state | Deprecated | Tentative retirement date |
| --- | --- | --- | --- |
| claude-opus-5-6 | Active | N/A | Not sooner than December 21, 2027 |
| claude-mythos-preview | Deprecated | June 9, 2026 | To be announced |

## Deprecation history
### 2026-11-23: Claude Opus 4.5 model
| Retirement date | Deprecated model | Recommended replacement |
| --- | --- | --- |
| January 22, 2027 | `claude-opus-4-5-20251101` | `claude-opus-5-6` or `claude-opus-5-5` |

This retirement includes `claude-opus-4-5`, the same model's ID without a date.

### 2026-06-05: Claude Opus 4.1 model
| Retirement date | Deprecated model | Recommended replacement |
| --- | --- | --- |
| August 5, 2026 | `claude-opus-4-1-20250805` | `claude-opus-4-8` |

## API parameter deprecations
### Parameter updates
"""


class RetirementTests(unittest.TestCase):
    def test_openai_shutdown_including_snapshots_not_training_or_features(self):
        platform, url = RETIREMENTS["openai_retirements"]
        requested = []
        items = fetch_retirements("openai_retirements", lambda target: requested.append(target) or OPENAI)
        self.assertEqual(requested, [url + ".md"])
        self.assertEqual(items[0], dict(id="gpt-4o", name="gpt-4o", lab="openai", date="2027-01-14",
                                        replacement="gpt-6-luna", url=url, platform=platform))
        self.assertEqual([item["id"] for item in items], [
            "gpt-4o", "gpt-4o-2024-11-20", "gpt-4-0314", "gpt-4-0125-preview",
            "gpt-4-turbo-preview", "gpt-4-turbo-preview-completions",
        ])
        self.assertEqual(items[2]["date"], "2026-03-26")

    def test_anthropic_only_history_and_explicit_aliases(self):
        items = fetch_retirements("anthropic_retirements", lambda url: ANTHROPIC)
        self.assertEqual([(item["id"], item["date"]) for item in items], [
            ("claude-opus-4-5-20251101", "2027-01-22"),
            ("claude-opus-4-5", "2027-01-22"),
            ("claude-opus-4-1-20250805", "2026-08-05"),
        ])
        self.assertEqual(items[1]["replacement"], "claude-opus-5-6 or claude-opus-5-5")

    def test_invalid_or_missing_tables_raise_for_cache_fallback(self):
        for feed in RETIREMENTS:
            with self.assertRaises(ValueError):
                fetch_retirements(feed, lambda url: "<html>Unavailable</html>")
        with self.assertRaises(ValueError):
            fetch_retirements("openai_retirements", lambda url: OPENAI.replace("Jan 14", "Jan 44"))
        with self.assertRaises(ValueError):
            fetch_retirements("anthropic_retirements", lambda url: ANTHROPIC.replace("Deprecated model", "ID"))


if __name__ == "__main__":
    unittest.main()
