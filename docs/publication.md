# Publication and release validation

Publication started on **2026-12-05** using the user's existing Git credential,
passed only in memory to GitHub operations. The remote was public and empty:
no refs, default branch or existing license were replaced. The initial local
implementation/evidence remains dated **2026-12-02**. Issues and commits were
created at their real publication time; nothing was backdated.

## Delivery workflow

An initial metadata commit established main. Each numbered milestone then used
a short branch, small English Conventional Commits and a dedicated PR. CI grew
with the components available in each delivery. Actual PR checks were inspected
before each merge, with the merge restricted to the checked head commit. Branches
and existing history were preserved; no forced push or history rewrite was used.

| Issue                                                                 | Delivery PR                                                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [#1](https://github.com/tavysmikael/industrial-iot-platform/issues/1) | [#8 — secure infrastructure](https://github.com/tavysmikael/industrial-iot-platform/pull/8)             |
| [#2](https://github.com/tavysmikael/industrial-iot-platform/issues/2) | [#9 — contract and alarm authority](https://github.com/tavysmikael/industrial-iot-platform/pull/9)      |
| [#3](https://github.com/tavysmikael/industrial-iot-platform/issues/3) | [#10 — machine simulator](https://github.com/tavysmikael/industrial-iot-platform/pull/10)               |
| [#4](https://github.com/tavysmikael/industrial-iot-platform/issues/4) | [#11 — firmware](https://github.com/tavysmikael/industrial-iot-platform/pull/11)                        |
| [#5](https://github.com/tavysmikael/industrial-iot-platform/issues/5) | [#12 — observability and runtime tests](https://github.com/tavysmikael/industrial-iot-platform/pull/12) |
| [#6](https://github.com/tavysmikael/industrial-iot-platform/issues/6) | [#13 — complete quality gates](https://github.com/tavysmikael/industrial-iot-platform/pull/13)          |
| [#7](https://github.com/tavysmikael/industrial-iot-platform/issues/7) | Documentation/release delivery; final PR and commit recorded in the release JSON assets                 |

The repository's [PR history](https://github.com/tavysmikael/industrial-iot-platform/pulls?q=is%3Apr)
and [Actions runs](https://github.com/tavysmikael/industrial-iot-platform/actions/workflows/ci.yml)
are the authoritative remote records. The final release gates are the complete
lint/unit, firmware build/static analysis, stack E2E/integration and history secret
scan, followed by a real clean clone of published main.

One successful full-stack hosted run is
[47547477108](https://github.com/tavysmikael/industrial-iot-platform/actions/runs/47547477108):
14 JavaScript and 12 Python tests passed; watchdog visibility was **10,471 ms**,
LWT visibility **265 ms**, aggregation min/mean/max was persisted and historical
counts were unchanged across restart. These are observed values from that run,
not guaranteed deadlines. Final release validation is recorded separately.

A documentation follow-up records an operational incident found while restoring
the older local deployment after a successful real clean-clone E2E: its gateway
state file was empty. The original was preserved and runtime state explicitly
reinitialized; a fixed historical Influx window was verified unchanged. This is
not recovery of the lost runtime counters/outbox and does not prove backup
restoration or power-loss safety. See the [runbook](runbook.md#truncated-gateway-state)
and the release's recovery evidence asset for the actual observation.

## Corrections exposed by real CI

- Python 3.12/Linux rejected the original Python 3.9/macOS lockfile: virtualenv's
  filelock minimum changes by Python version. Exact dependency markers now select
  filelock 3.19.1 for Python below 3.10 and 3.24.2 for newer runtimes. Clean
  container dependency resolution and the hosted Python tests verified the fix.
- The original Cppcheck package revision existed only for macOS ARM64. The
  registry-confirmed Linux revision is 1.21100.230717; macOS ARM64 uses
  1.21100.241030. Both provide Cppcheck 2.11. The firmware compiles and the
  analyzer executes on the actual Linux runner. Failed attempts remain visible
  in the PR/CI history; they were not merged or rewritten away.
- A transient GitHub GraphQL error during PR creation was followed by a check
  for an existing PR before retrying, avoiding duplicate deliveries.

## Evidence and release gates

The [initial local report](evidence.md) contains the executed 26 unit tests,
MQTT/Influx alarm and communication checks, actual screenshots, public bridge
test, persistence checks and source secret scan. Its old authentication blocker
is historical, not a current requirement to log in again.

The [v1.0.0 release record](https://github.com/tavysmikael/industrial-iot-platform/releases/tag/v1.0.0)
is created only after final main CI and clean-clone verification. Its notes and
JSON assets record the exact main commit, per-PR check links, fresh-volume clone
startup time and E2E output. Use those measured outputs for the final acceptance
decision; do not infer success from workflow configuration or this release plan.

## Explicit limits and next steps

No physical ESP32/sensor run, Wokwi runtime, paid Private Gateway, TLS/mTLS,
external notification destination, backup restore or year-long retention aging
is claimed. Tests use synthetic data and demonstrative limits, with no ISO
vibration or safety-controller certification. See [known limitations](limitations.md).

The [ADRs](adr/0001-influxdb-2.md) explain InfluxDB OSS 2 versus 3 Core, the single
Node-RED alarm authority, at-least-once delivery limits, dynamic RMS and gateway
tradeoffs. Next priorities are a versioned boot/session identifier, transactional
ingestion/acknowledgements, calibrated hardware validation and tested restores.
