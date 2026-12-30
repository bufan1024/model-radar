"""Dated price changes for Google Cloud's standard Global Vertex AI rates."""
from datetime import datetime, timedelta
import re
from xml.etree import ElementTree

PRICE_URL = "https://cloud.google.com/model-garden/pricing?hl=en"
_COLUMNS = [
    "Model", "Type", "Region",
    "Price (/1M tokens) <= 200K input tokens", "Price (/1M tokens) > 200K input tokens",
    "Price (/1M tokens) <= 200K cached input tokens", "Price (/1M tokens) > 200K cached input tokens",
]
_MODEL = r"Gemini \d+(?:\.\d+)? (?:Flash(?:-Lite)?|Pro)"
_PERIOD = re.compile(rf"({_MODEL})\s*\**\s+(through|starting) ([A-Za-z]+ \d{{1,2}}, \d{{4}})", re.I)


def _cells(row):
    return [" ".join(" ".join(cell.itertext()).split()) for cell in row]


def _standard_rows(page):
    # Priority and Flex/Batch repeat the dates and model IDs but have different column labels.
    for raw in re.findall(r"<table\b.*?</table>", page, re.S):
        if "cached input tokens" not in raw or "Gemini " not in raw:
            continue
        try:
            table = ElementTree.fromstring(raw)
        except ElementTree.ParseError as exc:
            raise ValueError("Invalid Gemini pricing table") from exc
        header = table.find("./thead/tr")
        if header is not None and _cells(header) == _COLUMNS:
            for row in table.findall("./tbody/tr"):
                yield _cells(row)


def _price(low, high):
    # A single rate is meaningful only when both context tiers agree.
    if low != high or not re.fullmatch(r"\$\d+(?:\.\d+)?", low):
        raise ValueError("Unsupported Gemini price or mixed context tiers")
    return float(low[1:])


def fetch_google_prices(read):
    page = read(PRICE_URL)
    # The table can retain entries for older models outside the advertised offer.
    # Match named models in the notice against their own dated Global rows.
    announced = set()
    for paragraph in re.findall(r"<p\b[^>]*>(.*?)</p>", page, re.S):
        text = " ".join(re.sub(r"<[^>]*>", "", paragraph).split())
        if "introductory pricing" in text.lower() and "standard pricing" in text.lower():
            announced.update(re.findall(rf"\b{_MODEL}(?=,| and | are | is )", text))

    schedules = {}
    valid_table = False
    has_period = False
    rates = None
    for model, kind, region, low, high, cached_low, cached_high in _standard_rows(page):
        if model:
            rates = None
            if (model.startswith("Gemini ") and kind.startswith("Input") and region == "Global"
                    and re.fullmatch(r"\$\d+(?:\.\d+)?", low)):
                valid_table = True
            match = _PERIOD.fullmatch(model)
            if not match:
                continue
            has_period = True
            if match[1] not in announced:
                continue
            name, period, date = match.groups()
            period = period.lower()
            phases = schedules.setdefault(name, {})
            if period in phases:
                raise ValueError("Duplicate Gemini pricing period")
            rates = {}
            phases[period] = (datetime.strptime(date, "%B %d, %Y").date(), rates)
        if rates is None or region != "Global":
            continue
        if kind == "Input (text, image, video, audio)" and "input" not in rates:
            rates["input"] = _price(low, high)
            if (cached_low, cached_high) != ("N/A", "N/A"):
                rates["cache"] = _price(cached_low, cached_high)
        elif kind == "Text output (response and reasoning)" and "output" not in rates:
            rates["output"] = _price(low, high)
        else:
            raise ValueError("Unexpected Gemini price row")

    if not valid_table:
        raise ValueError("Missing Gemini standard Global price table")
    if (has_period and not announced) or schedules.keys() != announced:
        raise ValueError("Gemini price announcement and table do not match")
    changes = []
    for name, phases in schedules.items():
        if phases.keys() != {"through", "starting"}:
            raise ValueError("Incomplete Gemini pricing periods")
        end, before = phases["through"]
        start, after = phases["starting"]
        if (end + timedelta(days=1) != start or before.keys() != after.keys()
                or not {"input", "output"} <= before.keys() or before == after):
            raise ValueError("Inconsistent Gemini price schedule")
        changes.append(dict(id=name.lower().replace(" ", "-"), name=name, lab="google",
                            platform="Vertex AI", date=start.isoformat(),
                            before=before, after=after, url=PRICE_URL))
    return changes
