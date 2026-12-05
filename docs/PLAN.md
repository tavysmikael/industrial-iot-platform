# Delivery plan

Status: local implementation validated; staged publication started on 2026-12-05
using the existing Git credential in memory. The public remote was empty, with
no default branch or license. No pre-existing local project files were found
at the initial 2026-12-02 inspection.

Each milestone becomes a GitHub issue and a short-lived branch/PR. Merge only
after required CI passes. Never replace existing remote history.

Milestone issues: [#1](https://github.com/tavysmikael/industrial-iot-platform/issues/1),
[#2](https://github.com/tavysmikael/industrial-iot-platform/issues/2),
[#3](https://github.com/tavysmikael/industrial-iot-platform/issues/3),
[#4](https://github.com/tavysmikael/industrial-iot-platform/issues/4),
[#5](https://github.com/tavysmikael/industrial-iot-platform/issues/5),
[#6](https://github.com/tavysmikael/industrial-iot-platform/issues/6),
[#7](https://github.com/tavysmikael/industrial-iot-platform/issues/7).

An initial repository-metadata commit establishes main. Runtime deliveries then
use one branch/PR per issue. CI coverage grows as its corresponding components
become available; the complete lint/unit, firmware, E2E and secret-history suite
must pass before release. Local implementation work preceded GitHub issue
creation because CLI authentication initially appeared unavailable; this is
recorded honestly rather than backdating issues or commits.

| Milestone                    | Deliverable                                  | Verification                                        |
| ---------------------------- | -------------------------------------------- | --------------------------------------------------- |
| 1. Foundation                | License, Compose, local secrets, ACLs, ADRs  | Compose config; authentication/ACL checks           |
| 2. Contract and rules        | JSON Schema, pure JS state machine, Node-RED | Schema, sequence, hysteresis and watchdog tests     |
| 3. Simulator                 | Three machines, commandable scenarios        | Unit tests; MQTT integration                        |
| 4. Firmware                  | ESP32 sensors, QoS 1, Wokwi assets           | PlatformIO build; simulation separately recorded    |
| 5. Observability             | Retention, aggregation, Grafana provisioning | Influx queries; dashboard and notification checks   |
| 6. Quality                   | Linters, CI, E2E, secret scan, Dependabot    | Green PR checks and reviewed diff                   |
| 7. Documentation and release | Bilingual guides, study material, evidence   | Clean-start rehearsal; v1.0.0 only after acceptance |

## Initial environment observations

- Git 2.53.0; gh 2.106.0; Node 24.20.0; npm 11.19.0.
- Docker 29.9.3; Compose 5.7.1. Initial daemon socket unavailable.
- Python tool reports system Python 3.9.6; project containers will pin Python.
- PlatformIO not found in PATH.
- `gh auth status`: no authenticated GitHub hosts. User asked to log in.
- Git identity is configured. Credentials are never copied into this project.

See the final evidence report for executed checks; this plan is not evidence of
successful runtime validation.
