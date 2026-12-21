"""Exercise the public contract without internet access or credentials."""

import asyncio
from fastapi import Response
from frontend.api import pilot


def test_offline_pilot(monkeypatch, tmp_path):
    monkeypatch.setattr(pilot, "CLOUD_CONFIG_PATH", tmp_path / "missing")
    response = Response()
    data = asyncio.run(pilot.pilot(response))
    assert response.headers["X-Data-Source"] == "snapshot"
    assert data["synthetic"]
    assert pilot._is_valid_payload(data)
    assert (
        len(
            {
                (r["zone"], r["vehicle"], r["target"], r["rain"])
                for r in data["forecasts"]
            }
        )
        == 480
    )
    monkeypatch.setattr(pilot, "SNAPSHOT_PATH", tmp_path / "absent")
    asyncio.run(pilot.pilot(response))
    assert response.status_code == 503
