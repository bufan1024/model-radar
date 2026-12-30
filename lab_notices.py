"""Dated API price announcements, distinct from model launch prices and current rate tables."""
from datetime import date, datetime
from html import unescape
import re

from notice_dates import schedule


SOURCES = {
    "deepseek": ("DeepSeek API", "https://api-docs.deepseek.com/updates"),
    "xai": ("xAI API", "https://docs.grok.com/developers/release-notes"),
    "mistral": ("Mistral API", "https://docs.mistral.ai/resources/release-notes"),
}

_CHANGE = re.compile(
    r"\b(?:price|pricing) (?:cut|reduction|increase|decrease|change|adjustment)s?\b"
    r"|\b(?:prices?|pricing|token costs?) (?:have |has |will |are |is |been |now |be )*"
    r"(?:lowered|reduced|raised|increased|cut|decreased|drop(?:s|ped)?)\b"
    r"|\b(?:reduc(?:ed|ing)|lower(?:ed|ing)|cut|rais(?:ed|ing)|adjust|increas(?:ed|ing)) "
    r"(?:(?:the|our|API|model|token|input|output) ){0,4}(?:prices?|pricing|token costs?)\b"
    r"|\b(?:served by|routed to) .{1,170} at a lower (?:per-[a-z]+ )?price\b", re.I)
_PROMO = re.compile(
    r"\b(?:introductory|promotional|limited[- ]time|temporary) (?:API |token )?"
    r"(?:discount|offer|prices?|pricing|rates?)\b"
    r"|\b(?:free|discounted|\d+% off) (?:through|until|for a limited time)\b", re.I)
_IGNORE = re.compile(
    r"\b(?:same pric(?:e|ing)|unchanged|no (?:price|pricing) changes?|no changes? to (?:API )?pricing"
    r"|subscription|subscribers?|Grok Bot|Grok Build|Vibe (?:Work|budget)|Le Chat|not on the public"
    r"|not (?:a |an )?(?:price|pricing)|will not|cancelled|canceled)\b", re.I)


def _plain(text):
    text = re.sub(r"\[([^]]+)\]\([^)]+\)", r"\1", text)
    return " ".join(unescape(re.sub(r"<[^>]+>|[*`]", "", text)).split())


def _deepseek(read):
    url = SOURCES["deepseek"][1]
    doc = read(url + ".md")
    for day, content in re.findall(r"^## Date: (\S+)\s*$(.*?)(?=^## |\Z)", doc, re.M | re.S):
        for title, body in re.findall(r"^### ([^\n]+)\n(.*?)(?=^### |\Z)", content, re.M | re.S):
            link = re.search(r"\((https://api-docs\.deepseek\.com/news/[\w-]+)\.md\)", body)
            yield day, _plain(title), body, link[1] if link else url


def _xai(read):
    # The Markdown export omits the day. The HTML labels each group of entries
    # with month/day and omits the year on headings for the page's latest year.
    url = SOURCES["xai"][1]
    doc = read(url)
    modified = re.search(r'"dateModified"\s*:\s*"(\d{4}-\d\d-\d\d)', doc)
    for heading, body in re.findall(r"<h2\b[^>]*>(.*?)</h2>(.*?)(?=<h2\b|</main>|\Z)", doc, re.S):
        month, _, year = _plain(heading).partition(" ")
        groups = re.split(r"<div\b[^>]*>([A-Za-z]+) (\d{1,2})<span\b", body)
        for label, day, content in zip(groups[1::3], groups[2::3], groups[3::3]):
            if month[:3] != label[:3] or not (year or modified):
                raise ValueError("Ambiguous xAI release date")
            stamp = datetime.strptime(f"{month} {day} {year or modified[1][:4]}", "%B %d %Y").date()
            if not year and stamp > date.fromisoformat(modified[1]):
                raise ValueError("xAI release date exceeds page revision")
            for key, title, entry in re.findall(
                r'<h3\b[^>]* id="([\w.-]+)"[^>]*>(.*?)</h3>(.*?)(?=<h3\b|\Z)', content, re.S
            ):
                text = "\n\n".join(re.findall(r"<(?:p|li)\b[^>]*>(.*?)</(?:p|li)>", entry, re.S))
                yield stamp.isoformat(), _plain(title), text, url + "#" + key


def _mistral(read):
    # The official index provides a date, tags and a Markdown link for each
    # note. Only fetch details for API entries with a pricing-related headline.
    doc = read("https://docs.mistral.ai/llms.txt")
    entries = re.findall(
        r"^ *- \[([^\n]+?)\]\((/resources/release-notes/[\w.-]+)\.md\): (\d{4}-\d\d-\d\d) · (.+)$",
        doc, re.M)
    if not entries:
        raise ValueError("Missing Mistral release notes index")
    for title, path, day, tags in entries:
        if "API" not in tags or not re.search(r"pric|discount|% off|promot|free|lower cost", title, re.I):
            continue
        url = "https://docs.mistral.ai" + path
        doc = read(url + ".md")
        if not doc.startswith("# ") or f"> {day} " not in doc:
            raise ValueError("Missing or mismatched Mistral release note")
        yield day, title, doc.partition("\n")[2], url


def fetch(lab, read):
    entries = {"deepseek": _deepseek, "xai": _xai, "mistral": _mistral}[lab]
    notices = []
    seen = False
    for day, title, body, link in entries(read):
        day = date.fromisoformat(day).isoformat()
        if not title or not body.strip():
            raise ValueError(f"Empty {lab} release note")
        seen = True
        for block in re.split(r"\n\s*\n", body):
            text = _plain(block)
            if not text or block.startswith("#") or re.fullmatch(r"\*\*[^*\n]+\*\*", block.strip()):
                continue
            context = title + " " + text
            if _IGNORE.search(context) or not re.search(r"\b(?:API|tokens?|grok-[\w.-]+)\b", context, re.I):
                continue
            promo = _PROMO.search(text)
            signal = promo or _CHANGE.search(text)
            if not signal:
                continue
            if len(text) > 500:
                start = max(0, min(signal.start() - 150, len(text) - 498))
                text = ("…" if start else "") + text[start:start + 498] + ("…" if start + 498 < len(text) else "")
            row = dict(date=day, title=title, text=text, url=link)
            if promo:
                row["promo"] = True
            schedule(row)
            notices.append(row)
            break
    if not seen and lab != "mistral":
        raise ValueError(f"Missing dated {lab} release notes")
    return notices
