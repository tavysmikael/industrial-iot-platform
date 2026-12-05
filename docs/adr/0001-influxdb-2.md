# ADR 0001 — InfluxDB OSS 2.x for the portfolio

Status: accepted. Date: 2026-12-02.

## Context

The requested stack needs local storage, time-based retention, scheduled 1-minute
aggregation and a provisioned Grafana Flux datasource. It must be explainable by
a Computer Engineering student graduating in 2027.

## Decision

Pin InfluxDB OSS **2.10.1**. Use the v2 HTTP API, buckets with 30-day raw and
365-day aggregate retention, Flux tasks and separate bucket-scoped tokens.
This is an explicit v2 decision, not a claim that v2 is the newest generation.
The official release notes consulted on this date document v2.10.1 and token
hashing introduced in v2.9.0. Actual image availability is checked by pulling it.

## Alternatives and consequences

InfluxDB 3 Core uses the v3 engine, SQL/InfluxQL, database-oriented management and
different processing/query semantics. Its v2-compatible writes do not imply Flux
task compatibility. It is attractive for a new SQL-oriented edge collector, but
migrating this project would require redesigning queries, downsampling, tokens
and tests. We do not repeat historical claims about a fixed 72-hour query limit
as a current limitation without checking the current release.

V2 provides a smaller conceptual scope for this exercise, at the cost of learning
an older generation and maintaining a migration path. Neither a single-node
InfluxDB deployment nor this Compose topology provides high availability.

Sources consulted:

- [OSS v2 release notes](https://docs.influxdata.com/influxdb/v2/reference/release-notes/influxdb/)
- [Official v2 Compose installation](https://docs.influxdata.com/influxdb/v2/install/use-docker-compose/)
- [InfluxDB product comparison](https://docs.influxdata.com/platform/)
- [Core installation and version pins](https://docs.influxdata.com/influxdb3/core/install/)
- [Core data retention](https://docs.influxdata.com/influxdb3/core/reference/internals/data-retention/)
