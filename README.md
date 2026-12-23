<div align="center">

# Industrial IoT Platform

**A reproducible, end-to-end Industrial Internet of Things (IIoT) monitoring laboratory.**

Simulate industrial machinery, collect telemetry, detect abnormal operating conditions, and visualize operational events through a local, containerized infrastructure.

![License](https://img.shields.io/badge/License-MIT-green.svg)
![Python](https://img.shields.io/badge/Python-Simulator-3776AB?logo=python&logoColor=white)
![ESP32](https://img.shields.io/badge/ESP32-Firmware-E7352C?logo=espressif&logoColor=white)
![MQTT](https://img.shields.io/badge/MQTT-QoS%201-660066?logo=mqtt&logoColor=white)
![Node-RED](https://img.shields.io/badge/Node--RED-Processing-8F0000?logo=nodered&logoColor=white)
![InfluxDB](https://img.shields.io/badge/InfluxDB-Time%20Series-22ADF6?logo=influxdb&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-Monitoring-F46800?logo=grafana&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Architecture](https://img.shields.io/badge/Architecture-Local%20First-475569)
![Hardware](https://img.shields.io/badge/Physical%20Hardware-Optional-2EA44F)

[Português](README.pt-BR.md) ·
[Runbook](docs/runbook.md) ·
[Technical Evidence](docs/evidence.md) ·
[Publication Evidence](docs/publication.md) ·
[Study Guide (PT-BR)](docs/estudo/README.md)

</div>

---

## Overview

Industrial IoT Platform is an educational engineering project designed to demonstrate the architecture, communication, data processing, reliability, security, and observability principles behind modern industrial monitoring systems.

The platform simulates three industrial machines that continuously publish temperature and dynamic acceleration RMS measurements through an authenticated MQTT communication pipeline.

Telemetry is validated, processed, stored in a time-series database, and presented through operational dashboards.

Operators can reproduce abnormal operating conditions, communication failures, alarm transitions, and recovery scenarios without purchasing physical hardware or subscribing to cloud services.

The project follows a local-first approach, prioritizing reproducibility, modularity, explicit communication contracts, automated verification, and documented architectural decisions.

### Problem Statement

Industrial monitoring systems must collect equipment telemetry, identify abnormal operating conditions, detect communication failures, and provide operators with meaningful operational information.

Developing and studying these systems often requires access to physical equipment, industrial infrastructure, and specialized environments.

This project provides a reproducible laboratory for exploring these engineering challenges using simulated equipment and an optional embedded firmware implementation.

### Project Scope

This platform is intended for:

- Industrial IoT education.
- Engineering experimentation.
- Industrial telemetry simulation.
- Monitoring architecture development.
- Communication failure analysis.
- Alarm lifecycle demonstrations.
- Embedded systems experimentation.
- Engineering portfolio development.

> [!IMPORTANT]
> This project observes machines; it does not control or protect them.
>
> All alarm limits are demonstrative. No ISO vibration compliance, production deployment, safety certification, or physical sensor calibration is claimed.
>
> See [Known Limitations](docs/limitations.md) for the complete scope and technical constraints.

---

## Table of Contents

- [Key Features](#key-features)
- [Engineering Objectives](#engineering-objectives)
- [Screenshots](#screenshots)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Technical Specifications](#technical-specifications)
- [Quick Start](#quick-start)
- [Demonstration Scenarios](#demonstration-scenarios)
- [Data Model and Retention](#data-model-and-retention)
- [Alarm Management](#alarm-management)
- [Firmware and Wokwi](#firmware-and-wokwi)
- [Repository Structure](#repository-structure)
- [Security](#security)
- [Reliability and Fault Tolerance](#reliability-and-fault-tolerance)
- [Observability](#observability)
- [Development and Testing](#development-and-testing)
- [Continuous Integration](#continuous-integration)
- [Performance and Validation](#performance-and-validation)
- [Engineering Decisions](#engineering-decisions)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Engineering Competencies](#engineering-competencies)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

---

## Key Features

| Feature                     | Description                                                                       |
| --------------------------- | --------------------------------------------------------------------------------- |
| Industrial simulation       | Three synthetic machines generating operational telemetry.                        |
| Embedded firmware           | ESP32 implementation targeting temperature and acceleration sensors.              |
| Telemetry streaming         | Periodic temperature and dynamic acceleration RMS measurements.                   |
| MQTT communication          | Authenticated message transport using MQTT QoS 1.                                 |
| Access control              | Broker authentication and topic-level access control lists.                       |
| Data validation             | Published JSON Schema and MQTT communication contract.                            |
| Alarm management            | Stateful alarm processing with hysteresis and consecutive-sample validation.      |
| Communication monitoring    | Last Will and Testament and independent telemetry watchdog.                       |
| Failure simulation          | Overheating, high vibration, disconnection, silent devices, and invalid messages. |
| Recovery monitoring         | Demonstration of equipment and communication recovery.                            |
| Persistent outbox           | Persistent buffering for telemetry awaiting database delivery.                    |
| Time-series storage         | InfluxDB-based telemetry persistence and retention.                               |
| Data aggregation            | One-minute minimum, mean, and maximum measurements.                               |
| Operational dashboards      | Four provisioned Grafana dashboards.                                              |
| Notifications               | Local webhook for demonstrating alarm state notifications.                        |
| Reproducible infrastructure | Containerized services orchestrated through Docker Compose.                       |
| Automated verification      | Unit, integration, firmware, and end-to-end verification workflows.               |
| Local-first operation       | No mandatory physical hardware or cloud subscription.                             |
| Technical documentation     | Runbooks, architectural decisions, security guidance, and validation evidence.    |

---

## Engineering Objectives

The project explores practical engineering challenges associated with industrial monitoring and distributed telemetry systems.

Its primary objectives are to:

- Design a modular Industrial IoT architecture with explicit component responsibilities.
- Model synthetic industrial equipment operating conditions.
- Implement authenticated telemetry communication.
- Define consistent communication contracts between simulated and embedded devices.
- Validate incoming telemetry before downstream processing.
- Detect abnormal operating conditions through stateful alarm logic.
- Apply hysteresis to reduce unstable alarm transitions.
- Detect communication failures independently of equipment measurements.
- Demonstrate failure recovery and operational state transitions.
- Implement time-series data storage and retention policies.
- Apply least-privilege access control principles.
- Establish reproducible development and execution environments.
- Support automated verification and continuous integration.
- Document architectural trade-offs and known limitations.
- Distinguish implemented functionality from experimentally validated behavior.

---

## Screenshots

The following screenshots were generated from the running local stack using synthetic overheat, vibration, and disconnect scenarios.

Capture metadata is stored alongside the images.

These screenshots are not mockups and do not represent a real industrial installation.

### Plant Overview

Provides a consolidated view of simulated equipment and operational telemetry.

![Plant Overview with synthetic machine data](docs/screenshots/plant.png)

### Alarms and Events

Displays alarm openings, severity changes, closures, and current alarm state.

![Alarm lifecycle and current state](docs/screenshots/alarms.png)

### Additional Dashboards

| Communication                                                                                        | Machine Detail                                                                            |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [![Communication Dashboard](docs/screenshots/communication.png)](docs/screenshots/communication.png) | [![Machine Detail Dashboard](docs/screenshots/machine.png)](docs/screenshots/machine.png) |
| Communication availability, watchdog events, and recovery.                                           | Device-specific operational telemetry.                                                    |

See [Publication Evidence](docs/publication.md) for additional information about the published visual evidence.

---

## System Architecture

The platform follows a layered architecture that separates telemetry generation, communication, processing, persistence, visualization, and notifications.

```mermaid
flowchart LR
    subgraph EDGE["Edge and Simulation"]
        S["Python Simulator<br/>3 Synthetic Machines"]
        E["ESP32 Firmware<br/>DS18B20 + MPU6050"]
    end

    subgraph COMM["Communication"]
        M["Mosquitto<br/>Authentication + ACL"]
    end

    subgraph PROCESS["Data Processing"]
        N["Node-RED<br/>Validation · Sequence<br/>Alarms · Watchdog"]
    end

    subgraph STORAGE["Persistence"]
        I["InfluxDB OSS 2.10.1"]
        R["Raw Telemetry<br/>30 Days"]
        A["Aggregated Telemetry<br/>365 Days"]
    end

    subgraph OBS["Visualization and Notifications"]
        G["Grafana<br/>4 Dashboards"]
        H["Local Demo Webhook"]
    end

    S -->|"MQTT QoS 1 · 2 s"| M
    E -->|"Optional Wokwi Gateway"| M
    M --> N
    N -->|"Scoped Write Token<br/>Persistent Outbox"| I
    I --> R
    I -->|"1 min min/mean/max"| A
    I -->|"Scoped Read Token"| G
    G -->|"State Notifications"| H
```

### Architectural Layers

| Layer          | Component      | Responsibility                                                       |
| -------------- | -------------- | -------------------------------------------------------------------- |
| Edge           | ESP32          | Embedded sensor acquisition and telemetry publication.               |
| Simulation     | Python         | Synthetic machine behavior and failure scenarios.                    |
| Communication  | Mosquitto      | Authenticated MQTT message transport.                                |
| Processing     | Node-RED       | Validation, sequence handling, alarms, and communication monitoring. |
| Persistence    | InfluxDB       | Time-series storage, retention, and aggregation.                     |
| Visualization  | Grafana        | Operational dashboards and alarm state visualization.                |
| Notification   | Local webhook  | Demonstration of state notifications.                                |
| Infrastructure | Docker Compose | Local service orchestration and reproducibility.                     |

### Separation of Responsibilities

Node-RED is the authoritative owner of machinery alarm state.

Grafana visualizes that state and routes notifications. It does not maintain a second implementation of the machinery alarm rules.

This separation reduces duplicated business logic and the risk of inconsistent alarm evaluation across components.

The ESP32 firmware and Python simulator share the same published:

- [MQTT Communication Contract](docs/mqtt-contract.md)
- [Telemetry JSON Schema](contracts/telemetry.schema.json)

These contracts establish a consistent interface between telemetry producers and downstream processing components.

### Telemetry Lifecycle

```mermaid
flowchart TD
    A["Generate or acquire telemetry"]
    B["Publish MQTT message"]
    C["Authenticated MQTT broker"]
    D["Validate telemetry contract"]
    E{"Valid telemetry?"}
    F["Reject invalid telemetry"]
    G["Process sequence and alarm state"]
    H["Persistent outbox and database write"]
    I["Time-series storage"]
    J["Operational dashboards"]
    K["State notifications"]

    A --> B --> C --> D --> E
    E -->|No| F
    E -->|Yes| G
    G --> H --> I --> J --> K
```

---

## Technology Stack

### Core Technologies

| Category                   | Technology          | Purpose                                |
| -------------------------- | ------------------- | -------------------------------------- |
| Embedded systems           | ESP32 / Arduino C++ | Embedded telemetry acquisition.        |
| Temperature sensing        | DS18B20             | Temperature measurements.              |
| Acceleration sensing       | MPU6050             | Dynamic acceleration measurements.     |
| Simulation                 | Python              | Synthetic industrial equipment.        |
| Messaging protocol         | MQTT                | Lightweight telemetry communication.   |
| Message broker             | Eclipse Mosquitto   | Authenticated message routing.         |
| Event processing           | Node-RED            | Validation and stateful processing.    |
| Time-series database       | InfluxDB OSS 2.10.1 | Telemetry persistence and aggregation. |
| Visualization              | Grafana             | Operational monitoring dashboards.     |
| Data contracts             | JSON Schema         | Structured telemetry validation.       |
| Infrastructure             | Docker              | Containerized execution.               |
| Orchestration              | Docker Compose      | Multi-service local infrastructure.    |
| Firmware toolchain         | PlatformIO          | Embedded development and compilation.  |
| Hardware simulation        | Wokwi               | Optional ESP32 experimentation.        |
| Automation                 | Node.js             | Bootstrap and verification scripts.    |
| Continuous integration     | GitHub Actions      | Automated verification workflows.      |
| Dependency monitoring      | Dependabot          | Dependency update monitoring.          |
| Version control            | Git                 | Source code versioning.                |
| Architecture documentation | Mermaid             | Architecture and process diagrams.     |

---

## Technical Specifications

The following values describe the documented laboratory configuration. They are not measured performance guarantees.

| Parameter                                  | Configuration                 |
| ------------------------------------------ | ----------------------------- |
| Simulated machines                         | 3                             |
| Telemetry interval                         | 2 seconds                     |
| Nominal simulator publication rate         | 1.5 telemetry messages/second |
| Communication protocol                     | MQTT                          |
| MQTT Quality of Service                    | QoS 1                         |
| Consecutive samples for metric transitions | 3                             |
| Communication watchdog                     | 10 seconds                    |
| Raw telemetry retention                    | 30 days                       |
| Aggregated telemetry retention             | 365 days                      |
| Aggregation interval                       | 1 minute                      |
| Aggregation functions                      | Minimum, mean, maximum        |
| Operational dashboards                     | 4                             |
| Acceleration RMS unit                      | g                             |
| Database                                   | InfluxDB OSS 2.10.1           |
| Infrastructure                             | Docker Compose                |
| Deployment model                           | Local laboratory              |
| Physical hardware                          | Optional                      |
| Mandatory cloud services                   | None                          |
| Recommended free RAM                       | 4 GB                          |
| Recommended free disk space                | 8 GB                          |

The nominal publication rate is derived from the configured number of machines and telemetry interval. It does not represent measured throughput or maximum system capacity.

---

## Quick Start

### Prerequisites

Install the following tools before running the platform:

- Git.
- Node.js **24.20.0**.
- Docker with a running daemon.
- Docker Compose **2.24 or later**.

Recommended available resources:

- 4 GB of free RAM.
- 8 GB of free disk space.
- Internet connectivity for the initial dependency and container image downloads.

No local Python or PlatformIO installation is required for the default containerized stack.

### 1. Clone the Repository

```sh
git clone https://github.com/tavysmikael/industrial-iot-platform.git
cd industrial-iot-platform
```

### 2. Initialize the Environment

```sh
node scripts/bootstrap.mjs
```

The bootstrap script initializes the local environment.

The `.env` generator:

- Preserves an existing environment file.
- Does not print generated credentials.
- Keeps local configuration separate from version-controlled source code.

> [!CAUTION]
> Never commit, publish, or share your private `.env` file or generated credentials.

### 3. Start the Platform

```sh
docker compose up -d --build
```

The initial build and download time depend on the host environment and internet connection.

For subsequent starts, reuse the previously built images:

```sh
docker compose up -d
```

### 4. Verify Service Status

```sh
docker compose ps
```

Check the Node-RED health endpoint:

```sh
curl -f http://127.0.0.1:1880/healthz
```

If a service is still initializing, wait for startup to complete and repeat the verification.

### 5. Access Grafana

Open:

**<http://127.0.0.1:3000>**

Authenticate using:

| Field    | Value                                                  |
| -------- | ------------------------------------------------------ |
| Username | `admin`                                                |
| Password | `GRAFANA_ADMIN_PASSWORD` from your private `.env` file |

Navigate to:

```text
Dashboards
└── Industrial IoT
    └── Plant Overview
```

Synthetic telemetry arrives every two seconds after successful startup.

### Local Service Endpoints

All exposed ports bind to localhost.

| Endpoint         | Service   | Purpose                                              |
| ---------------- | --------- | ---------------------------------------------------- |
| `127.0.0.1:1883` | Mosquitto | Authenticated MQTT communication.                    |
| `127.0.0.1:1880` | Node-RED  | Authenticated, read-only editor and health endpoint. |
| `127.0.0.1:8086` | InfluxDB  | Database operator API and interface.                 |
| `127.0.0.1:3000` | Grafana   | Authenticated monitoring dashboards.                 |

### Inspect Service Logs

```sh
docker compose logs --tail=100
```

Follow service logs:

```sh
docker compose logs -f
```

### Stop the Platform

```sh
docker compose down
```

Do not remove persistent volumes unless you intentionally want to delete stored laboratory data.

See the [Operational Runbook](docs/runbook.md) for persistence, troubleshooting, and recovery procedures.

---

## Demonstration Scenarios

The Python simulator supports controlled operating conditions and communication failure scenarios.

These scenarios allow operators to explore alarm behavior without physical industrial equipment.

### Available Scenarios

| Scenario         | Behavior                                      | Demonstration Objective          |
| ---------------- | --------------------------------------------- | -------------------------------- |
| `normal`         | Normal synthetic operation.                   | Baseline telemetry and recovery. |
| `overheat`       | Elevated synthetic temperature.               | Temperature alarm transitions.   |
| `high-vibration` | Elevated synthetic acceleration RMS.          | Acceleration alarm transitions.  |
| `disconnect`     | Simulated device disconnection.               | Communication loss detection.    |
| `silent`         | MQTT remains connected while telemetry stops. | Independent watchdog detection.  |
| `invalid`        | Invalid telemetry generation.                 | Schema validation and rejection. |

### Temperature Alarm

```sh
docker compose exec simulator python -m simulator.control overheat machine-01
```

Observe the temperature measurements and alarm state in Grafana.

### High Acceleration Alarm

```sh
docker compose exec simulator python -m simulator.control high-vibration machine-02
```

Observe the dynamic acceleration RMS measurements and corresponding alarm state.

### Communication Loss

```sh
docker compose exec simulator python -m simulator.control disconnect machine-03
```

Open the Communication dashboard to observe communication loss detection.

### Silent Device

```sh
docker compose exec simulator python -m simulator.control silent machine-03
```

This scenario keeps the MQTT connection open while stopping telemetry publication.

It demonstrates why connection status alone is insufficient to establish device availability.

The independent watchdog detects missing telemetry after the configured timeout.

### Invalid Telemetry

```sh
docker compose exec simulator python -m simulator.control invalid machine-01
```

This scenario demonstrates the handling of telemetry that does not satisfy the published communication contract.

### Restore Normal Operation

Restore a specific machine:

```sh
docker compose exec simulator python -m simulator.control normal machine-01
```

Restore all machines:

```sh
docker compose exec simulator python -m simulator.control normal all
```

### Expected Observation Timing

Allow approximately 6–8 seconds for three consecutive samples before expecting a metric alarm transition.

Grafana notification evaluation can introduce up to 10 additional seconds before a Node-RED state transition is reflected through the notification evaluation path.

These timings describe the documented demonstration behavior, not deterministic real-time guarantees.

Reset all machines to `normal` after completing a demonstration.

---

## Data Model and Retention

InfluxDB provides time-series persistence for the industrial telemetry pipeline.

The laboratory distinguishes raw measurements from aggregated historical measurements.

| Data Category        | Resolution                 | Retention |
| -------------------- | -------------------------- | --------- |
| Raw telemetry        | Incoming sample resolution | 30 days   |
| Aggregated telemetry | 1 minute                   | 365 days  |

The aggregation strategy preserves:

- Minimum values.
- Mean values.
- Maximum values.

This approach illustrates the trade-off between detailed operational analysis, historical visibility, and storage consumption.

### Telemetry Contract

Telemetry producers share a published communication contract that defines the expected message structure and semantics.

The contract is documented in:

- [MQTT Communication Contract](docs/mqtt-contract.md)
- [Telemetry JSON Schema](contracts/telemetry.schema.json)
- [Data Model and Retention](docs/data-model.md)

Changes to telemetry structure should be evaluated against both the simulator and embedded firmware implementations.

---

## Alarm Management

Node-RED maintains the authoritative machinery alarm state.

The alarm processing architecture demonstrates:

- Stateful alarm evaluation.
- Consecutive-sample validation.
- Hysteresis.
- Alarm openings.
- Severity changes.
- Alarm closures.
- Communication loss detection.
- Recovery monitoring.

### Hysteresis

Hysteresis separates alarm activation and recovery conditions to reduce unstable transitions when measurements fluctuate near a threshold.

Without hysteresis, small measurement variations around an alarm boundary can cause repeated alarm openings and closures.

The laboratory uses demonstrative alarm limits and consecutive-sample validation to explore this engineering problem.

### Communication Monitoring

The platform uses complementary communication monitoring mechanisms:

| Mechanism                    | Purpose                                                       |
| ---------------------------- | ------------------------------------------------------------- |
| MQTT Last Will and Testament | Detect relevant unexpected MQTT connection losses.            |
| Telemetry watchdog           | Detect missing telemetry independently of connection status.  |
| Recovery monitoring          | Demonstrate the return of communication and operational data. |

### Alarm Ownership

Node-RED owns machinery alarm state.

Grafana consumes and visualizes this state and routes notifications without independently reimplementing machinery alarm rules.

> [!WARNING]
> These alarms are educational monitoring mechanisms. They must not be used as safety interlocks, emergency shutdown systems, or machinery protection functions.

---

## Firmware and Wokwi

The optional [PlatformIO firmware project](firmware/platformio.ini) targets ESP32 using the Arduino framework.

### Target Hardware

| Component  | Responsibility                                 |
| ---------- | ---------------------------------------------- |
| ESP32      | Embedded processing and network communication. |
| DS18B20    | Temperature acquisition.                       |
| MPU6050    | Acceleration acquisition.                      |
| Status LED | Local status indication.                       |

### Firmware Characteristics

The firmware design includes:

- Nonblocking sensor scheduling.
- Asynchronous temperature conversion.
- Separate MQTT communication task.
- Exponential reconnection backoff.
- Watchdog mechanisms.
- NTP-based time synchronization.
- MQTT QoS 1 publication through the 256dpi/MQTT library.
- Per-axis window mean removal for gravity/DC component reduction.
- Dynamic acceleration RMS measurements expressed in g.

### Hardware Simulation

The default Python simulator operates independently of Wokwi and does not require physical components.

Wokwi provides an optional environment for embedded firmware experimentation.

Its public gateway cannot directly access services bound to the host's localhost interface.

The [Wokwi Gateway Instructions](docs/runbook.md#wokwi) describe:

- The optional free inbound-only public MQTT bridge.
- Random topic prefixes for synthetic telemetry.
- The paid Private IoT Gateway alternative.
- Networking and credential-handling considerations.

No paid Wokwi account is required or created by the default platform.

> [!CAUTION]
> Never upload private firmware credentials to a public Wokwi project.
>
> Public MQTT bridge experiments must use synthetic data and follow the documented security constraints.

### Physical Validation

Physical sensor calibration and real equipment validation remain outside the currently established validation scope.

Dynamic acceleration RMS measurements must not be interpreted as certified machinery vibration measurements.

---

## Repository Structure

The following simplified structure presents the principal paths referenced throughout the project documentation.

It is not an exhaustive filesystem listing.

```text
industrial-iot-platform/
│
├── contracts/
│   └── telemetry.schema.json
│
├── firmware/
│   └── platformio.ini
│
├── scripts/
│   └── bootstrap.mjs
│
├── tests/
│   ├── e2e.mjs
│   └── integration.mjs
│
├── docs/
│   ├── adr/
│   │   └── 0001-influxdb-2.md
│   │
│   ├── estudo/
│   │   └── README.md
│   │
│   ├── screenshots/
│   │   ├── plant.png
│   │   ├── alarms.png
│   │   ├── communication.png
│   │   └── machine.png
│   │
│   ├── data-model.md
│   ├── evidence.md
│   ├── limitations.md
│   ├── mqtt-contract.md
│   ├── publication.md
│   ├── runbook.md
│   ├── security.md
│   └── PLAN.md
│
├── CONTRIBUTING.md
├── SECURITY.md
├── README.md
└── README.pt-BR.md
```

### Directory Responsibilities

| Path                | Responsibility                                           |
| ------------------- | -------------------------------------------------------- |
| `contracts/`        | Shared communication and telemetry validation contracts. |
| `firmware/`         | Embedded firmware project and build configuration.       |
| `scripts/`          | Environment initialization and automation scripts.       |
| `tests/`            | Integration and end-to-end verification.                 |
| `docs/`             | Technical and operational documentation.                 |
| `docs/adr/`         | Architecture Decision Records.                           |
| `docs/estudo/`      | Portuguese educational study material.                   |
| `docs/screenshots/` | Visual evidence captured from the running laboratory.    |

---

## Security

The project applies security-oriented engineering practices appropriate to its local educational scope.

### Security Controls

| Control                           | Purpose                                                     |
| --------------------------------- | ----------------------------------------------------------- |
| MQTT authentication               | Restrict broker access to authenticated clients.            |
| MQTT ACLs                         | Restrict access to authorized MQTT topics.                  |
| Localhost port binding            | Reduce unintended network exposure.                         |
| Scoped database write token       | Limit ingestion component database permissions.             |
| Scoped database read token        | Limit visualization component database permissions.         |
| Private environment configuration | Keep local credentials outside published source code.       |
| Authenticated Node-RED editor     | Restrict editor access.                                     |
| Read-only Node-RED editor         | Reduce unintended editor modifications.                     |
| Grafana authentication            | Restrict dashboard access.                                  |
| Read-only CI permissions          | Limit workflow permissions.                                 |
| Secret-history verification       | Detect potential credential exposure in repository history. |
| Dependency monitoring             | Support dependency maintenance through Dependabot.          |

### Security Principles

The architecture is designed around:

- Least privilege.
- Separation of responsibilities.
- Restricted network exposure.
- Explicit access control.
- Credential isolation.
- Controlled configuration management.

### Transport Security

Authentication and access control do not automatically provide encrypted transport.

The default local laboratory must not be interpreted as a hardened production deployment.

TLS enablement and related configuration are documented in the [Security Guide](docs/security.md).

Mutual TLS validation remains a roadmap item.

### Vulnerability Reporting

Please follow the procedures described in [SECURITY.md](SECURITY.md).

Do not publish credentials, sensitive configuration, or exploitable security details through public issue reports.

---

## Reliability and Fault Tolerance

The laboratory explores reliability mechanisms commonly relevant to distributed telemetry systems.

| Mechanism                     | Engineering Purpose                                 |
| ----------------------------- | --------------------------------------------------- |
| MQTT QoS 1                    | At-least-once delivery at the MQTT protocol level.  |
| Sequence handling             | Support telemetry ordering and consistency checks.  |
| Persistent outbox             | Buffer telemetry awaiting downstream persistence.   |
| Exponential backoff           | Reduce aggressive reconnection attempts.            |
| Watchdog                      | Detect missing telemetry.                           |
| Last Will and Testament       | Support unexpected connection loss detection.       |
| Hysteresis                    | Reduce unstable alarm transitions.                  |
| Consecutive-sample validation | Reduce transitions caused by isolated measurements. |
| Data retention                | Manage the telemetry storage lifecycle.             |
| Health endpoint               | Provide an operational service health check.        |

### Delivery Semantics

MQTT QoS 1 provides at-least-once delivery and may produce duplicate messages.

It does not independently guarantee exactly-once processing, transactional persistence, or end-to-end delivery across the complete ingestion pipeline.

Sequence handling, duplicate processing behavior, device restarts, and downstream persistence must be considered separately.

A versioned boot/session identifier and durable MQTT acknowledgements with transactional ingestion remain roadmap items.

### Failure Recovery

Recovery scenarios should be evaluated against the documented acceptance criteria and executed verification evidence.

The existence of a recovery mechanism does not independently establish its behavior under every failure condition.

See:

- [Operational Runbook](docs/runbook.md)
- [Technical Evidence](docs/evidence.md)
- [Known Limitations](docs/limitations.md)

---

## Observability

The platform provides operational visibility through Grafana dashboards, telemetry storage, alarm state, communication monitoring, and service logs.

### Available Dashboards

| Dashboard         | Responsibility                                     |
| ----------------- | -------------------------------------------------- |
| Plant Overview    | Consolidated equipment and telemetry visibility.   |
| Alarms and Events | Alarm lifecycle and current state.                 |
| Communication     | Communication loss, watchdog events, and recovery. |
| Machine Detail    | Device-specific telemetry analysis.                |

### Operational Inspection

Inspect container status:

```sh
docker compose ps
```

Inspect recent logs:

```sh
docker compose logs --tail=100
```

Verify the Node-RED health endpoint:

```sh
curl -f http://127.0.0.1:1880/healthz
```

### Notifications

Grafana routes alarm state notifications to a local demonstration webhook.

External notification contacts require separate operator configuration and verification.

The local notification mechanism does not establish successful delivery through external email, messaging, or incident management services.

---

## Development and Testing

The project includes automated verification mechanisms for its software, firmware, communication contracts, and integrated laboratory behavior.

### Install Development Dependencies

```sh
npm ci
```

### Run Automated Tests

```sh
npm test
```

### Run End-to-End Verification

With the laboratory stack running:

```sh
node tests/e2e.mjs
```

### Run Integration Verification

```sh
node tests/integration.mjs --restart
```

The restart-enabled integration command may restart laboratory services.

Run it only in an appropriate development or testing environment.

### Verification Strategy

| Verification Category       | Objective                                                      |
| --------------------------- | -------------------------------------------------------------- |
| Unit testing                | Verify isolated software behavior.                             |
| Contract validation         | Verify telemetry structure and validation rules.               |
| Integration testing         | Evaluate interactions between system components.               |
| End-to-end testing          | Evaluate behavior across the complete telemetry pipeline.      |
| Firmware compilation        | Verify embedded firmware build compatibility.                  |
| Restart verification        | Evaluate behavior during documented service restart scenarios. |
| Linting and formatting      | Maintain source code consistency.                              |
| Secret-history verification | Identify potential credential exposure.                        |

The [Operational Runbook](docs/runbook.md#tests) documents Python tests, linting, formatting, pre-commit procedures, and firmware compilation.

### Acceptance Criteria

The following criteria describe important verification objectives for the laboratory.

They must not be interpreted as independently verified results without corresponding evidence.

- The default stack starts using the documented bootstrap procedure.
- Synthetic machines publish telemetry through authenticated MQTT.
- Valid telemetry reaches the time-series database.
- Invalid telemetry is rejected according to the published contract.
- Operational dashboards display synthetic machine measurements.
- Abnormal measurements produce the documented alarm transitions.
- Communication loss and silent-device scenarios are detected.
- Normal operation can be restored after demonstration scenarios.
- Restart behavior matches documented persistence guarantees.
- Credentials are not exposed through version-controlled configuration.
- The embedded firmware compiles using its documented toolchain.

Executed results and acceptance status are recorded in [Technical Evidence](docs/evidence.md).

---

## Continuous Integration

GitHub Actions workflows define separate verification jobs for:

- Linting and unit testing.
- Firmware compilation.
- End-to-end verification.
- Secret-history verification.

Workflow permissions are configured according to the documented read-only access policy.

Dependencies are fixed and monitored through Dependabot.

### Workflow Status

Actual workflow execution results can be inspected in the repository's [GitHub Actions](https://github.com/tavysmikael/industrial-iot-platform/actions) page.

> [!NOTE]
> A configured workflow is not proof of a successful remote execution.
>
> Verification results must be supported by actual workflow runs and the corresponding [Technical Evidence](docs/evidence.md).

---

## Performance and Validation

Performance claims must be supported by reproducible measurements.

The current laboratory configuration establishes nominal operating parameters, but these parameters do not establish maximum throughput, deterministic latency, or production scalability.

### Configured Operating Parameters

| Parameter                       | Value               |
| ------------------------------- | ------------------- |
| Simulated devices               | 3                   |
| Publication interval per device | 2 seconds           |
| Nominal publication rate        | 1.5 messages/second |
| Watchdog timeout                | 10 seconds          |
| Aggregation interval            | 1 minute            |

### Benchmarking Objectives

The following measurements are proposed for future controlled performance validation.

| Metric                       | Measurement Objective                                              |
| ---------------------------- | ------------------------------------------------------------------ |
| End-to-end latency           | Time from telemetry generation to database persistence.            |
| Dashboard visibility latency | Time from telemetry generation to dashboard availability.          |
| Throughput                   | Sustained telemetry processing capacity.                           |
| CPU utilization              | Processing resource consumption under controlled workloads.        |
| Memory utilization           | Runtime memory consumption per service.                            |
| Storage growth               | Database growth under documented telemetry workloads.              |
| Recovery time                | Time required to restore operation after controlled failures.      |
| Message loss                 | Difference between generated and successfully persisted telemetry. |
| Duplicate processing         | Behavior under repeated MQTT delivery.                             |
| Outbox recovery              | Delivery behavior after downstream database unavailability.        |

Future benchmark reports should document:

- Host hardware and operating system.
- Container and dependency versions.
- Workload configuration.
- Number of simulated devices.
- Test duration.
- Measurement methodology.
- Observed results and variability.
- Known experimental limitations.

No unmeasured benchmark values are presented as established results.

---

## Engineering Decisions

Architectural decisions are documented to explain important technology choices, constraints, and trade-offs.

### Design Principles

| Principle                  | Architectural Application                                                   |
| -------------------------- | --------------------------------------------------------------------------- |
| Modularity                 | Separate simulation, communication, processing, storage, and visualization. |
| Single responsibility      | Assign explicit responsibilities to system components.                      |
| Contract-based integration | Share telemetry contracts across producers and consumers.                   |
| Local-first operation      | Avoid mandatory external infrastructure.                                    |
| Reproducibility            | Provide containerized execution and documented setup procedures.            |
| Least privilege            | Restrict component access according to operational responsibilities.        |
| Evidence-based validation  | Distinguish executed verification from planned work.                        |
| Explicit limitations       | Document the boundaries of technical and experimental claims.               |

### Architecture Decision Records

Architecture Decision Records (ADRs) document significant technical decisions and their context.

| ADR                                     | Decision                          |
| --------------------------------------- | --------------------------------- |
| [ADR-0001](docs/adr/0001-influxdb-2.md) | InfluxDB 2 architecture decision. |

Additional architectural decisions should be documented as the platform evolves.

---

## Known Limitations

This project is an educational industrial monitoring laboratory.

Its limitations include:

- Default machine telemetry is synthetic.
- Physical sensor calibration is not established.
- Real industrial equipment validation is not established.
- Alarm thresholds are demonstrative.
- No ISO vibration compliance is claimed.
- No machinery safety certification is claimed.
- No deterministic hard real-time guarantee is established.
- MQTT QoS 1 does not guarantee exactly-once processing.
- End-to-end transactional ingestion remains a future improvement.
- Production deployment and scalability are not established.
- Physical sensor and Wokwi networking validation remain roadmap items.
- Backup restoration and mutual TLS require additional validation.
- External notification delivery requires separate configuration and verification.

This platform must not be used as a substitute for certified industrial protection systems, safety controllers, or professional machinery condition-monitoring equipment.

See the complete [Known Limitations](docs/limitations.md) document.

---

## Roadmap

Future development prioritizes engineering validation, reliability, security, and measurable system behavior rather than unnecessary technology expansion.

The following items represent planned or proposed work, not completed functionality.

### Phase 1 — Validation and Reproducibility

- [ ] Validate the quick-start procedure in a clean environment.
- [ ] Record successful remote CI execution evidence.
- [ ] Expand reproducible acceptance test evidence.
- [ ] Establish controlled performance benchmark methodology.
- [ ] Document resource consumption and telemetry processing latency.

### Phase 2 — Communication and Reliability

- [ ] Introduce a versioned boot/session identifier.
- [ ] Expand duplicate-message verification.
- [ ] Evaluate sequence behavior after device restarts.
- [ ] Implement durable MQTT acknowledgements with transactional ingestion.
- [ ] Expand downstream database failure and outbox recovery verification.
- [ ] Validate backup and restoration procedures.

### Phase 3 — Security

- [ ] Expand TLS configuration verification.
- [ ] Validate mutual TLS authentication.
- [ ] Expand security regression verification.
- [ ] Review network isolation and production-hardening requirements.

### Phase 4 — Embedded Systems Validation

- [ ] Validate optional Wokwi networking.
- [ ] Validate physical ESP32 operation.
- [ ] Evaluate physical temperature sensor behavior.
- [ ] Validate physical acceleration acquisition.
- [ ] Evaluate sensor calibration and measurement uncertainty.
- [ ] Validate calibrated vibration data before making condition-monitoring claims.

### Phase 5 — Performance and Scalability

- [ ] Establish controlled multi-device workloads.
- [ ] Measure sustained telemetry throughput.
- [ ] Measure end-to-end latency.
- [ ] Measure CPU and memory consumption.
- [ ] Evaluate storage growth.
- [ ] Measure recovery behavior under controlled failure scenarios.

### Phase 6 — Operational Improvements

- [ ] Evaluate external notification integrations.
- [ ] Verify external notification delivery.
- [ ] Expand operational troubleshooting documentation.
- [ ] Evaluate additional observability requirements.

Physical hardware validation is optional for the educational software laboratory and may require equipment that is not currently available.

See the [Delivery Plan](docs/PLAN.md) for the maintained project plan.

---

## Engineering Competencies

This project explores practical concepts across multiple engineering disciplines.

| Discipline              | Concepts                                                               |
| ----------------------- | ---------------------------------------------------------------------- |
| Computer Engineering    | Hardware/software integration and distributed systems.                 |
| Industrial Automation   | Telemetry, alarm management, and operational monitoring.               |
| Industrial IoT          | Device communication and edge-to-dashboard architecture.               |
| Embedded Systems        | Sensor acquisition, firmware scheduling, and watchdogs.                |
| Instrumentation         | Temperature, acceleration RMS, and measurement limitations.            |
| Computer Networks       | MQTT, authenticated communication, and connectivity monitoring.        |
| Distributed Systems     | Delivery semantics, failure handling, and state consistency.           |
| Data Engineering        | Time-series storage, aggregation, and retention.                       |
| Cybersecurity           | Authentication, authorization, and least privilege.                    |
| DevOps                  | Containers, reproducible environments, and continuous integration.     |
| Software Engineering    | Modularity, communication contracts, and automated testing.            |
| Reliability Engineering | Failure detection, recovery, and operational verification.             |
| Systems Engineering     | Architectural decisions, requirements, and component responsibilities. |
| Technical Documentation | Runbooks, ADRs, limitations, and validation evidence.                  |

The project is maintained as an educational engineering portfolio, emphasizing technical understanding, reproducibility, and transparent validation.

---

## Documentation

Additional documentation is available in the `docs/` directory.

| Document                                                    | Description                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------- |
| [Operational Runbook](docs/runbook.md)                      | Setup, operations, troubleshooting, persistence, and testing. |
| [MQTT Communication Contract](docs/mqtt-contract.md)        | Telemetry communication interface.                            |
| [Telemetry JSON Schema](contracts/telemetry.schema.json)    | Structured telemetry validation contract.                     |
| [Data Model](docs/data-model.md)                            | Time-series data structure and retention.                     |
| [Security Guide](docs/security.md)                          | Credentials, access control, and TLS guidance.                |
| [Architecture Decision Record](docs/adr/0001-influxdb-2.md) | Documented database architecture decision.                    |
| [Technical Evidence](docs/evidence.md)                      | Executed verification and acceptance status.                  |
| [Publication Evidence](docs/publication.md)                 | Published project evidence and supporting information.        |
| [Known Limitations](docs/limitations.md)                    | Technical and experimental constraints.                       |
| [Delivery Plan](docs/PLAN.md)                               | Project planning and delivery activities.                     |
| [Study Guide — PT-BR](docs/estudo/README.md)                | Educational material in Brazilian Portuguese.                 |
| [Portuguese README](README.pt-BR.md)                        | Brazilian Portuguese project documentation.                   |
| [Contributing Guide](CONTRIBUTING.md)                       | Contribution procedures.                                      |
| [Security Reporting](SECURITY.md)                           | Security vulnerability reporting procedures.                  |

---

## Contributing

Contributions, technical discussions, and reproducible issue reports are welcome.

Before contributing, review the [Contributing Guide](CONTRIBUTING.md).

Recommended contribution workflow:

1. Review the relevant project documentation.
2. Create or identify an issue describing the proposed change.
3. Fork the repository when appropriate.
4. Create a focused development branch.
5. Implement the change.
6. Add or update relevant automated tests.
7. Update affected communication contracts and documentation.
8. Execute the applicable verification procedures.
9. Submit a pull request with a clear technical description.
10. Include reproducible evidence when introducing behavioral or performance claims.

Contributions should preserve the project's architectural boundaries, security constraints, and reproducibility objectives.

Do not introduce credentials, sensitive configuration, or unsupported technical claims into the repository.

---

## License

This project is distributed under the **MIT License**.

Third-party dependencies and external tools remain subject to their respective licenses.

---

<div align="center">

### Industrial IoT Platform

Computer Engineering · Industrial IoT · Embedded Systems · Automation · Distributed Systems

An educational engineering laboratory focused on reproducibility, reliability, security, and evidence-based validation.

</div>
