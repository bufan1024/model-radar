"""Dated API pricing announcements. Subscription offers and rate cards are separate."""
from datetime import date, datetime
from html import unescape
import re

from notice_dates import schedule


SOURCES = {
    "moonshotai": ("Moonshot AI API", "https://platform.kimi.ai/docs/platform-changelog"),
    "minimax": ("MiniMax API", "https://platform.minimax.io/docs/release-notes/models"),
    "zhipuai": ("Z.ai API", "https://docs.z.ai/release-notes/new-released"),
    "bigmodel": ("BigModel API", "https://docs.bigmodel.cn/cn/update/new-releases"),
}
_MINIMAX_PRICING = "https://platform.minimax.io/docs/pricing/overview.md"

_PROMO = re.compile(
    r"\b(?:limited[- ]time|launch week|promotion(?:al)?|introductory|offer ends|"
    r"(?:free|half[- ]price|\d+(?:\.\d+)?% off) (?:until|through|for))\b"
    r"|限时(?:免费|优惠|特惠|折扣|半价|\s*[\d一二三四五六七八九]+折)|折活动", re.I)
_CHANGE = re.compile(
    r"\b(?:prices?|pricing|rates?) (?:will be |has been |are |will )?"
    r"(?:cut|reduc\w*|increas\w*|decreas\w*|lower\w*|drop\w*|adjust\w*|chang\w*|rais\w*)\b"
    r"|\b(?:cut|reduce[ds]?|lower(?:ed|s)?|increase[ds]?|raise[ds]?) (?:[\w.-]+ ){0,4}(?:prices?|pricing)\b"
    r"|\b(?:reduced|lowered|raised|increased) cache (?:storage |read |write )?(?:costs?|fees?)\b"
    r"|\bcache (?:renewal|storage|writes?|reads?) no longer charges?\b"
    r"|调价|降价|涨价|(?:价格|费用|单价|定价)(?:上调|下调|调整|降低|提高|变更)", re.I)
_EXCLUDE = re.compile(
    r"\b(?:subscriptions?|coding plan|token plan|m plan|membership|voucher|top[- ]up|"
    r"recharge|quota|rate limits?|devpack|zcode|kimi code|MiniMax Code|no price change)\b"
    r"|订阅|会员|充值|代金券|套餐|额度|资源包", re.I)
_DAY = r"[A-Za-z]+\.? \d{1,2}, \d{4}"


def _day(value):
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return date.fromisoformat(value).isoformat()
    month, rest = value.split(" ", 1)
    return datetime.strptime(month[:3] + " " + rest, "%b %d, %Y").date().isoformat()


def _plain(text):
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"<[^>]*>|\*\*|[>\x60\\]|(?m:^\* +)", "", text)
    return " ".join(unescape(text).split()).lstrip("* ")


def _notice(day, title, text, url, platform):
    result = dict(date=day, title=title, text=text, url=url, platform=platform)
    if _PROMO.search(text):
        result["promo"] = True
    schedule(result)
    return result


def _signal(text):
    if _EXCLUDE.search(text):
        return False
    return _CHANGE.search(text) or (_PROMO.search(text) and re.search(
        r"\b(?:free|discount|pricing|prices?|half[- ]price|\d+% off)\b|免费|特惠|优惠|折|半价", text, re.I))


def _kimi(page, url):
    # Recent months have one heading per announcement. Older months use
    # bullets, which can combine unrelated releases and retirements.
    parts = re.split(r"(?m)^\*\*([A-Za-z]+ \d{4})\*\*[ \t]*$", page)
    if len(parts) < 3:
        raise ValueError("Missing Kimi platform changelog months")
    rows = []
    for heading, body in zip(parts[1::2], parts[2::2]):
        month = datetime.strptime(heading, "%B %Y").strftime("%Y-%m")
        if not body.strip():
            raise ValueError("Empty Kimi changelog month")
        for item in re.split(r"(?m)^### +", body):
            if not item.strip():
                continue
            title, _, details = item.strip().partition("\n")
            if title.startswith(("* ", "- ")):
                # A model ID in a separate clause may be a retirement rather
                # than the model whose price changed.
                entries = [("", clause) for clause in re.split(
                    r"(?im)^[*-] +|; (?!starts?\b|ends?\b|effective\b)", item)]
            else:
                entries = [(_plain(title), _plain(details))]
            for title, detail in entries:
                text = _plain(title + " " + detail)
                if not _signal(text) or not re.search(r"\b(?:kimi|moonshot|models?|API|cache)\b", text, re.I):
                    continue
                if not title and len(text) > 100:
                    # A combined release bullet may start with unrelated news.
                    title = next((s for s in text.split(", ") if _signal(s)), text)
                    title = re.sub(r"^and ", "", title)
                row = _notice(month, title or text, text, url, "Moonshot AI API · Global")
                ids = re.findall(r"\b(?:kimi|moonshot)-[a-z0-9.-]+[a-z0-9]\b", text)
                if ids:
                    row["ids"] = list(dict.fromkeys(ids))
                rows.append(row)
    return rows


def _zai(page, url, platform):
    sections = re.split(r"(?m)^\*\*(\d{4}-\d{2}-\d{2})\*\*\s*$", page)
    if len(sections) < 3:
        raise ValueError("Missing dated GLM release log")
    rows = []
    for day, body in zip(sections[1::2], sections[2::2]):
        lines = [_plain(s) for s in body.splitlines() if s.strip()]
        if not lines:
            raise ValueError("Empty GLM announcement")
        title = lines[0]
        if _EXCLUDE.search(title) or not re.search(r"\bGLM[- ]|\bAPI\b|模型", body, re.I):
            continue
        for line in lines:
            if _signal(line):
                text = _plain(body) if len(body) < 500 else line
                rows.append(_notice(_day(day), title, text, url, platform))
                break
    return rows


def _minimax(read, url):
    log = read(url + ".md")
    pricing = read(_MINIMAX_PRICING)
    if "[card]" not in log or "# Pricing Overview" not in pricing:
        raise ValueError("Missing MiniMax release cards or pricing overview")
    # Use current pricing only to discover candidate articles. An undated
    # offer is never dated by borrowing the model release or crawl date.
    candidates = {}
    for line in pricing.splitlines():
        if _signal(_plain(line)):
            for model in re.findall(r"\bMiniMax-[\w.-]*[\w]\b", line):
                candidates[model.lower()] = model
    sections = re.split(r"(?m)^#{2,6} +([^\n]+)$", log)
    rows = []
    valid = False
    for day, body in zip(sections[1::2], sections[2::2]):
        if not re.fullmatch(_DAY, day.strip()):
            continue
        card = re.search(r"\[card\] \[([^\]]+)\]\((https://[^)]+)\)", body)
        if not card:
            raise ValueError("Malformed MiniMax release card")
        valid = True
        title, link = card.groups()
        text = _plain(body[card.end():])
        if _signal(text) and re.search(r"\bAPI\b", text, re.I):
            rows.append(_notice(_day(day.strip()), title, text, url, "MiniMax API · Global"))
            continue
        if not re.fullmatch(r"https://www\.minimax\.io/(?:blog|news)/[\w-]+", link):
            continue
        model = candidates.get(title.replace(" ", "-").lower())
        if not model:
            continue
        article = read(link)
        published = re.search(r"<time\b[^>]*>(\d{4}-\d{2}-\d{2})</time>", article)
        paragraphs = [_plain(s) for s in re.findall(r"<p\b[^>]*>(.*?)</p>", article, re.S)]
        if not published or not paragraphs:
            raise ValueError("Missing MiniMax article date or text")
        if any("MiniMax API" in s for s in paragraphs):
            for line in paragraphs:
                if _signal(line):
                    row = _notice(_day(published[1]), title, line, link, "MiniMax API · Global")
                    row["ids"] = [model]
                    rows.append(row)
                    break
    if not valid:
        raise ValueError("Missing dated MiniMax release log")
    return rows


def fetch(lab, read):
    _, url = SOURCES[lab]
    if lab == "moonshotai":
        return _kimi(read(url + ".md"), url)
    if lab == "minimax":
        return _minimax(read, url)
    platform = "BigModel API · CN" if lab == "bigmodel" else "Z.ai API · Global"
    return _zai(read(url + ".md"), url, platform)
