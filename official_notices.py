"""Normalize official API announcements separately from numeric rate observations."""
from datetime import date, datetime
import re
from urllib.parse import urlsplit

import asia_notices
import lab_notices
import west_notices


# Isolate failures per provider so one changed document cannot stop other feeds.
PARSERS = {lab: module for module in (west_notices, lab_notices, asia_notices) for lab in module.SOURCES}
SOURCES = {lab + "_notices": module.SOURCES[lab] for lab, module in PARSERS.items()}


def _time(value):
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return date.fromisoformat(value).isoformat()
    moment = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if moment.tzinfo is None:
        raise ValueError("Official timestamps require an explicit UTC offset")
    return moment.isoformat()


def fetch_notices(feed, read):
    key = feed.removesuffix("_notices")
    lab = "zhipuai" if key == "bigmodel" else key
    platform, source = SOURCES[feed]
    unique = {}
    for record in PARSERS[key].fetch(key, read):
        day = record["date"]
        if re.fullmatch(r"\d{4}-\d{2}", day):
            datetime.strptime(day, "%Y-%m")  # Validate without inventing a day.
        else:
            day = date.fromisoformat(day).isoformat()
        title = " ".join(record["title"].split())
        text = " ".join(record["text"].split())
        if not title or not text:
            raise ValueError("Incomplete official announcement")
        url = record.get("url") or source
        if urlsplit(url).scheme != "https" or not urlsplit(url).hostname:
            url = source
        item = dict(date=day, title=title, text=text, url=url, lab=lab,
                    platform=record.get("platform") or platform,
                    ids=list(dict.fromkeys(record.get("ids", []))))
        for field in ("starts", "ends", "effective"):
            if record.get(field):
                item[field] = _time(record[field])
        if record.get("promo") or "starts" in item or "ends" in item:
            item["promo"] = True
        # A date alone is not an instant. Never assign a server-local time to it.
        if "starts" in item and "ends" in item:
            start, end = item["starts"], item["ends"]
            if len(start) > 10 and len(end) > 10:
                invalid = datetime.fromisoformat(start) > datetime.fromisoformat(end)
            else:
                invalid = start[:10] > end[:10]
            if invalid:
                raise ValueError("Invalid offer window")
        unique[day, url, title, text] = item
    return list(unique.values())


def in_window(item, cutoff):
    # Long-running promotions can outlive the original announcement's history window.
    day = item["date"]
    if day >= cutoff[:len(day)]:
        return True
    return any(item.get(k, "")[:10] >= cutoff for k in ("effective", "starts", "ends"))
