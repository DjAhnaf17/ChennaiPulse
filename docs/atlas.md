# ChennaiPulse survey atlas · study 2.0

## Reproduce

Use Python 3.11 in a virtual environment. From the repository root run the following commands. On Windows use npm.cmd in PowerShell if npm scripts are restricted.

```
python -m pip install -r backend/requirements-dev.txt
python src/chennaipulse/training/pilot.py
python -m pytest tests/unit
npm --prefix frontend ci
npm --prefix frontend run build
npm --prefix frontend run check
```

The browser test uses an installed Google Chrome and a temporary preview server. It writes desktop and mobile captures to frontend/dist/qa unless CP_SHOTS is set. For development run python -m uvicorn backend.app.main:app in another terminal and npm --prefix frontend run dev. The backend does not need a private key.

## Files and contracts

- pilot_eval.json contains the schema version, training timestamp, Git HEAD at generation, seeds, ledger, bootstrap and diagnostics. The base commit identifies the parent when generated before committing changes. Use the code shipped with the artifact to reproduce it.
- week.json has 672 quarter-hours from 14–20 December 2026 IST, then 15 zones in study order, then Auto and Cab. Each row holds actual, previous, historical mean, issue-time rain, then paired Poisson and forest forecasts at 0, 1, 3 and 6 mm per interval. The browser interpolates between these precomputed points. A surge scales expected requests. Supply is a heuristic based on previous counts.
- pilot.json remains a compact 480-record response with five scores. The existing Supabase deployment can serve an earlier experiment. The atlas uses its bundled versioned experiment and probes the legacy API separately. The database has not been overwritten. sql/003_verify_pilot.sql is a read-only contract check. No new public write policy is required.
- Weather uses the keyless Open-Meteo current conditions endpoint. Applying it selects a binary scenario. The experiment does not incorporate field observations.

## Evaluation

The negative-binomial generator uses size 12 with shared hourly weather, hidden events and role-specific profiles. Previous counts are available immediately at interval close. No simulated late arrival correction is claimed. The estimator never sees the latent rate or shock flag. Compare model MAE across expanding one-week origins and three synthetic seeds. Tune forest depth on the same validation folds. Weeks 9–10 supply signed residual ranks. Weeks 11–12 remain unseen until scoring. Mean fold errors are for selection and are not nested cross-validation estimates. The full-data leaderboard averages per-seed metrics and resamples paired whole days within seed, preserving within-day dependencies. Between-day dependence and synthetic assumptions limit inference. The oracle conditional mean minimizes squared loss. Its empirical MAE is only a reference.

Conditional intervals are approximated with pooled residual quantiles, separately for individual cells and city totals and each vehicle mode. Coverage and pinball scores on the page are for individual vehicle observations in seed 24. Counterfactual ribbons translate the historical widths and have no coverage guarantee. Day-to-day autocorrelation, hidden event shocks and rain persistence can violate exchangeability. Negative ablation deltas can indicate that redundant lags hurt performance. The ACF pools within-series products, without treating adjacent zones as adjacent times.

## Presentation

Vanilla Three.js keeps instancing, custom shaders and lifecycle under one renderer. The fleet viewer swaps out the terrain and shares the lazy Three.js chunk. Low-core environments and WebGL context loss switch to SVG. Append ?flat=1 before the hash to force this path. Orthographic buildings and shoreline are illustrative. The H3 resolution-eight centers are georeferenced and prism widths are exaggerated. GSAP controls camera progress, Lenis scrolls and Framer Motion handles navigation and the dossier. The Kafka diagram describes a target system. No cluster is provisioned.

Short browser requestAnimationFrame counts are scheduling measurements. Profile sustained frame times on the demonstration hardware before claiming a GPU performance target.
