<div align="center">

# 🚕 ChennaiPulse

### Forecasting Chennai's Next Ride with Big Data & Machine Learning

**A proposed, location-aware demand forecasting platform for smarter urban mobility.**

[Explore the Interactive Showcase](#-interactive-project-showcase) · [Read the Project Abstract](https://github.com/DjAhnaf17/ChennaiPulse/blob/main/ABSTRACT.md) · [View the Architecture](#-proposed-system-architecture)

![Status](https://img.shields.io/badge/Status-Concept%20%26%20Interactive%20Demo-orange)
![Focus](https://img.shields.io/badge/Focus-Big%20Data%20%26%20ML-blue)
![Location](https://img.shields.io/badge/Location-Chennai%2C%20India-teal)

</div>

---

## 🌆 Overview

**ChennaiPulse** explores how batch analytics, event streaming, machine learning and geospatial visualization could help anticipate short-term auto-rickshaw and cab demand across Chennai.

Ride demand is not distributed evenly. Office commutes, transport hubs, festivals and monsoon rainfall can create sudden peaks in some neighborhoods while vehicles remain underutilized elsewhere. ChennaiPulse proposes a zone-based forecasting workflow to make these shifts easier to understand and, eventually, easier for fleet operators and drivers to respond to.

The repository currently contains a **research/project abstract and an interactive browser-based showcase**. The distributed data pipeline and predictive models described below are **proposed components, not deployed implementations**.

## 🎯 Problem Statement

Urban ride demand fluctuates by **place, time and local conditions**. Without timely, area-specific demand estimates:

- Passengers can experience longer waits in high-demand areas.
- Drivers may spend time in locations with limited ride requests.
- Transport planners have less visibility into recurring peaks and unusual demand patterns.

**The central question:** Can a scalable analytics pipeline, combining simulated trip events with geographic, weather and calendar context, provide useful short-term demand forecasts for Chennai's neighborhoods?

## 💡 Proposed Solution

ChennaiPulse is designed around five connected capabilities:

1. **Generate representative trip events** — create synthetic ride-request history anchored to Chennai localities, avoiding claims that private trip records are available.
2. **Ingest batch and streaming data** — store historical records in distributed storage and replay simulated requests through Apache Kafka.
3. **Process and enrich events** — use Apache Spark to aggregate requests by geographic zone and time interval, with weather and calendar features.
4. **Forecast local demand** — train and evaluate short-term models with Spark MLlib, comparing against a historical-average baseline.
5. **Visualize patterns** — expose demand maps, time-of-day trends and scenario comparisons through a dashboard.

## ✨ Interactive Project Showcase

The repository includes an **interactive single-page website** (`index.html`) that communicates the proposed system through visuals rather than requiring a complete backend.

The showcase includes:

- An **illustrative Chennai demand map** covering eight localities.
- A **time-of-day slider** for exploring simulated changes in demand.
- A **monsoon-rain toggle** for comparing scenarios.
- An **animated pipeline walkthrough** explaining the proposed processing stages.
- A summary of the project's objectives, abstract and technology choices.

**Run the showcase locally:**

```bash
git clone https://github.com/DjAhnaf17/ChennaiPulse.git
cd ChennaiPulse
```

Open `index.html` in a modern web browser. No backend installation is required for the existing showcase. An internet connection may be needed to load external fonts and icons.

> **Data transparency:** Every demand value shown in the demo is simulated and illustrative. It is not a live feed, an observed statistic, or a validated prediction of real Chennai ride demand.

## 🏗️ Proposed System Architecture

```mermaid
flowchart TD
    A[Simulated historical trips] --> B[HDFS / Parquet]
    W[Weather and calendar context] --> C[Apache Spark batch processing]
    B --> C
    C --> H[Hive analytics]
    C --> M[Spark MLlib model training]
    R[Simulated live ride requests] --> K[Apache Kafka]
    K --> S[Spark Structured Streaming]
    S --> G[Zone and time-window aggregates]
    M --> P[Short-term demand prediction]
    G --> P
    P --> D[PostgreSQL / PostGIS]
    D --> V[Apache Superset dashboard]
    F[Apache Airflow] -. Scheduled jobs and retraining .-> C
    F -. Orchestration .-> M
```

The architecture is a **target design**, not a diagram of currently running services.

## 🧰 Proposed Technology Stack

| Layer | Technologies | Intended role |
| --- | --- | --- |
| Programming | Python, SQL | Data generation, feature engineering and analysis |
| Streaming ingestion | Apache Kafka | Replay simulated ride requests as events |
| Data lake | Hadoop HDFS, Parquet | Store historical trip records |
| Distributed processing | Apache Spark, PySpark | Batch transformations and streaming aggregations |
| Spatial analytics | H3, GeoPandas, OpenStreetMap | Map locations to geographic demand zones |
| Analytical queries | Apache Hive | Query historical datasets |
| Machine learning | Spark MLlib | Train and evaluate demand forecasts |
| Serving layer | PostgreSQL, PostGIS | Store spatial summaries and predictions |
| Orchestration | Apache Airflow | Schedule processing and model refreshes |
| Visualization | Apache Superset | Present heatmaps, trends and forecasts |
| Local deployment | Docker Compose | Planned reproducible development environment |

**Already implemented in this repository:** a standalone interactive webpage built with HTML, CSS and JavaScript, together with the project documentation.

## 📍 Geographic Scope

The concept focuses on varied travel environments in Chennai, including **T. Nagar, Chennai Central, Koyambedu, Velachery, Tambaram, Chennai Airport and the OMR IT corridor**. These areas offer contrasting patterns of commuting, transit connections, residential activity and event-driven traffic.

Geospatial demand aggregation is planned at the zone level rather than treating Chennai as a single homogeneous market.

## 📊 Proposed Data Sources

| Dataset | Source | Planned application |
| --- | --- | --- |
| Ride requests | Python-based synthetic data generator | Simulated batch and streaming demand |
| Roads and landmarks | [OpenStreetMap](https://www.openstreetmap.org/) | Geographic anchors and location context |
| Ward demographics | [OpenCity Chennai Census 2011](https://data.opencity.in/dataset/chennai-census-2011-data/resource/14e58af6-7ed9-4445-bb47-acc931364c12) | Demographic weighting experiments |
| Weather | [Open-Meteo](https://open-meteo.com/) | Rainfall and temperature features |
| Metro usage | [OpenCity Chennai Metro data](https://data.opencity.in/dataset/chennai-metro-monthly-usage-data) | Broader mobility trend reference |
| Holidays | Tamil Nadu government holiday calendar | Festival and holiday indicators |

Public contextual datasets may be used to inform the simulation; **synthetic demand data must not be presented as observed trip-level records**.

## 🔬 Research Objectives & Evaluation Plan

The proposed implementation aims to:

1. Build reproducible batch and event-stream processing for simulated Chennai trips.
2. Analyze demand differences across zones, hours, weekdays and seasons.
3. Explore modeled demand changes associated with monsoon weather and major festivals such as Pongal and Deepavali.
4. Produce short-term, zone-level demand estimates using machine learning.
5. Evaluate predictive performance using **Mean Absolute Error (MAE)** and **Root Mean Squared Error (RMSE)** against a historical-average baseline.
6. Present insights through understandable, interactive geospatial visualizations.

The final evaluation should clearly separate **performance on generated data** from any claims about generalization to actual city transport demand. No accuracy results are reported at the current proposal stage.

## 🗺️ Development Roadmap

- [x] Define the project problem, objectives and proposed architecture.
- [x] Write the research abstract.
- [x] Build an interactive conceptual showcase.
- [ ] Implement and document the synthetic trip generator.
- [ ] Create batch storage and Spark transformation jobs.
- [ ] Add Kafka event replay and Structured Streaming aggregates.
- [ ] Engineer geospatial, weather and calendar features.
- [ ] Train and benchmark demand forecasting models.
- [ ] Persist results in PostgreSQL/PostGIS.
- [ ] Build an Apache Superset analytics dashboard.
- [ ] Orchestrate the workflow using Airflow and Docker Compose.

Roadmap items are intended milestones, not promises of specific delivery dates.

## 📁 Repository Structure

```text
ChennaiPulse/
├── README.md      # Overview, architecture and project roadmap
├── ABSTRACT.md    # Research abstract and methodology outline
└── index.html     # Interactive conceptual showcase
```

## 🤝 Contributing

Suggestions on synthetic data design, spatial zoning, pipeline architecture, baseline models and evaluation methodology are welcome. Open an issue to discuss an improvement or submit a pull request with a clear explanation of the proposed change.

## 📌 Project Status & Limitations

**Current stage:** research proposal / interactive prototype.

- The map and demand scenarios are simulated.
- The Kafka, Spark, HDFS, MLlib, Airflow and Superset components are described as a future architecture.
- No real-time Chennai ride-request feed or experimentally validated forecasting performance is supplied.
- The project is an educational/research demonstration, not an operational dispatch or fleet-allocation product.

## 👤 Project Repository

Maintained on GitHub by [DjAhnaf17](https://github.com/DjAhnaf17).

---

<div align="center">

**ChennaiPulse — Turning urban mobility patterns into a research-driven forecasting concept.**

</div>
