# Known limitations

- Portfolio demonstration with synthetic data; not a safety or certified
  condition-monitoring system. Thresholds are illustrative and not ISO criteria.
- No physical ESP32/sensor validation, sensor calibration, guaranteed real-time
  sampling, field EMC testing, fail-safe control or high availability.
- Firmware compilation and Wokwi runtime simulation are separate validations;
  compilation alone does not prove gateway connectivity or sensor behavior.
- The minimal v1 contract has no boot UUID. Same-second/equal-uptime reboot and
  sequence rollover can be ambiguous. NTP must precede firmware telemetry;
  skew over 5 minutes is quarantined. Add a boot ID in a versioned v2 contract.
- Sequence gaps are observed loss, not proof of where loss occurred. QoS 1 is
  at-least-once at MQTT, not end-to-end exactly-once storage.
- MQTT ACK may precede durable persistence; Node-RED crash/power loss can lose
  readings. Local outbox is capped at 50,000 points and is not an OT historian.
- A truncated/empty gateway state file prevents startup and is not silently
  reset. An empty file was observed while restoring an older local deployment
  on 2026-12-05; its cause was not established. It was preserved under a dated
  name and runtime state was explicitly reinitialized, while the historical
  Influx count was verified unchanged. This cannot recover old counters/outbox
  and is not a backup-restore or power-loss durability validation. See the
  [recovery procedure](runbook.md#truncated-gateway-state).
- Alarm freshness and alerts depend on the host, broker and Node-RED running.
  Grafana NoData can flag loss of gateway heartbeat but does not replace an
  independent external host monitor.
- Default MQTT/HTTP is plaintext on localhost and Docker bridges. TLS is
  documented, not enabled by default. Docker administrators can access secrets.
- Public broker/Gateway can be monitored, unavailable or rate-limited and has
  no per-project authenticity. Random topic prefix is not access control.
- Notifications go to a local demo webhook only. External contacts require
  explicit operator configuration and separate end-to-end notification tests.
- Aggregation reprocesses only the last 3 completed minutes; longer outbox
  delays require backfill. Long-duration retention/365-day aging is configured,
  not empirically observed over a year.
- Backup restoration, TLS/mTLS deployment, Windows support, ARM/x86 parity and
  Wokwi paid gateway need their own validation records.
- Local tests and hosted CI cover different environments. Exact pins with
  environment markers are needed for dependencies whose requirements vary by
  Python version; Cppcheck package revisions also vary by operating system.
  Published PR/CI/release evidence is tracked in the
  [publication report](publication.md).

See [evidence](evidence.md) for the current, command-backed validation status.
