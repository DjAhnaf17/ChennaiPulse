"""Read-only API for the synthetic ChennaiPulse pilot.

Fetches from Supabase REST using the same public read-only permissions as the
React frontend, with an automatic fallback to the bundled pilot.json snapshot
when Supabase is unreachable so local and offline demos still work.
"""
from __future__ import annotations

import asyncio
import json
from pathlib import Path

import httpx
from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

PUBLIC_DIR = Path(__file__).resolve().parents[1] / "public"
CLOUD_CONFIG_PATH = PUBLIC_DIR / "cloud.json"
SNAPSHOT_PATH = PUBLIC_DIR / "pilot.json"

TABLES = ("locations", "forecasts", "model_metrics")

app = FastAPI(
    title="ChennaiPulse API",
    description="Read-only API serving synthetic Chennai auto and cab demand forecasts.",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)


def _load_json(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def _is_valid_payload(data: dict) -> bool:
    return (
        isinstance(data.get("locations"), list)
        and len(data["locations"]) == 15
        and isinstance(data.get("forecasts"), list)
        and len(data["forecasts"]) == 480
        and isinstance(data.get("model_metrics"), list)
        and len(data["model_metrics"]) == 5
    )


@app.get("/health")
@app.get("/api/health")
def health():
    snapshot_ok = SNAPSHOT_PATH.is_file()
    cloud_ok = CLOUD_CONFIG_PATH.is_file()
    return {
        "status": "ok",
        "synthetic": True,
        "cloud_configured": cloud_ok,
        "snapshot_available": snapshot_ok,
    }


@app.get("/api/pilot")
async def pilot(response: Response):
    config = _load_json(CLOUD_CONFIG_PATH)
    if config and config.get("url") and config.get("key"):
        headers = {"apikey": config["key"]}
        base_url = config["url"].rstrip("/")
        async with httpx.AsyncClient(headers=headers, timeout=8.0) as client:
            try:
                responses = await asyncio.gather(
                    *(client.get(f"{base_url}/rest/v1/{t}") for t in TABLES)
                )
                data = {t: r.raise_for_status().json() for t, r in zip(TABLES, responses)}
                if _is_valid_payload(data):
                    response.headers["Cache-Control"] = "public, max-age=60, s-maxage=300"
                    response.headers["X-Data-Source"] = "supabase"
                    return {**data, "source": "Supabase via FastAPI", "synthetic": True}
            except (httpx.HTTPError, ValueError):
                pass

    snapshot = _load_json(SNAPSHOT_PATH)
    if snapshot and _is_valid_payload(snapshot):
        response.headers["Cache-Control"] = "public, max-age=60"
        response.headers["X-Data-Source"] = "snapshot"
        return {
            "locations": snapshot["locations"],
            "forecasts": snapshot["forecasts"],
            "model_metrics": snapshot["model_metrics"],
            "winner": snapshot.get("winner"),
            "source": "Snapshot via FastAPI",
            "synthetic": True,
        }

    response.status_code = 503
    return {"detail": "Forecast store and local snapshot are both unavailable."}
