# ADR 0003 — ESP32 network isolation and demonstration gateways

Status: accepted. Date: 2026-12-02.

Use PlatformIO espressif32 6.12.0 / Arduino 2.0.17 (ESP-IDF 4.4.7), explicitly
pinned packages, and 256dpi/MQTT 2.5.2. This library publishes at QoS 1;
PubSubClient was rejected because its publication API only supports QoS 0.
The synchronous MQTT/socket work runs in a dedicated FreeRTOS task, leaving
sensor scheduling and watchdog servicing in the Arduino loop. Backoff doubles
to 30 seconds with jitter. The small queue drops older readings on congestion;
sequence gaps expose loss. This is bounded buffering, not offline data logging.

DS18B20 conversion is asynchronous. MPU6050 samples nominally at 100 Hz; the
2-second vector RMS subtracts the per-window mean of each axis:
`sqrt(mean(ax²+ay²+az²) - mean(ax)² - mean(ay)² - mean(az)²)` in g. This removes
the DC gravity component for a stationary orientation. Rotation, aliasing,
sensor bias, sample jitter and a changing gravity vector limit interpretation.
No ISO vibration compliance or velocity RMS in mm/s is claimed.

Wokwi's public gateway cannot reach localhost/LAN. The free path uses an
optional inbound public-broker bridge with a 128-bit random topic prefix and
synthetic telemetry only. The prefix is a collision-avoidance namespace, not
authentication or encryption. The public connection has no outgoing topic rule
and notifications are disabled. A second bridge forwards only the ESP32 topic
to the authenticated local broker. Test availability may vary.

The private path uses `host.wokwi.internal`, local firmware credentials, and
Wokwi's paid Private IoT Gateway. Current pricing distinguishes browser gateway
availability from the VS Code extension: private gateway is in paid plans;
VS Code is listed for Hobby+ and Pro. Check terms before purchasing. No paid
plan or account is created by this project.

Sources: [Wokwi networking](https://docs.wokwi.com/guides/esp32-wifi),
[Wokwi plans](https://wokwi.com/pricing),
[MQTT API](https://github.com/256dpi/arduino-mqtt),
[PlatformIO release](https://github.com/platformio/platform-espressif32/releases/tag/v6.12.0),
[ESP-IDF 4.4 watchdog](https://docs.espressif.com/projects/esp-idf/en/v4.4/esp32/api-reference/system/wdts.html).
