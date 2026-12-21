# Recommended architecture

Use a single-machine demonstration first. This preserves the big data workflow in the abstract while keeping each experiment reproducible. A single node cannot demonstrate multi-node fault tolerance.

## Components and requirements

| Layer | Proposed choice | Purpose |
|---|---|---|
| Host | Windows with WSL2 Linux, Docker Desktop with Compose v2, Git | Reproducible local services and persistent volumes |
| Analytics | Python 3.11, Java 17, Spark and PySpark 4.0.2, Scala 2.13 artifacts | Shared batch, Structured Streaming and MLlib DataFrame APIs |
| Simulation | NumPy, pandas, confluent-kafka | Seeded historical generation and timed JSON replay |
| Messaging | Apache Kafka 4.x, one KRaft broker, replication factor one | Replayable request log |
| Storage | Hadoop 3.4.x HDFS, one NameNode and one DataNode, replication one, Parquet | Partitioned history and durable stream checkpoints |
| Geography | h3-py 4.x, GeoPandas, Shapely, pyproj | Validate points, index cells and prepare map shapes |
| Serving | PostgreSQL 16 with PostGIS 3.x, PostgreSQL JDBC driver | Store aggregate tables and spatial views |
| Dashboard | Apache Superset in a separate container with PostgreSQL driver | Query results through a read-only account |
| Quality | pytest, JupyterLab, Matplotlib, Git | Repeatable tests and research figures |

Use separate service runtimes for Hadoop, Kafka and Superset. Match the Spark Kafka connector spark-sql-kafka-0-10_2.13 to Spark 4.0.2 on driver and workers. Check Hadoop client compatibility and pin all image tags, packages and drivers after a smoke test. Versions are candidates, not an integration-tested lockfile. See [Spark runtime](https://spark.apache.org/docs/4.0.2/) and [Kafka integration](https://spark.apache.org/docs/4.0.2/streaming/structured-streaming-kafka-integration.html).

## Sizing and access
Planning estimate for concurrent services — 6 to 8 CPU cores, 24 to 32 GB RAM and 60 GB free SSD. With 16 GB, start with a small batch sample, stop training before running dashboards and measure memory before scaling. No GPU or paid API is planned. Check virtualization, WSL2 availability, disk, installation rights, Docker licensing and campus network access. A Linux lab machine is also suitable.

Use private container networking, localhost-only user interfaces, persistent storage and separate secrets. Keep Superset metadata separate from analytics. Cache dependencies and verify map tile access before the demo. Prepare a static GeoPandas map and ranked table for offline use.

## Processing flow
1. Generate a fixed historical request set. Store raw events in HDFS by event date. Reserve a later period exclusively for Kafka replay.
2. Use Spark to validate, deduplicate, assign H3 and aggregate. Save clean events and complete interval counts in Parquet. Share transformation rules across batch and streaming.
3. Fit models offline. Save the feature order, training dates, seed, metrics and model version. Load the selected model for scheduled scoring.
4. Replay through Kafka using simulated event time. Persist offsets and state via dedicated HDFS checkpoints. Monitor lag, rejects, late events and window completeness.
5. Publish keyed results via JDBC staging and transactional upserts. Superset reads precomputed views. No separate web application is required for the proposed demo.
