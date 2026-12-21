"""Read-only API for the synthetic pilot. Uses the same public permissions as React."""
import asyncio
import json
from pathlib import Path
import httpx
from fastapi import FastAPI, HTTPException, Response

app = FastAPI(title="ChennaiPulse",version="0.1")
config = json.loads((Path(__file__).resolve().parents[1]/"public/cloud.json").read_text())


@app.get("/health")
def health():
    return {"status":"ok"}


@app.get("/api/pilot")
async def pilot(response: Response):
    tables = ["locations","forecasts","model_metrics"]
    async with httpx.AsyncClient(headers={"apikey":config["key"]},timeout=10) as client:
        try:
            responses = await asyncio.gather(*(client.get(f"{config['url']}/rest/v1/{t}") for t in tables))
            data = {t:r.raise_for_status().json() for t,r in zip(tables,responses)}
        except httpx.HTTPError as e:
            raise HTTPException(503,"Forecast store unavailable") from e
    response.headers["Cache-Control"] = "public, max-age=60, s-maxage=300"
    return {**data,"synthetic":True}
