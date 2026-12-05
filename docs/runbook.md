# Runbook

## Start and observe

Prerequisites: Git, Node 24.20.0 (22.16+ also supports the tooling), Docker Engine
with Compose v2.24+ or Docker Desktop. The verified versions are in
[evidence](evidence.md). Allow roughly 4 GB free RAM, 8 GB free disk and internet
for initial pulls. The runtime needs no cloud account, Wokwi or PlatformIO.

```sh
node scripts/bootstrap.mjs
docker compose up -d --build
docker compose ps
curl -f http://127.0.0.1:1880/healthz
```

Grafana: <http://127.0.0.1:3000>, login `admin`, password from the private `.env`
key `GRAFANA_ADMIN_PASSWORD`. Open Dashboards → Industrial IoT → Plant Overview.
Read `.env` in your editor; do not paste it into chat, issues, logs or screenshots.
Node-RED editor uses `admin` and `NODE_RED_ADMIN_PASSWORD`, with read-only access.
Do not commit credentials or build a firmware release with private credentials.

`docker compose up -d` is sufficient once images are built. Compose dependencies
wait for MQTT/Influx health and successful bootstrap before starting Node-RED;
the simulator starts after Node-RED is ready. First telemetry arrives every 2 s.
Notifications evaluate state every 10 s; they can lag behind the Node-RED event.

## Demonstrate

```sh
docker compose exec simulator python -m simulator.control overheat machine-01
docker compose exec simulator python -m simulator.control high-vibration machine-02
docker compose exec simulator python -m simulator.control normal all
docker compose exec simulator python -m simulator.control disconnect machine-03
docker compose exec simulator python -m simulator.control normal machine-03
docker compose exec simulator python -m simulator.control silent machine-03
docker compose exec simulator python -m simulator.control normal machine-03
docker compose exec simulator python -m simulator.control invalid machine-01
docker compose exec simulator python -m simulator.control normal machine-01
```

Leave each metric scenario active for at least 6–8 seconds (3 accepted samples).
Observe Alarms and Events for open/change/close, Communication for offline/age
and Plant Overview for trends. `disconnect` closes TCP without DISCONNECT;
`silent` keeps MQTT alive but stops telemetry. Scenarios persist in the control
volume until changed. An invalid scenario intentionally produces quarantined
messages and eventually a watchdog alarm; reset it afterward.

## Tests

```sh
npm ci
npm test
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.lock
.venv/bin/python -m pytest -q
npm run lint
.venv/bin/ruff check simulator influxdb tests
.venv/bin/ruff format --check simulator influxdb tests
.venv/bin/yamllint .
node tests/e2e.mjs
node tests/integration.mjs
PLATFORMIO_CORE_DIR="$PWD/.local/platformio" .venv/bin/pio run -d firmware
node scripts/check-firmware.mjs
.venv/bin/pre-commit install
```

Use Node and Python versions pinned by CI for exact tool reproduction. On
Windows use the venv's `Scripts` directory. E2E uses its own registered device
and test MQTT identity, plus the local operator Influx token only to verify
results. It creates real synthetic events in the lab. Integration optionally
restarts containers to verify persistence; inspect its arguments first.

## Restart, persistence and backups

```sh
docker compose restart
docker compose ps
docker compose stop
docker compose up -d
```

Named volumes persist readings, alarm state/outbox, broker retained messages,
tokens, scenarios and Grafana state. Never use `down -v` when keeping history.
Back up the InfluxDB database using its documented backup CLI and encrypted
operator credentials; back up Node-RED state and auth/token volumes during a
stopped, consistent maintenance window. Store `.env` in an encrypted backup,
separately from public source. A backup is not proven until a restore is tested.

## Troubleshooting

| Symptom                                      | Check / action                                                                                        |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Docker socket missing                        | Start Docker Desktop; run `docker info`                                                               |
| Compose says variable required               | Run bootstrap from repository root; keep the original `.env` for existing volumes                     |
| Port already used                            | Identify the listener; use a local Compose override to change the host port and adapt tests           |
| Node-RED unhealthy                           | Check `docker compose logs --tail 50 node-red`; check Influx and MQTT health; never print credentials |
| Grafana NoData                               | Check UTC clocks, machine variable, time range, simulator scenario and datasource health              |
| No communication alarm for unused ESP32      | Watchdog monitors devices after first observation; it does not invent installed equipment             |
| Invalid payloads                             | Contract/schema/ACL/device registry/time skew; rejection metadata goes to quarantine                  |
| Task unchanged after editing Flux            | Bootstrap preserves existing task; use operator API to update it after review                         |
| Large outbox / Influx down                   | Restore Influx before 50,000-point cap; health reports queue depth; ingress can be lost at the cap    |
| Host ports disappear after changing networks | Recreate containers with `docker compose up -d --force-recreate`; volumes are preserved               |
| Credential changes do not apply              | Persistent users are not rotated by editing `.env`; follow security rotation procedure                |
| Reboot not recognized                        | Check newer NTP timestamp and decreasing uptime; v1 cannot disambiguate every short reboot            |

## Truncated gateway state

On 2026-12-05, the published clean clone and its E2E passed, but restoring the
older local deployment exposed a zero-byte `/data/iiot-state.json`. Node-RED
refused to construct the gateway (`Unexpected end of JSON input`), so health
returned 404 and dependent services stayed stopped. The cause was not proven.

Preserve the file and check a validated backup before deciding how to recover.
Never automatically discard an invalid nonempty file. A fresh runtime state
cannot recover prior pending outbox entries, counters or alarm state. InfluxDB
history is separate and must be checked independently.

For the observed empty-file case, an operator explicitly preserved the original
under a timestamped filename and allowed fresh retained status/telemetry to
repopulate runtime state. The old UTC December 2 telemetry count was compared
before and after and remained identical. No volumes or historical readings were
deleted, and no backup restoration is claimed.

Only when deliberately accepting that loss of runtime state, the guarded
empty-file operation can be performed with the gateway stopped:

```sh
docker compose stop simulator node-red
docker compose run --rm --no-deps --entrypoint node node-red -e 'const fs=require("node:fs"); const p="/data/iiot-state.json"; if(fs.statSync(p).size!==0) throw Error("Refusing a nonempty file"); fs.renameSync(p,"/data/iiot-state.empty-"+Date.now()+".json");'
docker compose up -d --wait
```

Keep the dated file for investigation and validate history, health, alarms and
communication afterward. The current state/outbox implementation uses atomic
rename without a power-loss-safe fsync transaction; production needs stronger
durability and tested restore procedures, not routine state resets.

## Wokwi

Build with `pio run -d firmware`; open the firmware folder with Wokwi support.
Private path: `node scripts/firmware-config.mjs`, rebuild, enable the paid Private
Gateway and connect to `host.wokwi.internal:1883`. No paid setup is automated.

Free public path:

```sh
node scripts/firmware-config.mjs --public
docker compose --profile wokwi-public up -d public-bridge
PLATFORMIO_CORE_DIR="$PWD/.local/platformio" .venv/bin/pio run -d firmware
```

Use the generated synthetic public configuration in a browser Wokwi project,
with the provided diagram and libraries. The browser public gateway can access
`test.mosquitto.org`, but not your localhost. The prefix must match the local
bridge. No real credentials belong in a public Wokwi project. A static MPU6050
orientation yields approximately zero dynamic RMS; changing a gravity axis is
not a calibrated vibration source. See [ADR 0003](adr/0003-firmware-and-network.md)
for plan distinctions and public network limitations.
