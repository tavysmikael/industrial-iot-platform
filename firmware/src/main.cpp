#include <Adafruit_MPU6050.h>
#include <Arduino.h>
#include <ArduinoJson.h>
#include <DallasTemperature.h>
#include <MQTT.h>
#include <OneWire.h>
#include <WiFi.h>
#include <Wire.h>
#include <atomic>
#include <esp_task_wdt.h>
#include <time.h>

#if __has_include("config.local.h")
#include "config.local.h"
#else
#include "config.example.h"
#endif

namespace {
OneWire oneWire(TEMPERATURE_PIN);
DallasTemperature thermometer(&oneWire);
Adafruit_MPU6050 accelerometer;
QueueHandle_t publishQueue;
bool accelerometerReady = false;
std::atomic<bool> mqttReady{false};
uint32_t nextSample = 0, nextPublish = 0, nextWifi = 0;
uint32_t wifiBackoff = 1000, seq = 0;
double sums[3] = {0, 0, 0};
double sumSquares = 0;
uint32_t samples = 0;
char telemetryTopic[180], statusTopic[180];
struct Packet {
  char json[512];
};

bool due(uint32_t now, uint32_t deadline) {
  return static_cast<int32_t>(now - deadline) >= 0;
}

// This task alone owns the MQTT client. Bounded socket/ACK waits never block
// the sensor loop. A full queue drops old samples; seq exposes the gap.
void networkTask(void *) {
  esp_task_wdt_add(nullptr);
  WiFiClient socket;
  socket.setTimeout(300);
  MQTTClient client(768);
  client.begin(MQTT_HOST, MQTT_PORT, socket);
  client.setOptions(5, true, 300);
  client.setWill(statusTopic, "offline", true, 1);
  uint32_t retryAt = 0, backoff = 1000;
  Packet packet{};
  for (;;) {
    esp_task_wdt_reset();
    const uint32_t now = millis();
    if (WiFi.status() == WL_CONNECTED && !client.connected() &&
        due(now, retryAt)) {
      if (client.connect(DEVICE_ID, MQTT_USER, MQTT_PASSWORD)) {
        client.publish(statusTopic, "online", true, 1);
        backoff = 1000;
      } else {
        retryAt = now + backoff + esp_random() % 250;
        backoff = min(backoff * 2, static_cast<uint32_t>(30000));
      }
    }
    mqttReady = client.connected();
    if (mqttReady) {
      client.loop();
      if (xQueueReceive(publishQueue, &packet, 0) == pdTRUE) {
        // QoS 1 supported by 256dpi/MQTT. No retain for telemetry.
        if (!client.publish(telemetryTopic, packet.json, false, 1)) {
          client.disconnect();
        }
      }
    }
    vTaskDelay(pdMS_TO_TICKS(10));
  }
}

void sampleAcceleration() {
  sensors_event_t acceleration, gyro, temperature;
  accelerometer.getEvent(&acceleration, &gyro, &temperature);
  const double a[3] = {acceleration.acceleration.x / 9.80665,
                       acceleration.acceleration.y / 9.80665,
                       acceleration.acceleration.z / 9.80665};
  for (int axis = 0; axis < 3; ++axis) {
    sums[axis] += a[axis];
    sumSquares += a[axis] * a[axis];
  }
  ++samples;
}

void publishWindow() {
  const time_t utc = time(nullptr);
  const float temperature = thermometer.getTempCByIndex(0);
  thermometer.requestTemperatures(); // asynchronous conversion for next window
  if (!samples || utc < 1704067200 || temperature == DEVICE_DISCONNECTED_C ||
      !isfinite(temperature)) {
    samples = 0;
    sumSquares = 0;
    for (double &sum : sums)
      sum = 0;
    return;
  }
  double meanSquared = 0;
  for (const double sum : sums) {
    meanSquared += (sum / samples) * (sum / samples);
  }
  const double variance = sumSquares / samples - meanSquared;
  const double rms = sqrt(variance > 0 ? variance : 0);
  struct tm timestamp {};
  gmtime_r(&utc, &timestamp);
  char iso[25];
  strftime(iso, sizeof(iso), "%Y-%m-%dT%H:%M:%SZ", &timestamp);
  JsonDocument document;
  document["schema_version"] = 1;
  document["device_id"] = DEVICE_ID;
  document["ts"] = iso;
  document["seq"] = seq++;
  document["temperature_c"] = temperature;
  document["vibration_rms_g"] = rms;
  document["uptime_s"] = static_cast<uint32_t>(esp_timer_get_time() / 1000000);
  Packet packet{};
  serializeJson(document, packet.json, sizeof(packet.json));
  if (xQueueSend(publishQueue, &packet, 0) != pdTRUE) {
    Packet discarded{};
    xQueueReceive(publishQueue, &discarded, 0);
    xQueueSend(publishQueue, &packet, 0);
  }
  samples = 0;
  sumSquares = 0;
  for (double &sum : sums)
    sum = 0;
}
} // namespace

void setup() {
  Serial.begin(115200);
  pinMode(STATUS_LED_PIN, OUTPUT);
  Wire.begin(21, 22);
  Wire.setTimeOut(20);
  accelerometerReady = accelerometer.begin();
  if (accelerometerReady) {
    accelerometer.setAccelerometerRange(MPU6050_RANGE_8_G);
    accelerometer.setFilterBandwidth(MPU6050_BAND_44_HZ);
  }
  thermometer.begin();
  thermometer.setResolution(12);
  thermometer.setWaitForConversion(false);
  thermometer.requestTemperatures();
  snprintf(telemetryTopic, sizeof(telemetryTopic),
           "%sfactory/v1/%s/%s/%s/telemetry", TOPIC_PREFIX, SITE, LINE,
           DEVICE_ID);
  snprintf(statusTopic, sizeof(statusTopic), "%sfactory/v1/%s/%s/%s/status",
           TOPIC_PREFIX, SITE, LINE, DEVICE_ID);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  esp_task_wdt_init(8, true); // ESP-IDF 4.4 / pinned Arduino 2.0.17 API
  esp_task_wdt_add(nullptr);
  publishQueue = xQueueCreate(4, sizeof(Packet));
  configASSERT(publishQueue != nullptr);
  xTaskCreatePinnedToCore(networkTask, "mqtt", 8192, nullptr, 1, nullptr, 0);
  nextPublish = millis() + 2000;
}

void loop() {
  esp_task_wdt_reset();
  const uint32_t now = millis();
  if (WiFi.status() != WL_CONNECTED && due(now, nextWifi)) {
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    nextWifi = now + wifiBackoff + esp_random() % 250;
    wifiBackoff = min(wifiBackoff * 2, static_cast<uint32_t>(30000));
  } else if (WiFi.status() == WL_CONNECTED) {
    wifiBackoff = 1000;
  }
  digitalWrite(STATUS_LED_PIN, mqttReady && accelerometerReady ? HIGH : LOW);
  if (accelerometerReady && due(now, nextSample)) {
    nextSample = now + 10; // nominal 100 Hz, not a hard real-time guarantee
    sampleAcceleration();
  }
  if (due(now, nextPublish)) {
    nextPublish = now + 2000;
    publishWindow();
  }
  vTaskDelay(1); // yield a scheduler tick so idle-task watchdogs can run
}
