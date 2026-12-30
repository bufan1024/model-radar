"""Local-only news dashboard, using only Python's standard library and system curl."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sys
from threading import Lock, Thread
from time import sleep
from urllib.parse import urlsplit

from feeds import FEEDS, NAMES, fetch as fetch_quota, merge, instant, read
from model_updates import MODEL_FEEDS, fetch_models, model_payload, price_schedule
from catalog_prices import catalog_prices

ALL_FEEDS = {**FEEDS, **MODEL_FEEDS}

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache" / "events.json"
INTERVAL = 600
MIN_PAUSE = 90


def now():
    return datetime.now(timezone.utc)


def fetch(feed):
    return fetch_models(feed, read) if feed in MODEL_FEEDS else fetch_quota(feed)


def update(feed, previous):
    if feed == "vertex_prices" and not previous.get("updated"):
        # A first deployment has no Actions cache. Keep the verified snapshot
        # available if the public price page is temporarily unreachable.
        previous = json.loads((ROOT / "data" / "vertex-prices.json").read_text())
        previous["items"] = price_schedule(previous["items"], {}, now().date())
    try:
        items = fetch(feed)
        if feed == "catalog_prices":
            observed = now().isoformat()
            return dict(updated=observed, **catalog_prices(items, previous, observed))
        if feed == "vertex_prices":
            items = price_schedule(items, previous, now().date())
        if feed == "rss":
            # Retain older public announcements after they rotate out of the short feed.
            retain = now() - timedelta(days=180)
            by_id = {i["key"]: i for i in previous.get("items", []) if instant(i["at"]) >= retain}
            by_id.update({i["key"]: i for i in items})
            items = list(by_id.values())
        return dict(updated=now().isoformat(), items=items)
    except Exception as exc:
        print("同步失败", feed, str(exc), flush=True)
        return {**previous, "updated": previous.get("updated"), "items": previous.get("items", []),
                "error": "同步失败"}


class Store:
    def __init__(self, cache=None):
        self.lock = Lock()
        self.cache = cache if cache is not None else CACHE
        try:
            self.state = json.loads(self.cache.read_text())
        except (OSError, ValueError):
            self.state = {}

    def age(self):
        if ALL_FEEDS.keys() - self.state.get("snapshots", {}).keys():
            return float("inf")
        last = self.state.get("checked")
        return (now() - instant(last)).total_seconds() if last else float("inf")

    def refresh(self, force=False):
        with self.lock:
            if self.age() < (MIN_PAUSE if force else INTERVAL):
                return False
            previous = self.state.get("snapshots", {})
            with ThreadPoolExecutor(max_workers=len(ALL_FEEDS)) as pool:
                tasks = {f: pool.submit(update, f, previous.get(f, {})) for f in ALL_FEEDS}
                snapshots = {f: task.result() for f, task in tasks.items()}
            self.state = dict(checked=now().isoformat(), snapshots=snapshots)
            self.cache.parent.mkdir(parents=True, exist_ok=True)
            temp = self.cache.with_suffix(".tmp")
            temp.write_text(json.dumps(self.state, ensure_ascii=False))
            temp.replace(self.cache)
            print(self.state["checked"], {k: len(v["items"]) for k, v in snapshots.items()}, flush=True)
            return True

    def loop(self):
        while True:
            sleep(max(1, INTERVAL - self.age()))
            self.refresh()

    def payload(self):
        state = self.state
        snapshots = state.get("snapshots", {})
        sources = []
        for feed, (name, url) in FEEDS.items():
            snapshot = snapshots.get(feed, {"items": []})
            sources.append(dict(id=feed, name=name, url=url, updated=snapshot.get("updated"),
                                count=len(snapshot["items"]), error=snapshot.get("error")))
        quota = {key: value for key, value in snapshots.items() if key in FEEDS}
        return dict(events=merge(quota), sources=sources, providers=NAMES,
                    models=model_payload(snapshots, now().date()),
                    checked=state.get("checked"), interval=INTERVAL, minPause=MIN_PAUSE)


class DashboardServer(ThreadingHTTPServer):
    # Allow browsers to open connections for fonts, icons and sky textures in parallel.
    request_queue_size = 32


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
        super().end_headers()

    def send_events(self, refreshed=False):
        content = json.dumps({**store.payload(), "refreshed": refreshed}, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        if urlsplit(self.path).path in ("/api/events", "/api/events.json"):
            self.send_events()
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != "/api/refresh" or self.headers.get("X-Refresh") != "1":
            self.send_error(404)
            return
        self.send_events(store.refresh(force=True))


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = DashboardServer(("127.0.0.1", port), partial(Handler, directory=str(ROOT / "static")))
    store = Store()
    store.refresh()
    Thread(target=store.loop, daemon=True).start()
    print(f"模型雷达 → http://127.0.0.1:{port}", flush=True)
    server.serve_forever()
