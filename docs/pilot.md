# ChennaiPulse pilot

The interactive dashboard lives under frontend. The root index.html is the earlier project introduction. The pilot uses read-only Supabase REST requests with a browser publishable key and a bundled snapshot if unavailable. No privileged credentials belong in the frontend. Only synthetic data should enter the three publicly readable tables. Apply sql/001_pilot.sql then sql/002_pilot_sample.sql to reproduce in an empty Supabase project with PostGIS available. Update frontend/public/cloud.json with that project's public URL and publishable key.

## Run
- From frontend run npm ci, npm run dev, or npm run build followed by node check.mjs with Chrome installed.
- In a Python 3.11 virtual environment install backend/requirements.txt. From the repository root run python -m uvicorn backend.app.main:app and visit /docs. The API is independently usable. The React site queries Supabase directly.
- Run python src/chennaipulse/training/pilot.py to regenerate the bundled JSON. This does not overwrite cloud data. The SQL fixture captures the initial run only.

## Study design
The generator creates 241,920 interval counts from 15 illustrative points across 84 days from 28 September 2026 IST. Each point represents one H3 resolution 8 cell. Weeks 2–8 train the models after a week of lag history. Weeks 9–10 select the tree model by MAE. Weeks 11–12 evaluate one-step forecasts with prior observed intervals. The historical mean uses weeks 1–8 by weekday, time, location and vehicle. The dashboard shows 14 December 17:00–19:00 IST with dry and wet forecasts holding observed history fixed.

This initial scikit-learn experiment uses simulated counts and weather. It does not ingest actual trips or run Spark, HDFS or Kafka. The roadmap and architecture documents describe later work. The map requires network access for CARTO tiles. Tests require network access to Supabase.
