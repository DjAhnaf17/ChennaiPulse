export type PipelineStep = {
  id: string
  step: number
  title: string
  layer: string
  status: 'pilot' | 'planned'
  tech: string
  summary: string
  detail: string
}

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    id: 'simulate',
    step: 1,
    title: 'Synthetic Generator',
    layer: 'Simulation',
    status: 'pilot',
    tech: 'Python · NumPy · Seed 24',
    summary: 'Generates 12 weeks of quarter-hour auto & cab demand across 15 Chennai zones.',
    detail:
      'Samples Poisson request counts driven by morning (09:00) and evening (18:00) commuting curves, weekend damping, vehicle mix, and 23% hourly monsoon rain probability. Output is reproducible with seed 24 and strictly labeled synthetic.',
  },
  {
    id: 'kafka',
    step: 2,
    title: 'Kafka Replay Stream',
    layer: 'Ingestion',
    status: 'planned',
    tech: 'Apache Kafka 4.x (KRaft)',
    summary: 'Replays held-out trip events in event-time order as a live stream.',
    detail:
      'Reserves weeks 11–12 exclusively for replay simulation. Emits keyed JSON requests with request_id, event_time, and available_at timestamps so late arrivals and duplicate retries can be audited without corrupting counts.',
  },
  {
    id: 'hdfs',
    step: 3,
    title: 'HDFS & Parquet Lake',
    layer: 'Storage',
    status: 'planned',
    tech: 'Hadoop 3.4 · Parquet',
    summary: 'Stores raw event logs by date and durable streaming checkpoints.',
    detail:
      'Separates immutable raw events from cleaned, partitioned Parquet interval aggregates so every model run can be traced back to the exact historical snapshot used at issue time.',
  },
  {
    id: 'h3',
    step: 4,
    title: 'H3 Spatial Indexing',
    layer: 'Geography',
    status: 'pilot',
    tech: 'h3-py 4.x · GeoJSON',
    summary: 'Maps pickup coordinates onto resolution-8 hexagonal cells (~0.74 km²).',
    detail:
      'Normalizes lat/lon ordering when converting H3 cell boundaries to WGS84 GeoJSON polygons. Coordinates outside the study area are quarantined during ingestion.',
  },
  {
    id: 'spark',
    step: 5,
    title: 'Spark Batch & Streaming',
    layer: 'Processing',
    status: 'planned',
    tech: 'PySpark 4.0 · Structured Streaming',
    summary: 'Deduplicates requests, computes 15-min windows, and builds lag features.',
    detail:
      'Uses shared transformation logic across batch and streaming jobs. Applies a 5-minute lateness allowance before finalizing actuals while keeping provisional issue-time snapshots untouched.',
  },
  {
    id: 'ml',
    step: 6,
    title: 'Tree Regression Models',
    layer: 'Forecasting',
    status: 'pilot',
    tech: 'scikit-learn (Pilot) · Spark MLlib (Target)',
    summary: 'Compares Random Forest & Gradient-Boosted Trees against 3 baselines.',
    detail:
      'Fits on weeks 2–8 (after 1 week of lag warm-up), selects the winning model on weeks 9–10 by validation MAE, and scores untouched weeks 11–12 using only prior observed intervals.',
  },
  {
    id: 'serving',
    step: 7,
    title: 'PostGIS, API & Dashboard',
    layer: 'Serving',
    status: 'pilot',
    tech: 'Supabase PostGIS · FastAPI · React + MapLibre',
    summary: 'Serves read-only spatial forecasts with offline fallback and CSV export.',
    detail:
      'PostgreSQL/PostGIS holds locations, forecasts, and model metrics behind row-level security. FastAPI proxies read-only queries and the React frontend falls back to a bundled snapshot if offline.',
  },
]

export const OBJECTIVES = [
  {
    key: 'pipeline',
    title: 'Batch & Streaming Pipeline',
    description:
      'Unify historical request processing and event-time replay so identical validation and aggregation rules govern both paths.',
  },
  {
    key: 'patterns',
    title: 'Spatiotemporal Demand Analysis',
    description:
      'Compare auto and cab demand profiles across 15 Chennai hubs by time of day, weekday vs weekend, and corridor role.',
  },
  {
    key: 'weather',
    title: 'Monsoon & Festival Effects',
    description:
      'Quantify the modelled demand shift under northeast monsoon rain and seasonal calendars such as Pongal and Deepavali.',
  },
  {
    key: 'forecast',
    title: 'Short-Term Zone Forecasting',
    description:
      'Predict next 15-minute request counts per H3 cell and vehicle type, evaluated honestly with MAE and RMSE vs baselines.',
  },
  {
    key: 'visual',
    title: 'Interactive Map Dashboard',
    description:
      'Expose 3D vehicle models and zone counts, time-slot replay, rain scenario toggles, and downloadable CSV slices with freshness labels.',
  },
]

export const DATA_SOURCES = [
  {
    dataset: 'Ride Requests',
    source: 'Python synthetic generator',
    url: '',
    status: 'Active in Pilot',
    role: '12-week quarter-hour batch history (241,920 rows) and replay scenario',
  },
  {
    dataset: 'Spatial Index',
    source: 'Uber H3 (Res 8)',
    url: 'https://h3geo.org/docs/core-library/restable/',
    status: 'Active in Pilot',
    role: 'Hexagonal cell IDs and WGS84 GeoJSON polygons (~0.74 km² avg)',
  },
  {
    dataset: 'Roads & Landmarks',
    source: 'OpenStreetMap / OpenFreeMap',
    url: 'https://www.openstreetmap.org/',
    status: 'Basemap Active',
    role: 'Keyless dark vector map tiles and neighborhood coordinate anchors',
  },
  {
    dataset: 'Ward Demographics',
    source: 'OpenCity Chennai Census 2011',
    url: 'https://data.opencity.in/dataset/chennai-census-2011-data/resource/14e58af6-7ed9-4445-bb47-acc931364c12',
    status: 'Planned Context',
    role: 'Population weighting for expanded study polygons',
  },
  {
    dataset: 'Rainfall & Temperature',
    source: 'Open-Meteo',
    url: 'https://open-meteo.com/',
    status: 'Simulated in Pilot',
    role: 'Historical and forecast weather features replacing synthetic rain flags',
  },
  {
    dataset: 'Metro Ridership',
    source: 'OpenCity Chennai Metro',
    url: 'https://data.opencity.in/dataset/chennai-metro-monthly-usage-data',
    status: 'Planned Context',
    role: 'Monthly commuter trend calibration reference',
  },
  {
    dataset: 'Holidays & Festivals',
    source: 'Tamil Nadu Govt. Calendar',
    url: '',
    status: 'Planned Context',
    role: 'Pongal, Deepavali, and public holiday indicators',
  },
]

export const TECH_STACK = [
  {
    layer: 'Pilot Runtime',
    state: 'Active',
    items: ['React 19 + TypeScript', 'Vite 8', 'MapLibre GL 3D', 'FastAPI + httpx', 'Supabase + PostGIS', 'scikit-learn + h3-py'],
  },
  {
    layer: 'Streaming & Storage',
    state: 'Roadmap',
    items: ['Apache Kafka 4 (KRaft)', 'Hadoop 3.4 HDFS', 'Apache Parquet', 'Apache Hive'],
  },
  {
    layer: 'Distributed Analytics',
    state: 'Roadmap',
    items: ['Apache Spark 4.0', 'Structured Streaming', 'Spark MLlib', 'GeoPandas + Shapely'],
  },
  {
    layer: 'Ops & BI',
    state: 'Roadmap',
    items: ['Apache Airflow', 'Apache Superset', 'Docker Compose v2', 'pytest + Git'],
  },
]

export const QUICKSTART_TABS = [
  {
    id: 'frontend',
    label: 'Frontend (Vite)',
    note: 'Requires Node.js 20+. Runs the React dashboard on http://127.0.0.1:5173 with /api proxy.',
    code: `cd frontend
npm ci
npm run dev`,
  },
  {
    id: 'backend',
    label: 'Backend (FastAPI)',
    note: 'Requires Python 3.11+. Serves /api/pilot and Swagger docs at http://127.0.0.1:8000/docs.',
    code: `python -m venv .venv
# Windows: .venv\\Scripts\\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --reload`,
  },
  {
    id: 'pilot',
    label: 'Regenerate Data',
    note: 'Re-runs the seeded 12-week simulation and refreshes frontend/public/pilot.json and cells.json.',
    code: `python src/chennaipulse/training/pilot.py`,
  },
  {
    id: 'supabase',
    label: 'Supabase Schema',
    note: 'Optional: reproduce the read-only PostGIS database in an empty Supabase project.',
    code: `-- Run in Supabase SQL Editor in order:
-- 1. sql/001_pilot.sql
-- 2. sql/002_pilot_sample.sql
-- Then set url & publishable key in frontend/public/cloud.json`,
  },
]

export const PREREQUISITES = [
  {label: 'Pilot Web Demo', value: 'Node 20+', detail: 'Zero API keys · Works offline with bundled snapshot'},
  {label: 'Pilot API & Training', value: 'Python 3.11+', detail: 'FastAPI, uvicorn, httpx, h3-py, scikit-learn'},
  {label: 'Full Big-Data Stack', value: 'Docker + WSL2', detail: '6–8 CPU cores · 16–32 GB RAM · 60 GB SSD (planned)'},
  {label: 'Map Verification', value: 'Chrome', detail: 'Optional for running frontend/check.mjs via Playwright'},
]

export const ROADMAP_PHASES = [
  {weeks: 'Wks 1–2', title: 'Scope & Architecture', status: 'done', detail: 'Research question, abstract, source register, and evaluation plan.'},
  {weeks: 'Wks 3–4', title: 'Synthetic Pilot & Geography', status: 'done', detail: 'Seeded 12-week generator, 15 H3 Res-8 zones, and baseline comparison.'},
  {weeks: 'Wks 5–6', title: 'Dashboard & Read-Only API', status: 'done', detail: 'React + MapLibre 3D app, FastAPI proxy, PostGIS schema, and offline fallback.'},
  {weeks: 'Wks 7–8', title: 'HDFS & Spark Batch Job', status: 'next', detail: 'Port validation, deduplication, and lag engineering to PySpark 4.0.'},
  {weeks: 'Wks 9–10', title: 'Kafka Replay & Recovery', status: 'planned', detail: 'Event-time stream replay, checkpoint recovery, and batch parity tests.'},
  {weeks: 'Wks 11–14', title: 'Superset BI & Final Report', status: 'planned', detail: 'Multi-seed ablations, latency profiling, final slides, and demo rehearsal.'},
]

export const ENGINEERING_CHECKS = [
  {name: 'Known Fixture Parity', status: 'Pilot Verified', rule: 'Exact quarter-hour counts including zeroes and boundary timestamps.'},
  {name: 'No Future Leakage', status: 'Pilot Verified', rule: 'Lags strictly slice past intervals; week 1 warm-up excluded from training.'},
  {name: 'Offline Graceful Fallback', status: 'Pilot Verified', rule: 'API and UI fall back from Supabase → snapshot, and map falls back to SVG hex grid.'},
  {name: 'CSV Export Hygiene', status: 'Pilot Verified', rule: 'Proper RFC-4180 escaping with explicit synthetic and IST timestamps.'},
  {name: 'Stream Replay Parity', status: 'Planned (Kafka)', rule: 'Finalized streaming counts must match batch under identical 5-min lateness rules.'},
  {name: 'Checkpoint Recovery', status: 'Planned (HDFS)', rule: 'Restarting from checkpoint resends duplicates with zero double counting.'},
]
