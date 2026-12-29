"""Completed Gemini Developer API model retirements from Google's public docs."""
from datetime import datetime, timezone
import re
from xml.etree import ElementTree

GEMINI_URL = "https://aistudio.google.com/docs/deprecations"
_COLUMNS = ["Model", "Release date", "Shutdown date", "Recommended replacement"]


def _cells(row):
    return [" ".join("".join(cell.itertext()).split()) for cell in row]


def fetch_gemini_retirements(read):
    # Google labels the active and preview tables as earliest dates, even for
    # unqualified dates. Only "Deprecated models" denotes completed shutdowns.
    page = read(GEMINI_URL + ".md")
    today = datetime.now(timezone.utc).date()
    items = []
    for section in re.split(r"(?m)^#{1,6} +", page):
        title, _, body = section.partition("\n")
        heading = re.fullmatch(r"Deprecated models(?: \{#([\w.-]+)\})?", title.strip())
        if not heading:
            continue
        url = GEMINI_URL + ("#" + heading[1] if heading[1] else "")
        # The Markdown contains XML-compatible HTML tables. The first data
        # row uses th cells and subsequent rows use td cells.
        table = ElementTree.fromstring(body.strip())
        header = table.find("./thead/tr")
        rows = table.findall("./tbody/tr")
        if header is None or _cells(header) != _COLUMNS or not rows:
            raise ValueError("Unexpected Gemini shutdown table")
        for row in rows:
            model, _, shutdown, replacement = _cells(row)
            if not re.fullmatch(r"[A-Za-z]+ \d{1,2}, \d{4}", shutdown):
                continue
            day = datetime.strptime(shutdown, "%B %d, %Y").date()
            # Some entries describe an AI Studio removal or a transparent
            # redirect. The original API endpoint still accepts requests.
            if day > today or re.search(
                r"\b(?:routes?|routed|redirects?|redirected) to\b|"
                r"\bautomatically routes?\b|\bnot shutting down\b|\bstays active\b|"
                r"no longer available in Google AI Studio",
                replacement, re.I,
            ):
                continue
            model = model.strip("`")
            if not re.fullmatch(r"[\w.-]+", model):
                raise ValueError("Unexpected Gemini model ID")
            replacement = re.sub(r"\[([^]]+)\]\([^)]+\)", r"\1", replacement).replace("`", "")
            if replacement == "None" or replacement.startswith("None ("):
                replacement = ""
            items.append(dict(id=model, name=model, lab="google", date=day.isoformat(),
                              replacement=replacement, url=url, platform="Gemini API"))
    if not items:
        raise ValueError("No confirmed Gemini API shutdowns found")
    return items
