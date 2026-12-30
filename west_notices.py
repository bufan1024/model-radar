"""Price announcements from the official API changelogs, separate from live rates."""
from datetime import datetime
import re
from urllib.parse import quote

from notice_dates import schedule


SOURCES = {
    "openai": ("OpenAI API", "https://developers.openai.com/api/docs/changelog"),
    "anthropic": ("Anthropic API", "https://platform.claude.com/docs/en/release-notes/overview"),
}

CHANGE = re.compile(
    r"\b(?:lower(?:ed|ing)|reduc(?:ed|ing)|increas(?:ed|ing)|rais(?:ed|ing)|cut(?:ting)?|dropp(?:ed|ing))"
    r" (?:the |our )?(?:\w+ ){0,3}(?:pric(?:es?|ing)|rates?)\b"
    r"|\b(?:prices?|pricing|rates?)\b.{0,60}\b(?:reduced|lowered|cut|raised|increased|dropped|decreased|"
    r"will (?:increase|decrease|drop|rise|change))\b"
    r"|\b(?:price (?:cut|drop|reduction|increase)|pricing change|now costs? \$|costs? \d+(?:\.\d+)?% (?:less|more))\b"
    r"|\b(?:price|pricing|rate)\b.{0,80}\bfrom \$[\d.]+[^.]{0,15} to \$", re.I)
PROMO = re.compile(
    r"\b(?:introductory|promotional|limited[- ]time|temporary) (?:\w+ ){0,2}(?:pricing|prices?|rates?|discount|offer)\b"
    r"|\b(?:free|discount(?:ed)?|\d+% off) (?:through|until|for a limited time)\b"
    r"|\bfor a limited time\b.{0,120}(?:discount|free|% off|\$)", re.I)
CANCEL = re.compile(r"will not occur|cancel(?:l)?ed|now the standard price|no longer scheduled", re.I)
NON_API = re.compile(r"\b(?:ChatGPT (?:Plus|Pro|Business)|Claude\.ai|Claude Code|subscribers?|subscription plans?)\b"
                     r"|\b(?:API pricing is unaffected|cost analytics|rate limits?)\b", re.I)
PARTNER = re.compile(r"\b(?:Bedrock|Vertex AI|Google Cloud|Microsoft Foundry|Azure)\b", re.I)


def _entries(lab, doc):
    if lab == "anthropic":
        # A price notice often uses just the name. Resolve it only against
        # explicit name/ID pairs published in the same release notes.
        ids = dict(re.findall(r"(Claude \w+ \d+(?:\.\d+)?) \((claude-[\w.-]+)\)", _plain(doc)))
        for heading, body in re.findall(r"^### ([^\n]+)\n(.*?)(?=^### |\Z)", doc, re.M | re.S):
            day = datetime.strptime(heading.strip(), "%B %d, %Y").date()
            for line in re.split(r"^[*-] ", body, flags=re.M)[1:]:
                yield day, line, ids
    else:
        # OpenAI repeats the month/day for each entry and puts the year only in the month header.
        changelog = doc.partition("## Changelog\n")[2]
        for month, body in re.findall(r"^### ([^\n]+)\n(.*?)(?=^### |\Z)", changelog, re.M | re.S):
            period = datetime.strptime(month.strip(), "%B, %Y")
            for heading, entry in re.findall(r"^#### ([^\n]+)\n(.*?)(?=^#### |\Z)", body, re.M | re.S):
                day = datetime.strptime(f"{heading.strip()} {period.year}", "%b %d %Y").date()
                if day.month != period.month:
                    raise ValueError("OpenAI changelog dates do not match their month")
                meta, _, text = entry.strip().partition("\n")
                ids = {m: m for m in re.findall(r"Model: ([\w.-]+)", meta)}
                ids.update(re.findall(r"\[([^\]]+)\]\(https://developers.openai.com/api/docs/models/([\w.-]+)\)", text))
                for paragraph in text.strip().split("\n\n"):
                    if paragraph:
                        yield day, paragraph, ids


def _plain(text):
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return " ".join(text.replace("**", "").replace("`", "").split())


def _notice(lab, day, text, ids):
    if NON_API.search(text):
        return None
    if PARTNER.search(text) and not re.search(r"\b(?:Claude|OpenAI) API\b", text):
        return None
    sentences = re.split(r"(?<=[.!?])\s+", text)
    promo = PROMO.search(text)
    first = next((i for i, s in enumerate(sentences) if PROMO.search(s) or CHANGE.search(s)), None)
    if first is None:
        return None
    # A launch comparison with a different model is not a rate change.
    if not promo and re.search(r"\b(?:launched|released|introducing|less than|more than)\b", sentences[first], re.I):
        return None
    excerpt = sentences[first]
    title = excerpt.split(": ", 1)[0]
    if len(title) > 125:
        title = title[:125].rpartition(", ")[0] or title[:125].rsplit(" ", 1)[0]
    for sentence in sentences[first + 1:]:
        if sentence.startswith(("See ", "Learn more ")) or len(excerpt) + len(sentence) >= 500:
            break
        excerpt += " " + sentence
    anchor = day.strftime("%B-%d-%Y").lower().replace("-0", "-") if lab == "anthropic" else "full-changelog"
    url = SOURCES[lab][1] + "#" + anchor
    if lab == "openai":
        url += ":~:text=" + quote(title, safe="")
    row = dict(date=day.isoformat(), title=title, text=excerpt, url=url)
    # Do not attach unrelated model IDs from other paragraphs of the same update.
    matches = {}
    for name, model in ids.items():
        pattern = re.escape(name).replace(r"\-", "[- ]")
        found = re.search(r"(?<![\w-])" + pattern + r"(?![\w-]|\.\d)", excerpt, re.I)
        if found:
            matches[model] = found.group()
    if matches:
        row["ids"] = list(matches)
        row["title"] = " / ".join(dict.fromkeys(matches.values()))
    if CANCEL.search(text):
        return row
    if promo:
        row["promo"] = True
    schedule(row)
    return row


def fetch(lab, read):
    doc = read(SOURCES[lab][1] + ".md").replace("\r\n", "\n")
    notices = []
    seen = False
    for day, text, ids in _entries(lab, doc):
        seen = True
        entry = _notice(lab, day, _plain(text), ids)
        if entry:
            notices.append(entry)
    if not seen:
        raise ValueError(f"Missing dated entries in {lab} changelog")
    return notices
