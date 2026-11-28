"""Fetch the public Zhejiang Water Resources typhoon feed; standard library only."""
import json
import math
import os
import re
import time
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

BASE = "https://typhoon.slt.zj.gov.cn/Api"
SOURCE = "https://typhoon.slt.zj.gov.cn/"
OUTPUT = Path(__file__).resolve().parents[1] / "data/latest.json"
TZ = timezone(timedelta(hours=8))


def get_json(path):
    request = urllib.request.Request(BASE + path, headers={
        "User-Agent": "TyphoonWatch/1.0 (+https://github.com/luoys1/typhoon-watch)",
        "Accept": "application/json", "Referer": SOURCE,
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                return json.load(response)
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def number(value, low, high):
    if value is None or value == "":
        return None
    result = float(value)
    if not math.isfinite(result) or not low <= result <= high:
        raise ValueError("Out-of-range source field")
    return result


def point(raw):
    stamp = datetime.strptime(raw["time"], "%Y-%m-%d %H:%M:%S").replace(tzinfo=TZ)
    lat, lon = number(raw.get("lat"), -90, 90), number(raw.get("lng"), -180, 180)
    if lat is None or lon is None:
        raise ValueError("Missing coordinates")
    return {"time": stamp.isoformat(), "lat": lat, "lon": lon,
            "power": number(raw.get("power"), 0, 25),
            "speed": number(raw.get("speed"), 0, 150),
            "pressure": number(raw.get("pressure"), 800, 1100),
            "moveSpeed": number(raw.get("movespeed"), 0, 200),
            "direction": raw.get("movedirection") or None,
            "strength": raw.get("strong") or None}


def normalize(raw, active):
    pts = sorted([point(p) for p in raw["points"]], key=lambda p: p["time"])
    if not pts:
        raise ValueError("Empty typhoon detail")
    latest_raw = max(raw["points"], key=lambda p: p["time"])
    forecast = next((f for f in latest_raw.get("forecast", []) if f.get("tm") == "中国"), None)
    future = [point(p) for p in forecast.get("forecastpoints", [])] if forecast else []
    return {"id": raw["tfid"], "name": raw["name"], "enname": raw.get("enname", ""),
            "active": active, "points": pts,
            "forecast": {"agency": "中国" if forecast else None,
                         "issuedAt": pts[-1]["time"],
                         "points": sorted([p for p in future if p["time"] > pts[-1]["time"]], key=lambda p: p["time"])}}


def fetch_snapshot(now):
    active = get_json("/TyhoonActivity")
    if not isinstance(active, list):
        raise ValueError("Invalid activity response")
    records = []
    for entry in active:
        if not isinstance(entry, dict) or not re.fullmatch(r"\d{6,8}", str(entry.get("tfid", ""))):
            raise ValueError("Invalid typhoon identifier")
        detail = get_json("/TyphoonInfo/" + entry["tfid"])
        records.append(normalize(detail, True))
    # A recent archive is optional and always labelled historical, never current.
    if not active:
        try:
            history = get_json("/TyphoonList/" + str(now.year))
            if not isinstance(history, list):
                raise ValueError("Invalid year list")
            candidates = [r for r in history if re.fullmatch(r"\d{6,8}", str(r.get("tfid", ""))) and str(r.get("isactive")) == "0"]
            if candidates:
                latest = max(candidates, key=lambda r: r.get("endtime", ""))
                records.append(normalize(get_json("/TyphoonInfo/" + latest["tfid"]), False))
        except Exception as exc:
            print("Archive unavailable:", type(exc).__name__)
    return {"schemaVersion": 1, "source": SOURCE, "status": "ok", "fetchedAt": now.isoformat(),
            "attemptedAt": now.isoformat(), "activeCount": len(active), "typhoons": records}


def main():
    now = datetime.now(TZ)
    try:
        snapshot = fetch_snapshot(now)
    except Exception as exc:
        # Keep the original fetchedAt so a failed check cannot refresh old data.
        try:
            snapshot = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            snapshot = {"schemaVersion": 1, "source": SOURCE, "fetchedAt": None,
                        "activeCount": None, "typhoons": []}
        snapshot.update(status="error", attemptedAt=now.isoformat(), error="Upstream fetch or validation failed")
        print("::warning::Upstream fetch failed; publishing explicitly stale/unavailable state:", type(exc).__name__)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temp = OUTPUT.with_suffix(".tmp")
    temp.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, OUTPUT)
    print("Snapshot:", snapshot["status"], "active:", snapshot["activeCount"])


if __name__ == "__main__":
    main()
