"""Reproducible 12-week synthetic pilot for ChennaiPulse.

Generates 241,920 quarter-hour interval counts across 15 illustrative Chennai
locations (mapped to H3 resolution-8 cells), evaluates baselines and tree
regressors, and writes read-only dashboard fixtures to frontend/public/.
"""

from __future__ import annotations

import json
import subprocess
from datetime import datetime, timezone
from scipy.special import xlogy
from scipy.stats import norm, skew
from threadpoolctl import threadpool_limits
from pathlib import Path

import h3
import numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor

ROOT = Path(__file__).resolve().parents[3]
ZONES = [
    ("Central", 13.0821, 80.2755),
    ("Egmore", 13.0785, 80.2610),
    ("T. Nagar", 13.0418, 80.2341),
    ("Guindy", 13.0072, 80.2206),
    ("Velachery", 12.9750, 80.2200),
    ("Airport", 12.9810, 80.1610),
    ("Koyambedu", 13.0694, 80.1948),
    ("Anna Nagar", 13.0850, 80.2100),
    ("Adyar", 13.0010, 80.2560),
    ("Tambaram", 12.9250, 80.1180),
    ("Sholinganallur", 12.9010, 80.2270),
    ("Porur", 13.0380, 80.1560),
    ("Marina", 13.0500, 80.2820),
    ("Nungambakkam", 13.0600, 80.2420),
    ("Thiruvanmiyur", 12.9840, 80.2590),
]

NUM_DAYS = 84
SLOTS_PER_DAY = 96
NUM_VEHICLES = 2
STRIDE_SLOT = len(ZONES) * NUM_VEHICLES
STRIDE_WEEK = 7 * SLOTS_PER_DAY * STRIDE_SLOT


OUT = ROOT / "frontend/public"
ROLES = "Hub Hub Retail IT Residential Airport Hub Residential Coastal Hub IT Residential Leisure Retail IT".split()
SEEDS = [24, 41, 73]
W = STRIDE_WEEK
D, S, Z, C = np.indices((84, 96, 15, 2)).reshape(4, -1)
H = S / 4
WEEKEND = D % 7 >= 5
PEAK = ((H >= 8) & (H < 10)) | ((H >= 17) & (H < 20))
GROUPS = ["Weather", "Calendar", "Lags", "Zone"]


def generate(seed: int) -> tuple:
    """Gamma-Poisson counts. Rates and latent event flags stay outside X."""
    rng = np.random.default_rng(seed)

    def wave(h: float, width: float = 2) -> np.ndarray:
        return np.exp(-(((H - h) / width) ** 2))

    profiles = {
        "Hub": 0.45 + wave(8) + wave(18) + 0.6 * wave(22),
        "Retail": (0.18 + 0.65 * wave(13, 4) + 1.3 * wave(19, 3))
        * (1 + 0.55 * WEEKEND),
        "IT": (0.16 + 1.5 * wave(9) + 1.8 * wave(18.5)) * (1 - 0.66 * WEEKEND),
        "Airport": 0.56 + wave(5) + wave(14) + wave(23),
        "Residential": 0.24 + 1.4 * wave(8) + 0.84 * wave(17),
        "Coastal": 0.23 + 0.8 * wave(9) + wave(18, 3),
        "Leisure": (0.11 + 0.48 * wave(6) + 1.7 * wave(18, 3)) * (1 + 0.63 * WEEKEND),
    }
    rain = rng.choice([0, 1, 3, 6], (84, 24), p=[0.76, 0.1, 0.09, 0.05])[D, S // 4]
    shock = rng.random((84, 24, 15))[D, S // 4, Z] < 0.012
    role = np.array(ROLES)[Z]
    base = np.array([26, 17, 21, 16, 19, 23, 20, 12, 14, 22, 24, 13, 16, 18, 15])[Z]
    rate = base * np.select([role == k for k in profiles], list(profiles.values()))
    rate *= np.where(role == "Airport", 0.55 + 0.85 * C, 1 - 0.23 * C)
    rate *= (1 + rain * (0.045 + 0.035 * C - 0.11 * (role == "Leisure"))) * (
        1 + 1.25 * shock
    )
    return rng.negative_binomial(12, 12 / (12 + rate)), rain, rate, shock


def lag(y: np.ndarray, n: int) -> np.ndarray:
    """Counts available at interval end, exactly at the next issue time."""
    return np.pad(y[: -30 * n], (30 * n, 0))


def features(y: np.ndarray, rain: np.ndarray, drop: str = "") -> np.ndarray:
    """Only past outcomes and issue-time weather scenarios enter the model."""
    cols = [C, np.sin(S * np.pi / 48), np.cos(S * np.pi / 48)]
    if drop != "Weather":
        cols += [rain, rain * C, rain * PEAK]
    if drop != "Calendar":
        cols += [WEEKEND, np.sin(D * 2 * np.pi / 7), np.cos(D * 2 * np.pi / 7)]
    if drop != "Lags":
        past = np.array([lag(y, i) for i in range(1, 5)])
        cols += [
            past[0],
            past[1],
            past[3],
            past.mean(0),
            past.std(0),
            lag(y, 96),
            lag(y, 672),
        ]
    if drop != "Zone":
        cols.extend(Z == i for i in range(15))
    return np.column_stack(cols).astype("float32")


def fit(
    x: np.ndarray,
    y: np.ndarray,
    end: int,
    seed: int,
    model: str = "Poisson GBT",
    depth: int = 12,
):
    """Expanding train window with one week reserved for history."""
    if model == "Random forest":
        reg = RandomForestRegressor(
            n_estimators=24,
            max_depth=depth,
            min_samples_leaf=8,
            max_samples=0.55,
            random_state=seed,
            n_jobs=4,
        )
    else:
        reg = HistGradientBoostingRegressor(
            loss="squared_error" if model == "Squared GBT" else "poisson",
            max_iter=85,
            early_stopping=False,
            random_state=seed,
        )
    return reg.fit(x[W:end], y[W:end])


def scores(y: np.ndarray, p: np.ndarray, scale: float) -> dict:
    err = p - y
    mae = abs(err).mean()
    return dict(
        n=len(y),
        MAE=mae,
        RMSE=np.sqrt(np.mean(err**2)),
        ME=err.mean(),
        WAPE=100 * abs(err).sum() / max(1, y.sum()),
        MASE=mae / scale,
        Deviance=2 * np.mean(xlogy(y, y / np.maximum(p, 1e-8)) + err),
    )


def intervals(y: np.ndarray, p: np.ndarray) -> np.ndarray:
    """Split calibration of signed residual ranks on weeks 9–10."""
    r = np.sort(y - p, axis=0)
    return r[
        [
            int(np.floor(0.1 * (len(r) + 1))) - 1,
            len(r) // 2,
            int(np.ceil(0.9 * (len(r) + 1))) - 1,
        ]
    ]


def evaluate(seed: int) -> dict:
    y, rain, rate, shock = generate(seed)
    x = features(y, rain)
    test = slice(10 * W, None)
    truth = y[test]
    scale = abs(y[W : 8 * W] - y[: 7 * W]).mean()
    cv = []
    methods = [
        "Previous interval",
        "Last week",
        "Historical mean",
        "Random forest",
        "Poisson GBT",
        "Squared GBT",
        "Oracle",
    ]
    for end in [5, 6, 7, 8]:
        cut = end * W
        stop = cut + W
        preds = [
            lag(y, 1)[cut:stop],
            lag(y, 672)[cut:stop],
            y[:cut].reshape(-1, W).mean(0),
        ]
        models = [fit(x, y, cut, seed, "Random forest", d) for d in [10, 16]]
        rf = [m.predict(x[cut:stop]) for m in models]
        gbt = fit(x, y, cut, seed)
        squared = fit(x, y, cut, seed, "Squared GBT")
        if end != 8:
            cv.append(
                [
                    abs(p - y[cut:stop]).mean()
                    for p in preds
                    + rf
                    + [
                        gbt.predict(x[cut:stop]),
                        np.maximum(0, squared.predict(x[cut:stop])),
                    ]
                ]
            )
    depth = int(np.argmin(np.mean(cv, 0)[3:5]))
    forest = models[depth]
    preds = [
        lag(y, 1)[test],
        lag(y, 672)[test],
        np.tile(preds[2], 2),
        forest.predict(x[test]),
        gbt.predict(x[test]),
        np.maximum(0, squared.predict(x[test])),
        rate[test],
    ]
    p = preds[4]
    cal = slice(8 * W, 10 * W)
    cal_p = gbt.predict(x[cal])
    q = intervals(y[cal], cal_p)
    bands = np.maximum(0, p[:, None] + q)
    diff = truth[:, None] - bands
    report = dict(
        seed=seed,
        depth=[10, 16][depth],
        cv=np.array(cv)[:, [0, 1, 2, 3 + depth, 5, 6]],
        scores={k: scores(truth, v, scale) for k, v in zip(methods, preds)},
        blocks=np.array([abs(v - truth).reshape(14, -1).mean(1) for v in preds]),
        coverage=100 * np.mean((diff[:, 0] >= 0) & (diff[:, 2] <= 0)),
        pinball=np.mean(
            np.maximum(diff * [0.1, 0.5, 0.9], diff * [-0.9, -0.5, -0.1]), axis=0
        ),
        variance=np.mean(rate[test] + rate[test] ** 2 / 12),
        ablation={},
    )
    for group in GROUPS:
        reduced = features(y, rain, group)
        pr = fit(reduced, y, 8 * W, seed).predict(reduced[test])
        report["ablation"][group] = scores(truth, pr, scale)
    if seed == 24:
        diagnostics(report, y, p, rain, shock, scale)
        replay(report, y, rain, gbt, forest, cal_p, preds[2])
    return report


def diagnostics(
    out: dict,
    y: np.ndarray,
    p: np.ndarray,
    rain: np.ndarray,
    shock: np.ndarray,
    scale: float,
) -> None:
    t = slice(10 * W, None)
    actual = y[t]
    residual = actual - p

    def subset(mask: np.ndarray) -> dict:
        m = mask[t]
        return scores(actual[m], p[m], scale)

    slices = {
        **{name: Z == i for i, (name, *_) in enumerate(ZONES)},
        **{f"{h:02}:00": S // 4 == h for h in range(24)},
        "Auto": C == 0,
        "Cab": C == 1,
        "Dry": rain == 0,
        "Rain": rain > 0,
        "Weekend": WEEKEND,
        "Weekday": ~WEEKEND,
        "Peak": PEAK,
        "Off peak": ~PEAK,
    }
    out["slices"] = {k: subset(m) for k, m in slices.items()}
    out["heat"] = [
        [subset((Z == i) & (S // 4 == h))["MAE"] for h in range(24)] for i in range(15)
    ]
    out["sparse"] = []
    out["worst"] = []
    for i in range(15):
        values = actual[Z[t] == i]
        out["sparse"].append(
            [
                100 * np.mean(values == 0),
                values.mean(),
                *np.percentile(values, [50, 95]),
                abs(residual[Z[t] == i]).max(),
            ]
        )
    for j in np.argsort(-abs(residual))[:5]:
        i = int(j) + 10 * W
        context = (
            "event shock"
            if shock[i]
            else (
                "rain onset"
                if rain[i] > rain[i - 30]
                else "weekend" if WEEKEND[i] else "ordinary count variation"
            )
        )
        out["worst"].append(
            [
                ZONES[Z[i]][0],
                int(D[i] - 70),
                int(S[i]),
                int(C[i]),
                int(actual[j]),
                p[j],
                context,
            ]
        )
    r = residual.reshape(-1, 30)
    r = r - r.mean(0)
    out["acf"] = [np.sum(r[k:] * r[:-k]) / np.sum(r * r) for k in range(1, 97)]
    out["hist"] = np.histogram(residual, bins=45)
    out["skew"] = skew(residual)
    prob = np.arange(0.01, 1, 0.01)
    out["qq"] = np.column_stack(
        [norm.ppf(prob), np.quantile(residual / residual.std(), prob)]
    )
    out["scatter"] = np.histogram2d(
        p, actual, bins=42, range=[[0, max(actual.max(), p.max())]] * 2
    )


def replay(
    out: dict,
    y: np.ndarray,
    rain: np.ndarray,
    gbt,
    forest,
    cal_p: np.ndarray,
    mean: np.ndarray,
) -> None:
    """Full final test week, time-major with Auto then Cab per zone."""
    view = slice(11 * W, None)
    base = [y[view], lag(y, 1)[view], mean[W:], rain[view]]
    for level in [0, 1, 3, 6]:
        f = features(y, np.full_like(y, level))[view]
        base.extend([gbt.predict(f), forest.predict(f)])
    cal_y = y[8 * W : 10 * W]
    out["bands"] = []
    for size in [1, 15]:

        def aggregate(a):
            v = a.reshape(-1, size, 2).sum(axis=1)
            return np.column_stack([v.sum(1), v])

        out["bands"].append(intervals(aggregate(cal_y), aggregate(cal_p)).T)
    matrix = np.column_stack(base).round(2)
    write("week", matrix)
    loc = [
        dict(
            name=n,
            cell=h3.latlng_to_cell(a, b, 8),
            point=dict(type="Point", coordinates=[b, a]),
        )
        for n, a, b in ZONES
    ]
    cells = {}
    for l in loc:
        ring = [[lon, lat] for lat, lon in h3.cell_to_boundary(l["cell"])]
        cells[l["cell"]] = ring + ring[:1]
    write("cells", cells)
    out["zones"] = [dict(**l, role=ROLES[i]) for i, l in enumerate(loc)]
    rows = []
    for j in range(68 * 30, 76 * 30):
        for wet in [False, True]:
            rows.append(
                dict(
                    zone=loc[j // 2 % 15]["name"],
                    vehicle=["Auto", "Cab"][j % 2],
                    target=f"2026-12-14T{j//120:02}:{j//30%4*15:02}:00+05:30",
                    rain=wet,
                    previous=int(matrix[j, 1]),
                    forecast=round(matrix[j, 8 if wet else 4]),
                )
            )
    out["legacy"] = rows
    # Mutate every target at and after the issue time, then recompute features.
    changed = y.copy()
    changed[11 * W :] += 1000
    a, b = [features(v, rain)[11 * W - 96 * 30 : 11 * W + 30] for v in [y, changed]]
    out["history"] = y[11 * W - 672 * 30 : 11 * W].reshape(672, 30)
    out["audit"] = [
        len(a),
        int(np.sum(a != b)),
        int(np.sum(gbt.predict(a) != gbt.predict(b))),
    ]


def write(name: str, data: object) -> None:
    def encode(a):
        if isinstance(a, np.ndarray):
            return a.round(6).tolist()
        return a.item()

    (OUT / (name + ".json")).write_text(
        json.dumps(data, default=encode, allow_nan=False, separators=(",", ":"))
    )


def run() -> None:
    """Report pooled day-block uncertainty and keep seed-specific results."""
    with threadpool_limits(limits=4):
        runs = []
        for seed in SEEDS:
            print("Evaluating", seed, flush=True)
            runs.append(evaluate(seed))
    primary = runs[0]
    keys = list(primary["scores"])
    cv = np.vstack([r["cv"] for r in runs])
    blocks = np.stack([r.pop("blocks") for r in runs])
    rng = np.random.default_rng(24)
    samples = np.mean(
        [b[:, rng.integers(0, 14, (2000, 14))].mean(2) for b in blocks], axis=0
    )
    leader = []
    for i, name in enumerate(keys):
        vals = [r["scores"][name] for r in runs]
        avg = {k: np.mean([v[k] for v in vals]) for k in vals[0]}
        leader.append(
            dict(
                model=name,
                **avg,
                ci=np.percentile(samples[i], [2.5, 97.5]),
                cv=[cv[:, i].mean(), cv[:, i].std()] if i < 6 else None,
            )
        )
    win = int(np.argmin(cv.mean(0)))
    # All pairs, including the winning model vs. both historical and boosted references.
    primary["paired"] = {
        name: np.percentile(samples[win] - samples[i], [2.5, 97.5])
        for i, name in enumerate(keys[:6])
    }
    primary["ablate"] = {
        g: [
            np.mean([r["ablation"][g][k] - r["scores"][keys[4]][k] for r in runs])
            for k in ["MAE", "WAPE"]
        ]
        for g in GROUPS
    }
    write(
        "pilot",
        dict(
            locations=[
                {k: v for k, v in z.items() if k != "role"} for z in primary["zones"]
            ],
            forecasts=primary.pop("legacy"),
            winner=keys[4],
            model_metrics=[
                dict(model=k, mae=m["MAE"], rmse=m["RMSE"], samples=m["n"])
                for k, m in list(primary["scores"].items())[:5]
            ],
        ),
    )
    primary.update(
        version="2.0",
        generated=datetime.now(timezone.utc).isoformat(),
        baseCommit=subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True
        ).strip(),
        seeds=SEEDS,
        others=runs[1:],
        leader=leader,
        selected=keys[win],
        count=len(D),
    )
    write("pilot_eval", primary)
    print([(v["model"], v["MAE"]) for v in leader])


if __name__ == "__main__":
    run()
