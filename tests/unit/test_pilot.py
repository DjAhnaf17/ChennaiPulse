import numpy as np
import h3
from src.chennaipulse.training import pilot as p


def test_causal_forecasts():
    y, rain, _, _ = p.generate(24)
    assert len(y) == 241920
    x = p.features(y, rain)
    cut = 10 * p.W
    changed = y.copy()
    changed[cut:] += 97
    alt = p.features(changed, rain)
    assert np.array_equal(x[: cut + 30], alt[: cut + 30])
    assert not np.array_equal(x[cut + 30], alt[cut + 30])
    with p.threadpool_limits(4):
        model = p.fit(x, y, 5 * p.W, 24)
        before = model.predict(x[cut - 300 : cut + 30])
        assert np.array_equal(before, model.predict(alt[cut - 300 : cut + 30]))
        assert (model.predict(x[cut:]) >= 0).all()


def test_geo_and_contract():
    data = p.json.loads((p.OUT / "pilot.json").read_text())
    cells = p.json.loads((p.OUT / "cells.json").read_text())
    assert len(data["forecasts"]) == 480 and len(data["model_metrics"]) == 5
    assert all(r["forecast"] >= 0 for r in data["forecasts"])
    for zone, (_, lat, lon) in zip(data["locations"], p.ZONES):
        assert zone["point"]["coordinates"] == [lon, lat]
        assert zone["cell"] == h3.latlng_to_cell(lat, lon, 8)
        assert np.allclose(
            cells[zone["cell"]][0], h3.cell_to_boundary(zone["cell"])[0][::-1]
        )
