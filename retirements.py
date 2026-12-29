"""Read shutdown dates from the official direct API model tables."""
from datetime import datetime
import re


RETIREMENTS = {
    "openai_retirements": ("OpenAI API", "https://developers.openai.com/api/docs/deprecations"),
    "anthropic_retirements": ("Anthropic API", "https://platform.claude.com/docs/en/about-claude/model-deprecations"),
}


def _section(markdown, title):
    match = re.search(r"^## " + re.escape(title) + r"[ \t]*$", markdown, re.M)
    if not match:
        raise ValueError(f"Missing retirement section: {title}")
    return re.split(r"^## ", markdown[match.end():], maxsplit=1, flags=re.M)[0]


def _rows(section, columns):
    rows = []
    for line in section.splitlines():
        if not line.startswith("|"):
            if rows:
                break
            continue
        cells = [s.strip() for s in line.strip("|").split("|")]
        if not rows and cells == columns:
            rows.append(cells)
        elif rows:
            if len(cells) != len(columns):
                raise ValueError("Malformed retirement row")
            rows.append(cells)
    if len(rows) < 3 or not all(re.fullmatch(r":?-+:?", c) for c in rows[1]):
        raise ValueError("Missing retirement table or unexpected columns")
    return rows[2:]


def _date(cell):
    # Exclude tentative bounds, including the superseded GPT-4-0314 estimate.
    if re.search(r"estimate|not sooner|no earlier|earliest|to be announced|\bTBD\b", cell, re.I):
        return None
    text = cell.strip("*")
    return datetime.strptime(text, "%B %d, %Y" if len(text.split()[0]) > 3 else "%b %d, %Y").date().isoformat()


def _openai(markdown):
    for upcoming in (True, False):
        if upcoming:
            section = _section(markdown, "Upcoming deprecations")
            columns = ["Shutdown date", "Affected model", "Status", "Recommended replacement", "Notice date"]
        else:
            section = _section(markdown, "Past deprecations")
            columns = ["Shutdown date", "Affected model or feature", "Listed replacement", "Notice date"]
        for row in _rows(section, columns):
            affected = re.sub(r'<a id="[^"]+"></a>', '', row[1]).strip()
            # The past table also lists endpoint removals and training-only changes.
            if not upcoming and not re.match(r"`[a-zA-Z0-9]", affected):
                continue
            when = _date(row[0])
            if not when:
                continue
            affected = affected.split(" Historical price")[0]
            suffix = re.search(r" \((?:base GPT|Codex) models\)$", affected)
            if suffix:
                affected = affected[:suffix.start()]
            # Keep each listed alias and snapshot. Never derive IDs by truncation.
            if not re.fullmatch(r"`[\w.-]+`(?:,\s*`[\w.-]+`)*(?: \(including .+, which point to this snapshot\))?", affected):
                if upcoming:
                    raise ValueError("Unrecognized OpenAI model list")
                continue
            for model in re.findall(r"`([\w.-]+)`", affected):
                yield model, model + (suffix[0] if suffix else ""), when, row[-2]


def _anthropic(markdown):
    # The status table also contains "not sooner than" dates for active models.
    history = _section(markdown, "Deprecation history")
    for notice in re.split(r"^### ", history, flags=re.M)[1:]:
        rows = _rows(notice, ["Retirement date", "Deprecated model", "Recommended replacement"])
        aliases = re.findall(r"This retirement includes `([\w.-]+)`, the same model", notice)
        for cell, affected, replacement in rows:
            when = _date(cell)
            if not when:
                continue
            model = affected.strip("`")
            if not re.fullmatch(r"claude-[\w.-]+", model):
                raise ValueError("Unrecognized Claude model ID")
            yield model, model, when, replacement
            for alias in aliases:
                if model.startswith(alias + "-"):
                    yield alias, alias, when, replacement


def fetch_retirements(feed, read):
    platform, url = RETIREMENTS[feed]
    lab = feed.split("_")[0]
    parse = _openai if lab == "openai" else _anthropic
    records = {}
    for model, name, when, replacement in parse(read(url + ".md")):
        replacement = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", replacement).replace("`", "")
        records[model, when] = dict(id=model, name=name, lab=lab, date=when,
                                    replacement=replacement, url=url, platform=platform)
    if not records:
        raise ValueError(f"No confirmed retirement dates for {platform}")
    return list(records.values())
