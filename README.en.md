<h1 align="center">Model Radar · 模型雷达</h1>

<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

<p align="center">Compare quota resets across nine AI products. Track temporary boosts, new models, API retirements, and price changes.</p>

<p align="center">
  <a href="https://bufan1024.github.io/model-radar/?lang=en"><strong>Open dashboard</strong></a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=en#models">Models</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=en#compare">Compare prices</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=en#prices">Price changes</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=en#calendar">Calendar</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=en#sources">Sources</a> ·
  <a href="https://github.com/bufan1024/model-radar/actions/workflows/pages.yml">Sync history</a>
</p>

[![Model Radar showing the last and next resets for nine AI products, an event countdown, and activity over the last 30 days](docs/images/dashboard-en.png)](https://bufan1024.github.io/model-radar/?lang=en)

**When is the next Codex reset?** In the screenshot, Codex has announced a reset but hasn't specified a time (**Time TBD**). The countdown on the right shows how long you have left to use a Codex Business reset card. Check the [live dashboard](https://bufan1024.github.io/model-radar/?lang=en) for the latest updates.

## Find a reset

- **Check the history.** Select a product name to see its past resets. Products with an upcoming reset appear first. Within each group, the most recent reset appears at the top.
- **Verify a report.** Select a time or announcement to see the source and who qualifies. Model Radar only tracks public reports. It has no access to your account, and your quota may update later.
- **Follow a countdown.** The dashboard cycles through upcoming events. Hover over an event to show its countdown and pause the rotation. Move away to resume, or select the event for details.

Model Radar covers Codex, Claude, Antigravity, MiniMax, Grok, Kimi, Muse Code, Qwen, and GLM.

Times follow your device's time zone by default. Choose Beijing time, Pacific time, or UTC in the top-right menu to save a preference. Select **Local** to follow your device again. Event times reflect daylight saving rules on the date of each event.

On your first direct visit, the dashboard uses whichever comes first in your browser's language preferences, Chinese or English. If neither is listed, it defaults to English. Once you choose a language, the dashboard remembers it for future direct visits. Links in this README open in English without changing your saved preference.

## Track model releases and API retirements

[![Model updates with a timeline of upcoming API retirements and a list of recent releases](docs/images/models-en.jpg)](https://bufan1024.github.io/model-radar/?lang=en#models)

Search [Model updates](https://bufan1024.github.io/model-radar/?lang=en#models) by model name or ID. Select a date on the timeline to see the affected versions. Open a row for details, a copyable identifier, and links to the source.

- **Share overview** combines the six latest releases from the past 30 days with the next four API retirement batches on one card. It includes all developers regardless of your filters and groups retirements by platform and date. Scan the QR code for the full list and migration notes.
- **Share a single update** with the share icon on a row or **Share this update** in the details. Copy the text or save an image. Release cards show the release date and model capabilities. Retirement cards show the API, shutdown date, and suggested replacements. Scan the QR code for the model reference or official notice.

- **Releases** covers the past 180 days of first public releases with exact dates in the [Models.dev](https://github.com/anomalyco/models.dev) community catalog. Availability varies by platform. Check the provider's API ID before using a catalog entry in code.
- **Retiring soon / Retired** lists scheduled shutdowns and the past 180 days of retirements from the [OpenAI API](https://developers.openai.com/api/docs/deprecations), [Anthropic API](https://platform.claude.com/docs/en/about-claude/model-deprecations), and [Gemini API](https://aistudio.google.com/docs/deprecations) documentation. The timeline excludes tentative dates. Each snapshot or alias has its own ID. Check the official notice for migration details.

Model updates keep the source's calendar date and stay separate from quota reset counts. See the [catalog license](static/vendor/models.dev-LICENSE.txt) and [developer icon credits](static/icons/labs/NOTICE.txt).

## Compare model prices and track changes

[Compare prices](https://bufan1024.github.io/model-radar/?lang=en#compare) shows base text rates in USD per million tokens across nine API platforms. Search by model name or API ID, pick models across platforms, and choose **Compare selected**. Sort by input, output, or cache read price. Open a row for context tiers, scheduled shutdowns, and the source. A dash means the rate is unavailable. Discounts and credits can change your bill.

[Price changes](https://bufan1024.github.io/model-radar/?lang=en#prices) tracks official pricing announcements, limited offers, and observed catalog changes independently. Filter by developer or search the original excerpts, open **Details** for the source, or select **Share** to generate a card.

**Official sources checked automatically**

| Source | Coverage |
| --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/changelog), [Anthropic](https://platform.claude.com/docs/en/release-notes/overview), [DeepSeek](https://api-docs.deepseek.com/updates), [xAI](https://docs.grok.com/developers/release-notes) | Explicit pricing changes and temporary offers in API release notes. |
| [Mistral](https://docs.mistral.ai/resources/release-notes) | API release notes with pricing or offer headlines, checked against the full text. |
| [Kimi](https://platform.kimi.ai/docs/platform-changelog), [MiniMax](https://platform.minimax.io/docs/release-notes/models) | Monthly Kimi platform updates, MiniMax model releases and official posts matched to the [price list](https://platform.minimax.io/docs/pricing/overview). |
| [Z.ai Global](https://docs.z.ai/release-notes/new-released), [BigModel China](https://docs.bigmodel.cn/cn/update/new-releases) | Separate regional release logs and billing labels. |
| [Google Cloud](https://cloud.google.com/model-garden/pricing?hl=en) | Dated Vertex AI global standard pricing schedules. |

The [announcement parsers](official_notices.py) run on each scheduled sync. The calendar uses effective dates and offer windows when available, then announcement dates. Month-only notices stay in the pricing feed. New notices require a time and zone for countdowns. Layout changes, unfamiliar wording, private offers, and social-only announcements may go undetected. Check the [source list](https://bufan1024.github.io/model-radar/?lang=en#sources) for sync results and counts.

- [Google Cloud](https://cloud.google.com/model-garden/pricing?hl=en) lists global standard rates for Gemini 3.8 Flash and Gemini 3.7 Flash. The 50% promotion credits eligible net spend. Standard pricing resumes **January 1, 2027**. Google gives a date only. The countdown uses **16:00 Beijing time (08:00 UTC) as an estimate** and converts it to your selected time zone. Both models share one calendar entry.
- Each sync reads [Models.dev](https://models.dev/api.json) and automatically lists new eligible text models. Their initial rates establish a baseline. A change in base rates generates an update when the platform, API ID, underlying model, and context thresholds match. Changes limited to long-context tiers appear in the details. Detection can lag behind actual billing changes.
- New models on supported platforms need no manual entry. Add new platforms in [catalog_prices.py](catalog_prices.py).
- The dashboard retains changes for 180 days. Failed fetches reuse the last successful data and display a warning. The repository includes a [verified Google pricing snapshot](data/vertex-prices.json) for the initial fetch if Google is unavailable. Clearing the Actions cache resets the catalog baseline.

## Browse by date and share an update

<p align="center">
  <a href="https://bufan1024.github.io/model-radar/?lang=en#calendar"><img src="docs/images/calendar-en.png" width="49%" alt="Event calendar with product icons on announcement dates and filters for provider and event type"></a>
  <a href="docs/images/share-card-en.png"><img src="docs/images/share-card-en.png" width="49%" alt="MiniMax share card showing the off-peak offer window, eligible plans, and a QR code linking to the source"></a>
</p>

- **Calendar.** Select a date with product icons to read that day's updates. You can also select a bar in **Last 30 days** on the overview to jump to a date. The calendar groups reports by announcement date and excludes daily recurring offers.
- **Share cards.** Choose **Share overview**, **Share** in a product row, or **Share this update** in the details. Copy the text or save a 1080 × 1350 PNG. The text links back to the dashboard in your current language. Scan an overview card to open the dashboard or a single card to visit the original source.

## Run locally

You'll need Python 3.9 or later, a system time zone database, and `curl`. The app uses the Python standard library and public feeds, so you can run it without API keys or third-party Python packages.

```sh
git clone https://github.com/bufan1024/model-radar.git
cd model-radar
python3 server.py
```

Open [http://127.0.0.1:8765/?lang=en](http://127.0.0.1:8765/?lang=en). To use another port, run `python3 server.py 8766`. Press `Ctrl+C` to stop the server.

| Command | Purpose |
| --- | --- |
| `python3 -m unittest -v` | Run the offline tests |
| `python3 build_site.py` | Fetch public data and build a static site in `.cache/site/` |

## Data and updates

[Live JSON](https://bufan1024.github.io/model-radar/api/events.json) · [Timer](.github/workflows/timer.yml) · [Deployment workflow](.github/workflows/pages.yml) · [Feed parsing and merging](feeds.py)

| Version | Automatic updates | What the refresh button does |
| --- | --- | --- |
| Hosted | The site fetches data about every 10 minutes. The page checks for a new version every minute while visible. | Checks for new data on GitHub Pages. The **Synced** time stays the same until a new version is published. |
| Local | The server fetches data every 10 minutes and caches it in `.cache/events.json`. | Requests a new fetch if at least 90 seconds have passed since the last sync. |

If a source fails, the dashboard flags it and displays its last successful results when available. If every source fails or there are no usable updates, the hosted site keeps the previous version. The dashboard warns you when the last sync is more than 30 minutes old.

<details>
<summary><strong>Where does the data come from, and what counts as a reset?</strong></summary>

- Model Radar checks up to 100 recent records from each of [GPT Resets](https://gpt-resets.com/), [Claude Code Resets](https://claude-reset.com/), [Gemini Resets](https://gemini-resets.com/), [Kimi Resets](https://kimi-resets.com/), [Qwen Resets](https://qwen-resets.com/), [GLM Resets](https://glm-resets.com/), [Grok Resets](https://grok.si-resets.com/), and [Muse Code Resets](https://musecode-resets.com/). [SI Resets](https://si-resets.com/) provides scheduled resets. These sources license their data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Model Radar filters, categorizes, and summarizes the reports and converts timestamps to your selected time zone.
- [ResetNow RSS](https://resetnow.ai/feed.xml) adds recent reports and announcements. The fetcher updates items by GUID and keeps up to 180 days of collected RSS history. It also checks [MiniMax's official documentation](https://platform.minimax.cn/docs/m-plan/off-peak-offer.md) for off-peak offers. It does not call the X API.
- Only direct quota resets count toward **Last reset**. Bonus credits, reset cards, and temporary boosts appear in the activity feed. Eligible RSS announcements without an exact reset time appear for up to 36 hours. If the source gives only a date, the dashboard keeps that date across time zones and leaves the time blank.
- For each RSS report, Model Radar looks for the closest unmatched API report about the same product and event type within six hours. Some duplicates or incorrect matches may remain. The activity count includes announcements and expiration reminders, so it can differ from the number of resets.

</details>

<details>
<summary><strong>How do automatic updates work, and where can I check them?</strong></summary>

1. The [timer](https://github.com/bufan1024/model-radar/actions/workflows/timer.yml) waits 10 minutes in a GitHub environment. **Waiting** is normal and uses no runner. The timer queues the next cycle before starting the current deployment, so a failed fetch or deployment doesn't stop the timer.
2. Look for **Timed feed update** in the [deployment history](https://github.com/bufan1024/model-radar/actions/workflows/pages.yml). Queueing, fetching, and deployment can shift the actual interval. Pushes to `main` and manual runs of the deployment workflow also publish the site.
3. Check [Sources](https://bufan1024.github.io/model-radar/?lang=en#sources) for each feed's last successful sync. If the Actions cache is cleared, RSS history starts rebuilding from items still available in the feed.

**Maintainer setup** — Choose GitHub Actions as the Pages source in a public repository. Create the `reset-radar-timer` environment, allow the `main` branch, and set **Wait timer** to 10 minutes. Set the repository Actions variable `RESET_RADAR_TIMER` to `enabled`, then select **Run workflow** on the timer once. If fewer than 600 seconds have elapsed, the timer stops to prevent rapid repeat runs.

Only one timer can run at a time. If the request to queue the next cycle fails, the current cycle also skips publication. Restart the timer in Actions. An hourly [GitHub schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) also attempts to recover a stopped timer, although GitHub may delay or skip scheduled runs.

To pause updates, disable the timer workflow and cancel the waiting run. To resume, enable it and start it once.

</details>

## Credits

[Product icons](static/icons/NOTICE.txt) · [NASA Earth imagery and original star fields](static/earth/NOTICE.txt) · [Archivo and IBM Plex Mono fonts](static/fonts/) · [Nayuki QR Code generator](static/vendor/qrcodegen.js)
