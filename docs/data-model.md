# Data model and retention

Organization: `industrial`. Buckets: `raw` (30 days), `aggregate` (365 days).
Retention is enforced asynchronously by InfluxDB, not by the application.

| Measurement | Tags                  | Fields                                                                                |
| ----------- | --------------------- | ------------------------------------------------------------------------------------- |
| telemetry   | site, line, device_id | temperature_c, vibration_rms_g, seq, uptime_s, schema_version, device_ts              |
| alarm_state | site, line, device_id | temperature, vibration, communication (0/1/2), age_s, gaps, duplicates, restarts      |
| events      | site, line, device_id | type, metric, severity, previous, reason, value, missing, received_at (as applicable) |

Only registered, bounded device identifiers are tags. Sequence, timestamps and
event IDs are never tags. Event type and metric remain fields. Schema field
types remain stable: numeric values are written as floats, text as strings.
Influx timestamps use gateway receipt nanoseconds; device UTC is a field. A
monotonic timestamp counter avoids event collisions within one gateway process.

The task in [downsample.flux](../influxdb/downsample.flux) computes full UTC
minute windows for min/mean/max of both physical telemetry fields. It runs every
minute with a 10-second offset, recalculating the previous 3 whole minutes to
handle short delivery delays. Tag `stat` has exactly three possible values.
Late data beyond this window needs explicit task replay/backfill. The task
uses privileged bootstrap-created task authorization; Node-RED itself only
receives raw write permission. Grafana only receives raw+aggregate read scope.

The initializer creates missing buckets/tokens/tasks, preserves existing tokens
and refuses conflicting retention. Source changes to an existing task require
an explicit update via the Influx task API; it does not silently mutate an
operator's configuration. Back up data and auth metadata before migration.

Raw dashboards default to 15 minutes. For long historical exploration, query
`aggregate` and select `stat`. Alarm state is a 1-second heartbeat; absence is a
Grafana NoData state, distinct from a healthy zero. Grafana never reconstructs
the state machine from threshold comparisons.
