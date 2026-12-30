"""Read explicit schedule cues in an official pricing excerpt."""
from datetime import date, datetime
import re

_MONTH = r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?"
_DAY = rf"(?:{_MONTH} \d{{1,2}}(?:, \d{{4}})?|\d{{4}}-\d{{2}}-\d{{2}})"
_CLOCK = r"(\d{1,2}:\d{2}) (?:\(UTC Time\)|UTC(?![\w+-]))"
_EN = re.compile(
    rf"\b(starting|starts|effective|takes? effect|until|through|ends|expires)"
    rf"(?: on)? (?:at {_CLOCK} on )?({_DAY})\b(?:,? (?:at )?{_CLOCK})?", re.I)
_ZH = re.compile(
    r"(优惠截至|活动截止至?|截止至?|截至|生效时间|开始时间|结束时间|自|从)[：: ]*"
    r"(北京时间)?\s*(\d{4})年(\d{1,2})月(\d{1,2})日(?:\s*(\d{1,2}:\d{2}))?")


def _stamp(day, clock, offset):
    if not clock:
        return day.isoformat()
    parsed = datetime.strptime(clock, "%H:%M").time()
    return datetime.combine(day, parsed).isoformat() + offset


def schedule(row):
    """Do not translate a lower bound, an interval or a cancellation into a deadline."""
    text = row["text"]
    start = "starts" if row.get("promo") else "effective"
    for match in _EN.finditer(text):
        cue, before, raw, after = match.groups()
        if re.search(r"(?:at least|no earlier than|not|tentatively) $", text[:match.start()], re.I):
            continue
        if "-" in raw:
            day = date.fromisoformat(raw)
        elif "," in raw:
            day = datetime.strptime(raw[:3] + " " + raw.split(" ", 1)[1], "%b %d, %Y").date()
        elif len(row["date"]) == 10:
            # Accept a yearless month/day only if it repeats the publication day.
            day = date.fromisoformat(row["date"])
            if raw != f"{day:%B} {day.day}":
                continue
        else:
            continue
        field = "ends" if cue.lower() in {"through", "until", "ends", "expires"} else start
        row.setdefault(field, _stamp(day, before or after, "+00:00"))
    for match in _ZH.finditer(text):
        cue, beijing, year, month, day, clock = match.groups()
        field = "ends" if cue.startswith(("截止", "截至", "优惠截至", "活动截止", "结束")) else start
        value = date(int(year), int(month), int(day))
        row.setdefault(field, _stamp(value, clock if beijing else None, "+08:00"))
