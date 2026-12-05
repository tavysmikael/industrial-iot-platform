# Validation evidence and delivery status

This section preserves the initial **2026-12-02** local validation report from
macOS ARM64 with Docker Desktop. Its publication-pending entries describe that
date, not the current repository status. Publication resumed on **2026-12-05**
using the existing Git credential in memory. See the
[publication report](publication.md) for PRs, remote CI and release evidence.

## Acceptance criteria

| Criterion                                                | Executed command / observation                                                                                                                                      | Status                                                                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Clean start, data within 10 minutes excluding downloads  | `node scripts/rehearse.mjs`: fresh tracked-source export, new `.env`, new volumes, Compose build/start and real E2E passed in **55,939 ms** with images cached      | Local clean-source rehearsal passed; remote clone pending publication                                  |
| Temperature/vibration open and close, visible in Grafana | `node tests/e2e.mjs`: both alarm openings and closures stored; `PLAYWRIGHT_BROWSERS_PATH=.local/browsers node scripts/capture.mjs`: four actual dashboards rendered | Passed locally; see real screenshots                                                                   |
| Communication alert within 15 seconds                    | Final E2E: watchdog visible in Influx after **10,565 ms** from last PUBACK; abrupt-close LWT after **272 ms**                                                       | Passed for this run; not a real-time guarantee during infrastructure failure                           |
| History persists across restart                          | `node tests/integration.mjs --restart`: historical count over an identical fixed interval unchanged after broker/Node-RED/Influx restart                            | Passed locally                                                                                         |
| Firmware builds and main CI green                        | `PLATFORMIO_CORE_DIR="$PWD/.local/platformio" .venv/bin/pio run -d firmware`: **SUCCESS**; `.venv/bin/pio check -d firmware --fail-on-defect high`: passed          | Build/static analysis passed; remote main CI pending                                                   |
| No credentials in repository/history                     | `node scripts/secret-guard.mjs`: no generated credentials in proposed tracked files; `node scripts/scan-secrets.mjs`: Gitleaks **no leaks found**                   | Proposed snapshot passed; no commits/pushes yet; remote history scan pending authenticated publication |

Measured times describe observed runs on this host. They are not fabricated
service-level guarantees. The clean-source export is explicitly not called a
remote clone: it exercises the same tracked files but uses locally cached image
downloads and the developer's installed test dependencies.

## Additional executed checks

- `npm test`: **14/14 passed**, including schema failures, UTC/skew, independent
  alarm lifecycles, consecutive samples, hysteresis, severity change, gaps,
  duplicates, reboot, out-of-order data, LWT, watchdog and reducer immutability.
- `.venv/bin/python -m pytest -q`: **12/12 passed** on local Python 3.9.6.
  Containerized simulator ran under the pinned Python 3.12.11 image.
- `npm run lint`: ESLint recommended rules, Prettier and Markdownlint passed.
- Ruff lint/format, yamllint and clang-format 18 passed. All nine local
  pre-commit hooks passed on the proposed tracked files.
- Cppcheck 2.11 passed after a narrowly scoped parser exception for
  `ArduinoJson/Polyfills/preprocessor.hpp`. ArduinoJson's macro expansion fails
  in that static analyzer; the actual ESP32 compiler still compiles the header.
  Two warnings in upstream OneWire macro directives remain; build exits zero.
- Firmware's final observed build: RAM **46,924 / 327,680 bytes (14.3%)**;
  flash **809,741 / 1,310,720 bytes (61.8%)**. These are compiler reports, not
  measured runtime resource usage or performance benchmarks.
- `docker compose config --quiet` and Compose startup/healthchecks passed.
- Integration rejected anonymous MQTT and a firmware user attempting to publish
  as a simulator machine. Write-only Influx token could not read raw; read-only
  token could not write. Influx may return 404 to conceal an unauthorized bucket.
- Grafana API verified all four provisioned dashboards, a healthy Flux datasource
  and three notification rules reading Node-RED alarm state. The local webhook
  reported actual receipts; capture metadata records a per-run receipt count.
- InfluxDB retention configuration verified: raw 30d, aggregate 365d. The actual
  Flux task ran successfully and stored all three statistics. Waiting 30/365 days
  for physical retention enforcement was not performed.
- `node tests/public-bridge.mjs`: a fabricated host MQTT sample traversed
  `test.mosquitto.org` → inbound bridge → authenticated local broker → Node-RED
  → InfluxDB. This validates the bridge path, **not** a Wokwi ESP32 simulation.
  Only synthetic values and a random public namespace left the host.
- `npm audit --omit=dev`: **0 vulnerabilities** in the checked production npm
  dependency set. This does not claim an exhaustive container/firmware audit.
- `.env` remained ignored, mode 0600; local firmware credentials were not
  committed. Screenshots show synthetic data only.

## Evidence files

Real screenshots: [plant](screenshots/plant.png), [alarms](screenshots/alarms.png),
[communication](screenshots/communication.png), [machine](screenshots/machine.png).
[Capture metadata](screenshots/capture.json) identifies the source and scenarios.
The generated [runtime results](evidence-results.json) contain only successful
test outputs, copied from the local ignored test-results directory. Earlier
failures were investigated and corrected; they were not reported as passes.

## Initial publication blocker and handoff (2026-12-02)

`gh auth status` repeatedly reported no authenticated GitHub hosts. The remote
responded successfully to `git ls-remote --symref` with no refs. Local inspection
found an empty project folder and no pre-existing files to replace. Git was
initialized locally and new source staged for review; there are no local commits
yet so the issue/branch/PR sequence can be created after authentication. Remote
metadata/license/default-branch inspection could not be completed through `gh`.

The user must complete `gh auth login --hostname github.com --git-protocol https
--web` and `gh auth setup-git` privately. Then:

1. Recheck remote refs/metadata and preserve any newly existing content.
2. Create the seven milestone issues from [the plan](PLAN.md).
3. Split the reviewed source into small Conventional Commits and short branches
   per issue; push, open PRs, run/review CI, and merge only green deliveries.
4. Run a remote clean-clone rehearsal and Gitleaks over actual published history.
5. Configure description/topics/main protection if permissions allow.
6. Only after the acceptance gates, update changelog, tag `v1.0.0` and publish
   an honest release with the actual PR and evidence links.

Not validated: physical ESP32/sensors, Wokwi simulation, paid Private Gateway,
TLS/mTLS, external notifications, backup restoration, long-duration retention,
multi-host availability, Windows or x86 parity. See [limitations](limitations.md).

## Decisions and next steps

The [ADRs](adr/0001-influxdb-2.md) explain InfluxDB 2 versus 3 Core, the single
alarm authority and delivery limitations, and the firmware/gateway choices.
Priority after publication: boot/session ID in a versioned contract, transactional
ingestion with durable acknowledgements, calibrated hardware tests and restore
drills. Educational material includes each layer, the automation pyramid,
15 interview questions with answers and 5 progressive exercises in Portuguese.
