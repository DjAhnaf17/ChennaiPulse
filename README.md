# ChennaiPulse

**Forecasting the City's Next Ride with Real-Time Big Data**

A proposed Big Data Analytics project to forecast auto and cab demand across Chennai.

## Status

Project proposal stage. This repository holds the abstract and a showcase web page. The data pipeline is not implemented yet.

## Contents

| File | What it is |
| --- | --- |
| [`index.html`](index.html) | Landing page with an illustrative demand map, automation flow and tech stack |
| [`ABSTRACT.md`](ABSTRACT.md) | Abstract, objectives, data sources, tech stack and architecture |

## View the website

Download the repository and open `index.html` in a browser.

## Planned pipeline

Synthetic data → Kafka and HDFS → Spark → Spark MLlib → PostgreSQL/PostGIS → Superset, scheduled with Apache Airflow.

## Tech stack

Python, SQL, Apache Kafka, Hadoop HDFS, Parquet, Apache Spark, H3, GeoPandas, OpenStreetMap, Apache Hive, PostgreSQL, PostGIS, Apache Airflow, Apache Superset, Docker Compose, Git.

## Data note

Trip data is synthetic. The demand values on the web page are illustrative and do not represent actual Chennai demand.

## Icons

[Lucide](https://lucide.dev) (ISC) and [Simple Icons](https://simpleicons.org) (CC0). Product logos belong to their owners.
