"""Build the public dashboard without starting the local HTTP server."""
import json
import shutil

from server import ROOT, Store


def build(destination, cache):
    store = Store(cache)
    store.refresh(force=True)
    data = store.payload()
    if not data["events"] or all(source["error"] for source in data["sources"]):
        raise RuntimeError("No usable update. Keeping the previous deployment.")

    data["readOnly"] = True
    shutil.copytree(ROOT / "static", destination, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".*"))
    api = destination / "api"
    api.mkdir(exist_ok=True)
    (api / "events.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print(f'Published snapshot contains {len(data["events"])} events from {len(data["sources"])} sources')
    print(f'Model data: {len(data["models"]["rates"])} current rates, {len(data["models"]["prices"])} price records, '
          f'{len(data["models"]["notices"])} official notices, {len(data["models"]["sources"])} sources')


if __name__ == "__main__":
    build(ROOT / ".cache" / "site", ROOT / ".cache" / "pages.json")
