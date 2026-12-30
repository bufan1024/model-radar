"""Read-only adapters for public quota news. All timestamps represent publication unless stated."""
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import json
import re
import subprocess
from time import sleep
import xml.etree.ElementTree as ET
from urllib.parse import quote, urlparse
from zoneinfo import ZoneInfo

UTC = timezone.utc
NAMES = {
    "codex": "Codex", "claude": "Claude", "antigravity": "Antigravity", "minimax": "MiniMax",
    "kimi": "Kimi", "qwen": "Qwen", "glm": "GLM", "grok": "Grok", "musecode": "Muse Code",
}
FEEDS = {
    "codex": ("GPT Resets", "https://gpt-resets.com/"),
    "claude": ("Claude Code Resets", "https://claude-reset.com/"),
    "antigravity": ("Gemini Resets", "https://gemini-resets.com/"),
    "kimi": ("Kimi Resets", "https://kimi-resets.com/"),
    "qwen": ("Qwen Resets", "https://qwen-resets.com/"),
    "glm": ("GLM Resets", "https://glm-resets.com/"),
    "grok": ("Grok Resets", "https://grok.si-resets.com/"),
    "musecode": ("Muse Code Resets", "https://musecode-resets.com/"),
    "schedules": ("SI Resets", "https://si-resets.com/"),
    "rss": ("ResetNow", "https://resetnow.ai/feed.xml"),
    "minimax": ("MiniMax 文档检索", "https://platform.minimax.cn/docs/.well-known/search?q=" + quote("闲时时段")),
}


def read(url, *, max_bytes=3_000_000):
    # Use the OS trust store (macOS Python.org distributions may lack a CA bundle).
    command = ["curl", "-q", "--silent", "--show-error", "--fail", "--location",
               "--proto", "=https", "--max-redirs", "3", "--max-time", "12",
               "--compressed", "--max-filesize", str(max_bytes), url]
    p = subprocess.run(command, capture_output=True, timeout=15)
    # Retry a single interrupted connection, not HTTP or certificate errors.
    if p.returncode in (7, 18, 28, 35, 52, 56):
        sleep(1)
        p = subprocess.run(command, capture_output=True, timeout=15)
    if p.returncode:
        raise OSError(p.stderr.decode(errors="replace").strip()[:150])
    if len(p.stdout) > max_bytes:
        raise ValueError("Feed exceeds size limit")
    return p.stdout.decode("utf-8-sig")


def instant(s):
    # Date-only announcements keep their original date in the API. A UTC anchor
    # is used only for sorting, never as the time of a reset.
    if len(s) == 10:
        return datetime.fromisoformat(s).replace(tzinfo=UTC)
    return datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(UTC)


def link(s):
    if s and urlparse(s).scheme == "https" and urlparse(s).hostname:
        return s
    return ""


def text_only(s):
    return " ".join(re.sub("<[^>]*>", "", s or "").split())[:500]


def event(provider, kind, title, stamp, url, feed, **extra):
    return dict(provider=provider, kind=kind, title=title, at=stamp.isoformat() if stamp else None,
                sources=[dict(feed=feed, url=link(url) or FEEDS[feed][1])], **extra)


def rss_items(xml):
    root = ET.fromstring(xml)
    categories = {name.casefold(): key for key, name in NAMES.items()}
    categories.update({"claude code": "claude", "minimax code": "minimax", "kimi code": "kimi",
                       "glm coding plan": "glm", "z.ai": "glm", "zcode": "glm", "qwen code": "qwen",
                       "grok bot": "grok", "muse": "musecode", "musecode": "musecode"})
    items = []
    for item in root.findall("./channel/item"):
        provider = categories.get(item.findtext("category", "").strip().casefold())
        if not provider:
            continue
        title = text_only(item.findtext("title"))
        url = item.findtext("link")
        if not re.search(r"重置|额度|配额|翻倍|双倍|积分|预存|credits", title, re.I):
            continue
        if re.search("到期|失效", title):
            kind = "expiry"
        elif "-teaser" in (url or ""):
            kind = "preview"
        elif re.search("重置完成|已重置|重置落地", title):
            kind = "reset"
        elif re.search("预告|暗示|将.*重置|即将|预计", title) and re.search("重置|配额|额度", title):
            kind = "preview"
        elif re.search("重置卡|预存重置|储存重置", title):
            kind = "card"
        elif re.search("翻倍|双倍|半价|减半|倍额度", title):
            kind = "boost"
        elif re.search("赠送|积分|免费额度|赠额|credits", title, re.I):
            kind = "gift"
        elif "重置" in title:
            kind = "reset"
        else:
            continue
        stamp = parsedate_to_datetime(item.findtext("pubDate")).astimezone(UTC)
        items.append(event(provider, kind, title, stamp, url, "rss",
                           key=item.findtext("guid") or url, resolved=kind == "preview" and "重置完成" in title,
                           note=text_only(item.findtext("description"))))
    if root.find("channel") is None:
        raise ValueError("RSS 格式异常")
    return items


def promotion_end(text, published):
    # Without a named time zone or a date, leave the end unspecified.
    m = re.search(r"until (\w{3}) (\d{1,2}),? (\d{1,2})(?::(\d\d))?\s*(am|pm) PT\b", text, re.I)
    if not m:
        return None
    months = "jan feb mar apr may jun jul aug sep oct nov dec".split()
    if m[1].lower() not in months:
        return None
    local = published.astimezone(ZoneInfo("America/Los_Angeles"))
    month = months.index(m[1].lower()) + 1
    hour = int(m[3]) % 12 + (12 if m[5].lower() == "pm" else 0)
    end = datetime(local.year + (month < local.month), month, int(m[2]), hour, int(m[4] or 0), tzinfo=local.tzinfo)
    return end.astimezone(UTC).isoformat()


SCOPES = {
    "all": "所有用户", "all users": "所有用户", "everyone": "所有用户",
    "all plans": "所有套餐", "unknown": "未说明", "not stated": "未说明",
    "every subscriber on every plan": "所有订阅用户", "all Kimi users": "所有用户",
    "all Kimi Code users": "所有 Kimi Code 用户",
    "existing Token Plan Personal Edition subscriptions": "已有的 Token Plan 个人版订阅",
    "all Token Plan subscribers who subscribed before August 5, 2026": "2026 年 8 月 5 日前订阅 Token Plan 的用户",
    "all Grok Bot users": "所有 Grok Bot 用户", "all Grok and Grok Bot users": "所有 Grok 和 Grok Bot 用户",
    "all Grok Build users": "所有 Grok Build 用户", "all Muse Code subscribers": "所有 Muse Code 订阅用户",
    "Muse Code users": "Muse Code 用户", "all GLM Coding Plan users": "所有 GLM Coding Plan 用户",
    "every Coding Plan user": "所有 Coding Plan 用户",
    "every current GLM Coding Plan subscriber": "当前所有 GLM Coding Plan 订阅用户",
    "paid ZCode users and users returning within a month": "ZCode 付费用户及一个月内回归的用户",
    "GLM Coding Plan users in ZCode": "ZCode 内的 GLM Coding Plan 用户",
}


def api_items(provider, raw):
    data = json.loads(raw)["data"]
    if not isinstance(data, list) or not data:
        raise ValueError("历史数据为空")
    events = []
    for row in data:
        if not row.get("announced"):
            continue
        source = row.get("source") or {}
        url = source.get("url")
        text = row.get("text") or ""
        when = row["announced_at"]
        published = date.fromisoformat(when) if len(when) == 10 else instant(when)
        scope = row.get("scope") or ""
        until = row.get("usable_until")
        end = instant(until).isoformat() if until and len(until) > 10 else None
        name = NAMES[provider]
        attrs = {}
        if row["kind"] == "policy":
            multiple = re.search(r"([2-9])x (?:the )?usage", text, re.I)
            if multiple and re.search(r"until|limited time|holidays", text, re.I):
                kind = "boost"
                title = f"{name} 限时享受最高 {multiple[1]} 倍用量"
                end = end or (promotion_end(text, published) if isinstance(published, datetime) else None)
                if "support.claude.com/en/articles/19096155" in text:
                    attrs["terms"] = "https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion"
                    attrs["note"] = "符合条件的订阅用户自动享受双倍用量，包含 Claude Code。API 和额外积分不参与。"
            elif provider == "grok" and re.search(r"doubled weekly limits.*Grok Bot.*through", text, re.I):
                kind, title, scope = "boost", "Grok Bot 每周额度限时翻倍", "所有 Grok Bot 用户"
            elif provider == "glm" and (promo := re.search(r"(\d+(?:\.\d+)?)[×x] your GLM Coding Plan quota in ZCode through", text)):
                kind, title = "boost", f"ZCode 的 GLM Coding Plan 限时享 {promo[1]} 倍额度"
            elif re.search(r"free credits|bonus credits", text, re.I):
                kind, title = "gift", f"{name} 赠送额外积分"
            else:
                continue
        elif row.get("reset_type") == "banked":
            kind, title = "card", f"{name} 发放可手动使用的重置卡"
            if provider == "glm" and "ZCode" in scope:
                title = "ZCode 发放周额度与 5 小时额度重置卡"
            elif provider == "qwen" and "Token Plan" in scope:
                title = "阿里云 Token Plan 发放一次性重置权益"
        elif row.get("reset_type") in ("full", "partial"):
            kind, title = "reset", f"{name} 额度重置"
            if provider == "antigravity" and re.search(r"Gemini", text, re.I):
                both = re.search(r"(?:Gemini and Argon|Argon and Gemini) (?:model )?quotas?", text, re.I)
                title = "Antigravity 重置 Gemini" + (" 和 Argon" if both else "") + " 额度"
            elif provider == "kimi" and (amount := re.search(r"restoring (\d+%) of their monthly quota", text)):
                title = f"Kimi 为订阅用户恢复月额度的 {amount[1]}"
                attrs["scopeLabel"] = f"恢复 {amount[1]}"
            elif provider == "qwen" and "Token Plan Personal Edition" in scope:
                title = "阿里云 Token Plan 个人版恢复整月额度"
                attrs["scopeLabel"] = "百炼个人版"
            elif provider == "grok" and scope == "all Grok Bot users":
                title = "Grok Bot 每周额度重置" if "weekly" in text.lower() else "Grok Bot 额度重置"
                attrs["scopeLabel"] = "Grok Bot"
            elif provider == "glm" and "Coding Plan" in scope:
                title = "GLM Coding Plan 用量重置"
                attrs["scopeLabel"] = "Coding Plan"
            elif row["reset_type"] == "partial":
                title = f"{name} 部分用户额度重置" if provider == "claude" else f"{name} 部分重置"
            elif provider == "claude" and "weekly" in text.lower() and "5-hour" in text:
                title = "Claude 重置 5 小时及每周用量"
        else:
            continue
        events.append(event(provider, kind, title, published, url, provider, key=str(row["id"]),
                            provisional=row.get("verification") == "provisional",
                            scope=SCOPES.get(scope, scope),
                            end=end, author=source.get("author"), excerpt=text_only(re.sub(r"https?://\S+", "", text))[:420], **attrs))
    if not events:
        raise ValueError("未识别到有效事件")
    return events


def schedule_items(raw):
    trackers = json.loads(raw)["data"]
    if not isinstance(trackers, list) or not trackers:
        raise ValueError("预告来源格式异常")
    items = []
    now = datetime.now(UTC)
    for tracker in trackers:
        # active_watch.expires_at only expires the hint. It is not a reset time.
        row = tracker.get("scheduled_reset")
        if not row or row.get("reset_type") != "full" or row.get("status") != "pending":
            continue
        provider = tracker["id"]
        text = text_only(row.get("text"))
        if provider == "gemini" and re.search(r"\b(?:Antigravity|AGY)\b", text, re.I):
            provider = "antigravity"
        if provider not in NAMES:
            continue
        scheduled = datetime.fromisoformat(row["scheduled_for"].replace("Z", "+00:00"))
        if scheduled.tzinfo is None or scheduled <= now:
            continue
        items.append(event(provider, "preview", f"{NAMES[provider]} 额外重置预告",
                           instant(row["observed_at"]), row.get("tweet_url"), "schedules",
                           key=f"schedule-{provider}", scheduledAt=scheduled.astimezone(UTC).isoformat(),
                           author=row.get("author"), excerpt=text))
    return items


def section(raw):
    return next((s for s in raw.split("\n## ") if "Path: /m-plan/off-peak-offer\n" in s), "")


def minimax_offer(schedule, summary):
    times = section(schedule)
    offer = section(summary)
    period = re.search(r"每日\s*(\d\d?:\d\d)\s*至\s*(?:次日\s*)?(\d\d?:\d\d)（北京时间）", times)
    if not period or "双倍" not in offer or "结束时间另行公告" not in times:
        raise ValueError("活动规则已变化，需重新核对")
    return [event("minimax", "boost", "MiniMax Code 闲时双倍额度", None,
                  "https://platform.minimax.cn/docs/m-plan/off-peak-offer.md", "minimax",
                  key="off-peak-offer", daily=[t.zfill(5) for t in period.groups()], scope="M Plan、Token Plan",
                  note="仅限 MiniMax Code 内的 MiniMax 语言模型。订阅额度按 0.5 倍消耗，积分包除外，结束时间另行公告。")]


def fetch(feed):
    base = FEEDS[feed][1]
    if feed == "schedules":
        return schedule_items(read(base + "api/v1/trackers"))
    if feed == "rss":
        return rss_items(read(base))
    if feed == "minimax":
        return minimax_offer(read(base), read(base.split("?")[0] + "?q=" + quote("闲时")))
    return api_items(feed, read(base + "api/v1/resets?limit=100&kind=all"))


def merge(snapshots):
    # API and RSS usually timestamp different announcements of the same event.
    # Match one-to-one, only within the same product, event type and short time window.
    now = datetime.now(UTC)
    rows = [dict(e) for source, snap in snapshots.items() if source != "rss" for e in snap["items"]
            if not e.get("scheduledAt") or instant(e["scheduledAt"]) > now]
    for rss in snapshots.get("rss", {}).get("items", []):
        candidates = [(abs(instant(rss["at"]) - instant(e["at"])), i)
                      for i, e in enumerate(rows)
                      if e["at"] and len(e["at"]) > 10 and len(e["sources"]) == 1 and e["sources"][0]["feed"] != "rss"
                      and not rss.get("resolved")
                      and (e["provider"], e["kind"]) == (rss["provider"], rss["kind"])]
        distance, i = min(candidates, default=(timedelta.max, -1))
        if distance <= timedelta(hours=6) and re.search(r"重置[两二三四五多]次|多次重置", rss["title"]):
            rows[i].update(sources=rows[i]["sources"] + rss["sources"])
        elif distance <= timedelta(hours=6):
            rows[i].update(title=rss["title"], note=rss["note"], sources=rows[i]["sources"] + rss["sources"])
        else:
            rows.append(dict(rss))
    return sorted(rows, key=lambda e: instant(e["at"]).timestamp() if e["at"] else 0, reverse=True)
