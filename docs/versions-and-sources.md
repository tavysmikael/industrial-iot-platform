# Versions and official references

Consulted on 2026-12-02. Exact application dependencies are in npm lockfiles,
Python requirements/lockfile and PlatformIO configuration. Container images use
both explicit version tags and multi-platform manifest digests. No `latest`
tag is used. Selection is a tested baseline, not a claim that every chosen
version is the newest release. Revalidate upgrades through CI/E2E.

| Technology        | Selected baseline                                            | Official reference                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker / Compose  | Host 29.9.3 / 5.7.1 observed; project requires Compose 2.24+ | [Startup dependencies and health](https://docs.docker.com/compose/how-tos/startup-order/)                                                                                                                       |
| Mosquitto         | 2.0.22                                                       | [Auth, ACL, TLS and bridges](https://mosquitto.org/man/mosquitto-conf-5.html)                                                                                                                                   |
| Node-RED          | 4.1.0 with Node 22 image                                     | [Docker](https://nodered.org/docs/getting-started/docker), [configuration](https://nodered.org/docs/user-guide/runtime/configuration)                                                                           |
| InfluxDB OSS      | 2.10.1                                                       | [Release notes](https://docs.influxdata.com/influxdb/v2/reference/release-notes/influxdb/), [Compose](https://docs.influxdata.com/influxdb/v2/install/use-docker-compose/)                                      |
| Grafana           | 12.3.0                                                       | [Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/), [alerting files](https://grafana.com/docs/grafana/latest/alerting/set-up/provision-alerting-resources/file-provisioning/) |
| Python runtime    | 3.12.11 container; 3.9.6 local observed                      | [venv](https://docs.python.org/3.12/library/venv.html)                                                                                                                                                          |
| Paho Python       | 2.1.0, callback API v2                                       | [Client API and QoS acknowledgements](https://eclipse.dev/paho/files/paho.mqtt.python/html/client.html)                                                                                                         |
| Node tooling      | 24.20.0                                                      | [Release policy](https://nodejs.org/en/about/previous-releases)                                                                                                                                                 |
| JSON Schema / Ajv | Draft 7 / Ajv 8.20.0 / formats 3.0.1                         | [Ajv format validation](https://ajv.js.org/guide/formats.html)                                                                                                                                                  |
| PlatformIO        | Core 6.1.18 / espressif32 6.12.0                             | [Platform release](https://github.com/platformio/platform-espressif32/releases/tag/v6.12.0)                                                                                                                     |
| Arduino ESP32     | 2.0.17 / ESP-IDF 4.4.7                                       | [Watchdog API](https://docs.espressif.com/projects/esp-idf/en/v4.4/esp32/api-reference/system/wdts.html)                                                                                                        |
| Firmware MQTT     | 256dpi/MQTT 2.5.2                                            | [QoS-capable publish API](https://github.com/256dpi/arduino-mqtt)                                                                                                                                               |
| Wokwi             | Hosted service; no immutable service version claimed         | [Networking](https://docs.wokwi.com/guides/esp32-wifi), [plans](https://wokwi.com/pricing), [MPU6050](https://docs.wokwi.com/parts/wokwi-mpu6050), [DS18B20](https://docs.wokwi.com/parts/wokwi-ds18b20)        |
| Cppcheck          | PlatformIO package 1.21100.241030 (2.11.0)                   | [PlatformIO analysis](https://docs.platformio.org/en/latest/advanced/static-code-analysis/tools/cppcheck.html)                                                                                                  |
| GitHub Actions    | Immutable action commit SHAs in CI                           | [Token permissions](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token)                                                                                                                |
| Dependabot        | Version 2 configuration                                      | [Options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)                                                                                      |
| Gitleaks          | 8.24.3, pinned digest in local scanner                       | [Official project and CLI](https://github.com/gitleaks/gitleaks)                                                                                                                                                |

Cppcheck uses exact PlatformIO package 1.21100.241030 on macOS ARM64 and
1.21100.230717 on Linux; the latter is installed explicitly in CI. Both supply
Cppcheck 2.11. The platform-specific selection is handled by
[the local helper](../scripts/check-firmware.mjs). Python's filelock dependency
also uses exact pins selected with Python-version markers.

The runtime image availability and exact digests were confirmed by actual Docker
pull/build execution. Transitive npm packages are locked by `npm ci`. Python
development pins originated on Python 3.9/macOS and were corrected against actual
Python 3.12/Linux CI evidence. See the publication report for executed runs;
Windows and untested platform combinations remain outside the validation claim.
The base OS packages of fixed image digests are fixed snapshots, while package
registries and hosted services remain external availability dependencies.
