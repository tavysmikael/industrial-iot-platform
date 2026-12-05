# Changelog

## Unreleased

## [1.0.0] - 2026-12-05

- Authenticated MQTT → Node-RED → InfluxDB → Grafana monitoring lab with fixed
  image digests, scoped credentials, persistent storage and localhost-only ports.
- Shared JSON Schema, three-machine Python simulator with fault scenarios and
  ESP32 PlatformIO Arduino firmware with QoS 1, watchdogs, NTP and dynamic RMS.
- Three-sample alarm confirmation, hysteresis, lifecycle/communication events,
  sequence tracking, quarantine and a disk-backed gateway outbox.
- File-provisioned dashboards/notifications, 30-day raw retention and 1-minute
  min/mean/max aggregates with 365-day retention.
- Unit, integration and MQTT E2E tests, Linux firmware/static analysis, secret
  history scanning, pre-commit hooks and Dependabot.
- English/Portuguese guides, ADRs, real synthetic-data screenshots, evidence and
  Portuguese learning/interview exercises.
- Fixed Python-runtime dependency markers and OS-specific Cppcheck package pins
  against actual hosted CI failures before merging.

See [publication evidence](docs/publication.md) and the actual GitHub release
notes/assets for final main CI and clean-clone measurements. Hardware/Wokwi,
TLS/mTLS, external notifications, restore drills and long-duration aging remain
explicitly unvalidated; this is a portfolio lab with illustrative limits.

[1.0.0]: https://github.com/tavysmikael/industrial-iot-platform/releases/tag/v1.0.0
