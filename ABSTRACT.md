# ChennaiPulse: Forecasting the City's Next Ride with Real-Time Big Data

## Abstract

Auto and cab demand in Chennai changes sharply with office hours, festivals and the northeast monsoon. Passengers may wait in one locality while vehicles sit idle in another. This project proposes a big data platform that analyzes and forecasts ride demand across Chennai, including T. Nagar, Central, Koyambedu, Velachery, Tambaram, the airport and the OMR IT corridor.

Suitable public trip-level data for Chennai was not found, so the project generates synthetic trip records over real city locations, using weather and calendar factors. Apache Spark processes the historical records, and Apache Kafka replays trip requests as a live stream. Spark Structured Streaming aggregates them by zone and time window. A machine learning model forecasts short-term demand, and a dashboard shows heatmaps, peak hours and rain or festival effects.

The expected outcome is a scalable prototype that shows how drivers and fleet operators could position vehicles better and reduce waiting time. Forecasts will be evaluated using MAE and RMSE against a historical-average baseline. Because the trip data is synthetic, the results demonstrate the method and do not measure actual Chennai demand.

**Keywords:** Big Data Analytics, Apache Spark, Apache Kafka, Stream Processing, Demand Forecasting, Data Visualization

## Objectives

1. Build a batch and streaming pipeline for Chennai ride data.
2. Analyze demand by zone, hour, day and season.
3. Measure the modelled effect of monsoon rain and festivals such as Pongal and Deepavali.
4. Forecast short-term demand for each zone.
5. Present insights on an interactive Chennai map dashboard.

## Data Sources

| Data | Source | Use |
| --- | --- | --- |
| Trip requests | Synthetic generator written in Python | Batch history and live stream |
| Roads and landmarks | OpenStreetMap | Pickup points and zones |
| Ward details | [OpenCity Chennai ward census, 2011](https://data.opencity.in/dataset/chennai-census-2011-data/resource/14e58af6-7ed9-4445-bb47-acc931364c12) | Population weighting |
| Rainfall and temperature | Open-Meteo | Weather features |
| Metro ridership | [OpenCity Chennai Metro monthly data](https://data.opencity.in/dataset/chennai-metro-monthly-usage-data) | Monthly travel trend reference |
| Holidays and festivals | Tamil Nadu government holiday list | Calendar features |

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Programming | Python, SQL | Data generation, pipeline and queries |
| Data ingestion | Apache Kafka | Stream replayed trip requests |
| Storage | Hadoop HDFS, Parquet | Distributed, columnar storage |
| Batch processing | Apache Spark (PySpark) | Cleaning and feature engineering |
| Stream processing | Spark Structured Streaming | Windowed aggregation of live events |
| Geospatial | H3, GeoPandas | Divide Chennai into hexagonal zones |
| Query layer | Apache Hive | SQL analysis of historical data |
| Machine learning | Spark MLlib (Random Forest, Gradient-Boosted Trees) | Demand forecasting |
| Serving database | PostgreSQL with PostGIS | Store map aggregates and predictions |
| Orchestration | Apache Airflow | Schedule batch jobs and retraining |
| Visualization | Apache Superset | Dashboards and Chennai heatmaps |
| Deployment | Docker Compose, Git | Reproducible setup and version control |

## System Architecture

Synthetic history, weather and calendar data → HDFS → Spark batch processing → Hive and MLlib

Replayed trip requests → Kafka → Spark Structured Streaming → PostgreSQL → Superset

The trained model scores the streaming aggregates, and its predictions are written to PostgreSQL.
