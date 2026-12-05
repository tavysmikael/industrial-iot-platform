# Industrial IoT Platform

[Português](README.pt-BR.md) · [Runbook](docs/runbook.md) · [Publication evidence](docs/publication.md) · [Study guide (PT-BR)](docs/estudo/README.md)

A reproducible industrial monitoring **portfolio lab** for a Computer Engineering
student graduating in 2027. Three synthetic machines stream temperature and
dynamic acceleration RMS to a local, authenticated MQTT pipeline. Operators can
demonstrate alarms, hysteresis, loss of communication and recovery without
buying hardware or a cloud subscription.

This project observes machines; it does not control or protect them. All alarm
limits are demonstrative. No ISO vibration compliance, production deployment or
physical sensor calibration is claimed. See [known limitations](docs/limitations.md).

## Architecture

```mermaid
flowchart LR
  S[Python simulator · 3 machines] -->|MQTT QoS 1 · 2 s| M[Mosquitto · auth + ACL]
  E[ESP32 · DS18B20 + MPU6050] -->|optional Wokwi gateway| M
  M --> N[Node-RED · JSON Schema / sequence / alarms / watchdog]
  N -->|scoped write token · persistent outbox| I[InfluxDB OSS 2.10.1]
  I --> R[Raw · 30 days]
  I --> A[1 min min/mean/max · 365 days]
  I -->|scoped read token| G[Grafana · 4 dashboards]
  G -->|state notifications| H[Local demo webhook]
```

Node-RED owns alarm state. Grafana visualizes that state and routes notifications;
it does not run a second implementation of the machinery rules. ESP32 and Python
share a published [MQTT contract](docs/mqtt-contract.md) and
[JSON Schema](contracts/telemetry.schema.json).

## Quick start

Prerequisites: Git, Node **24.20.0**, Docker with Compose **2.24+** and a running
daemon. No Python/PlatformIO installation is needed for the default stack.
Allow 4 GB free RAM and 8 GB disk. Download time depends on your connection.

```sh
git clone https://github.com/tavysmikael/industrial-iot-platform.git
cd industrial-iot-platform
node scripts/bootstrap.mjs
docker compose up -d --build
docker compose ps
curl -f http://127.0.0.1:1880/healthz
```

On subsequent starts, `docker compose up -d` uses the built images. All exposed
ports bind to localhost. Open **<http://127.0.0.1:3000>**, log in as `admin` with
`GRAFANA_ADMIN_PASSWORD` from your private `.env`, then select **Dashboards →
Industrial IoT → Plant Overview**. Data arrives every 2 seconds after startup.
The `.env` generator prints no credentials and preserves an existing file.
Read it privately in your editor. Never commit or share it.

| Local endpoint | Purpose                                             |
| -------------- | --------------------------------------------------- |
| 127.0.0.1:1883 | Authenticated MQTT                                  |
| 127.0.0.1:1880 | Read-only authenticated Node-RED editor; `/healthz` |
| 127.0.0.1:8086 | InfluxDB operator API/UI                            |
| 127.0.0.1:3000 | Authenticated Grafana                               |

## Demonstration scenarios

```sh
docker compose exec simulator python -m simulator.control overheat machine-01
docker compose exec simulator python -m simulator.control high-vibration machine-02
docker compose exec simulator python -m simulator.control disconnect machine-03
docker compose exec simulator python -m simulator.control normal all
docker compose exec simulator python -m simulator.control invalid machine-01
docker compose exec simulator python -m simulator.control normal machine-01
```

Wait 6–8 seconds for 3 consecutive samples before expecting a metric transition.
Use **Alarms and Events** for openings, severity changes and closures;
**Communication** for LWT/watchdog and recovery; **Machine Detail** to select a
device. The extra `silent` scenario keeps MQTT open while stopping telemetry,
demonstrating the independent 10-second watchdog. Reset scenarios to `normal`
after a demonstration. Grafana notification evaluation can add up to 10 seconds
to visualization of a Node-RED state transition.

## Real screenshots

Generated from the running local stack with synthetic overheat, vibration and
disconnect scenarios. Capture metadata is stored alongside the images. No image
is a mockup or evidence of a real industrial installation.

![Plant overview with synthetic machine data](docs/screenshots/plant.png)
![Alarm lifecycle and current state](docs/screenshots/alarms.png)

[Communication](docs/screenshots/communication.png) · [Machine detail](docs/screenshots/machine.png)

## Firmware and Wokwi

The [PlatformIO project](firmware/platformio.ini) targets ESP32 Arduino with
DS18B20, MPU6050 and a status LED. It uses nonblocking sensor scheduling,
asynchronous temperature conversion, a separate MQTT task, exponential backoff,
watchdog and NTP. 256dpi/MQTT supports QoS 1 publication. Gravity/DC removal
uses the per-axis window mean, and RMS is reported in g.

The default simulator works without Wokwi. Its public gateway **cannot** reach
localhost. [Gateway instructions](docs/runbook.md#wokwi) explain the free optional
inbound-only public MQTT bridge with a random topic prefix and synthetic data,
and the paid Private IoT Gateway path. No paid account is required or created.
Never upload private firmware credentials to a public Wokwi project.

## Development and verification

```sh
npm ci
npm test
node tests/e2e.mjs
node tests/integration.mjs --restart
```

The [runbook](docs/runbook.md#tests) covers Python tests, lint/formatting,
pre-commit and firmware compilation. CI defines separate lint/unit, firmware,
E2E and secret-history jobs with read-only permissions. Dependencies are fixed
and monitored by Dependabot. A configured workflow is not proof of a green
remote run; actual results and acceptance status are recorded in
[evidence](docs/evidence.md).

## Operations, limitations and roadmap

- [Troubleshooting and persistence](docs/runbook.md#troubleshooting)
- [Security, local credentials, ACLs and TLS enablement](docs/security.md)
- [Data model and retention](docs/data-model.md)
- [Technical decisions](docs/adr/0001-influxdb-2.md)
- [Known limitations](docs/limitations.md) and [delivery plan](docs/PLAN.md)
- [Contributing](CONTRIBUTING.md) and [security reporting](SECURITY.md)

Roadmap: validate physical sensors and Wokwi networking; add a v2 boot/session
identifier; durable MQTT acknowledgements with transactional ingestion; test
backup restoration and mTLS; validate calibrated vibration data before any
condition-monitoring claim. External notification contacts require separate
operator configuration and verification.

MIT licensed. Created as an educational portfolio, with executed validation
distinguished from planned work throughout the documentation.
