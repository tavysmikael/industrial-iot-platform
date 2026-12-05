# ADR 0002 — One alarm authority and explicit delivery limits

Status: accepted. Date: 2026-12-02.

Node-RED alone decides alarm state. A custom, versioned node owns MQTT ingress,
the pure reducer, a 1-second watchdog, durable state and a disk-backed Influx
outbox. Grafana only reads that state and routes notifications. Core MQTT nodes
and third-party Influx nodes were considered; a thin adapter around the tested
core makes acknowledgements, retries and persistence easier to inspect here.

Flows are split into a pipeline tab and a notification tab. The internal stages
are named functions/modules, rather than copies of logic inside Function nodes.
Palette installation and write access to the editor are disabled; change source
files and rebuild. Dependencies and the base image are fixed in lockfiles/images.

Reducer transitions are persisted with the outbox before HTTP delivery. Retries
reuse the same Influx timestamp, making repeated writes idempotent. MQTT QoS 1
can deliver duplicates; sequence tracking prevents duplicate rule evaluation.
This is **not** an exactly-once pipeline: MQTT.js can acknowledge before the disk
commit, and atomic rename is not a power-loss-safe fsync transaction. A crash in
that interval can lose a sample. At 50,000 queued points, ingress is rejected and
health fails rather than consuming unbounded memory. This is not a safety PLC.

The watchdog starts when a registered device is first observed. Devices which
have never appeared are not assumed installed. Offline status opens immediately;
only fresh, valid, nonduplicate telemetry closes communication loss. Online
status alone is insufficient. Event timestamps use gateway receipt time; device
UTC time is stored as a field and checked for excessive skew.

Sources: [Node-RED Docker](https://nodered.org/docs/getting-started/docker),
[Paho acknowledgements](https://eclipse.dev/paho/files/paho.mqtt.python/html/client.html),
[Node-RED configuration](https://nodered.org/docs/user-guide/runtime/configuration).
