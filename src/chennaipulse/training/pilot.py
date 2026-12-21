"""Reproducible 12-week simulation. Produce read-only dashboard fixtures and SQL."""
from pathlib import Path
import json
import h3
import numpy as np
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor

ROOT = Path(__file__).resolve().parents[3]
ZONES = [
    ("Central",13.0821,80.2755), ("Egmore",13.0785,80.261),
    ("T. Nagar",13.0418,80.2341), ("Guindy",13.0072,80.2206),
    ("Velachery",12.975,80.22), ("Airport",12.981,80.161),
    ("Koyambedu",13.0694,80.1948), ("Anna Nagar",13.085,80.21),
    ("Adyar",13.001,80.256), ("Tambaram",12.925,80.118),
    ("Sholinganallur",12.901,80.227), ("Porur",13.038,80.156),
    ("Marina",13.05,80.282), ("Nungambakkam",13.06,80.242),
    ("Thiruvanmiyur",12.984,80.259)
]


def run():
    rng = np.random.default_rng(24)
    day, slot, zone, cab = np.indices((84,96,len(ZONES),2)).reshape(4,-1)
    rain = rng.binomial(1,.23,(84,24))[day,slot//4]
    hour = slot / 4
    peak = np.exp(-((hour-9)/2)**2) + 1.4*np.exp(-((hour-18)/2)**2)
    rate = ((7 + 1.7*(14-zone)) * (0.4+peak*(1-.3*(day%7>=5))) *
            (1-.2*cab) * (1+rain*(.18+.23*cab)))
    y = rng.poisson(rate)
    prev = np.roll(y,30)
    weekly = np.roll(y,7*96*30)
    x = np.column_stack([slot,day%7,zone,cab,prev,weekly,rain])
    train = (day>=7)&(day<56)
    valid = (day>=56)&(day<70)
    test = day>=70
    models = {
        "Random forest": RandomForestRegressor(n_estimators=24,max_depth=12,n_jobs=4,random_state=24),
        "Boosted trees": GradientBoostingRegressor(n_estimators=55,max_depth=4,random_state=24)
    }
    for model in models.values():
        model.fit(x[train],y[train])
    winner = min(models,key=lambda k: np.abs(models[k].predict(x[valid])-y[valid]).mean())
    means = y.reshape(12,7,96,30)[:8].mean(axis=0)
    preds = {"Historical mean": means[day[test]%7,slot[test],zone[test]*2+cab[test]],
             "Previous interval":prev[test],"Last week":weekly[test]}
    preds.update({k:m.predict(x[test]) for k,m in models.items()})
    metrics = []
    for k,p in preds.items():
        err = p-y[test]
        metrics.append(dict(model=k,mae=round(float(np.abs(err).mean()),3),
                            rmse=round(float(np.sqrt((err**2).mean())),3),samples=len(err)))

    locations = [dict(name=n,cell=h3.latlng_to_cell(a,b,8),
                      point=dict(type="Point",coordinates=[b,a])) for n,a,b in ZONES]
    cells = {}
    for loc in locations:
        ring = [[lon,lat] for lat,lon in h3.cell_to_boundary(loc["cell"])]
        cells[loc["cell"]] = ring + ring[:1]
    (ROOT/"frontend/public/cells.json").write_text(json.dumps(cells))
    rows = []
    for wet in [0,1]:
        ix = np.where((day==77)&(slot>=68)&(slot<76))[0]
        features = x[ix].copy()
        features[:,-1] = wet
        for i,p in zip(ix,models[winner].predict(features)):
            rows.append(dict(zone=ZONES[zone[i]][0],
                target=f"2026-12-14T{slot[i]//4:02}:{slot[i]%4*15:02}:00+05:30",
                vehicle=["Auto","Cab"][cab[i]],rain=bool(wet),
                previous=int(prev[i]),forecast=max(0,round(float(p)))))
    data = dict(locations=locations,forecasts=rows,model_metrics=metrics,winner=winner)
    (ROOT/"frontend/public/pilot.json").write_text(json.dumps(data,separators=(",",":")))
    print(winner,metrics)


if __name__ == "__main__":
    run()
