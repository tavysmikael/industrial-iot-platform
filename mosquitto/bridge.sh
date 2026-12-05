#!/bin/sh
set -eu
umask 077
cat > /tmp/bridge.conf <<EOF
allow_anonymous false
log_type error
connection_messages false
connection public-input
address test.mosquitto.org:1883
remote_clientid ${PUBLIC_TOPIC_PREFIX}-ingress
bridge_protocol_version mqttv311
try_private false
notifications false
cleansession true
topic factory/v1/demo/line1/esp32-01/+ in 1 "" ${PUBLIC_TOPIC_PREFIX}/
connection local-output
address mosquitto:1883
remote_username bridge
remote_password ${MQTT_BRIDGE_PASSWORD}
notifications false
cleansession true
topic factory/v1/demo/line1/esp32-01/+ out 1
EOF
exec mosquitto -c /tmp/bridge.conf
