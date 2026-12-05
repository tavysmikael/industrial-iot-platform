#pragma once
// Copy to ignored config.local.h, or run node scripts/firmware-config.mjs.
// Example builds contain no credentials and cannot authenticate locally.
constexpr char WIFI_SSID[] = "Wokwi-GUEST";
constexpr char WIFI_PASSWORD[] = "";
constexpr char MQTT_HOST[] = "host.wokwi.internal";
constexpr unsigned short MQTT_PORT = 1883;
constexpr char MQTT_USER[] = "firmware";
constexpr char MQTT_PASSWORD[] = "";
constexpr char TOPIC_PREFIX[] = "";
constexpr char DEVICE_ID[] = "esp32-01";
constexpr char SITE[] = "demo";
constexpr char LINE[] = "line1";
constexpr int TEMPERATURE_PIN = 4;
constexpr int STATUS_LED_PIN = 2;
