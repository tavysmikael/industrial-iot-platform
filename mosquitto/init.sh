#!/bin/sh
set -eu
umask 077
# Never enable shell tracing: credentials are intentionally not logged.
if [ ! -s /auth/passwd ]; then
  printf 'node-red:%s\nsimulator:%s\nfirmware:%s\ntest:%s\nbridge:%s\nhealth:%s\n' \
    "$MQTT_NODE_RED_PASSWORD" "$MQTT_SIMULATOR_PASSWORD" "$MQTT_FIRMWARE_PASSWORD" \
    "$MQTT_TEST_PASSWORD" "$MQTT_BRIDGE_PASSWORD" "$MQTT_HEALTH_PASSWORD" > /auth/passwd
  mosquitto_passwd -U /auth/passwd
  printf '%s' "$MQTT_HEALTH_PASSWORD" > /auth/health
  chown -R mosquitto:mosquitto /auth
fi
cp /bootstrap/acl /auth/acl
chmod 600 /auth/acl
chown mosquitto:mosquitto /auth/acl
