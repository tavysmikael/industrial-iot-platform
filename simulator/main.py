"""Three independent MQTT sessions, LWTs and exponential reconnect backoff."""

import json
import os
import signal
import socket
import time
from pathlib import Path

import paho.mqtt.client as mqtt

from simulator.model import DEVICES, sample


class Machine:
    def __init__(self, device):
        self.device = device
        self.topic = f"factory/v1/demo/line1/{device}"
        self.started = time.monotonic()
        self.seq = 0
        self.next_sample = 0.0
        self.retry_at = 0.0
        self.backoff = 1
        self.scenario = "normal"
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"sim-{device}")
        self.client.username_pw_set("simulator", os.environ["MQTT_SIMULATOR_PASSWORD"])
        self.client.will_set(f"{self.topic}/status", "offline", qos=1, retain=True)
        self.client.on_connect = self.on_connect

    def on_connect(self, client, _userdata, _flags, reason, _properties):
        if reason == 0:
            self.backoff = 1
            client.publish(f"{self.topic}/status", "online", qos=1, retain=True)

    def step(self, now):
        path = Path(f"/control/{self.device}.json")
        scenario = json.loads(path.read_text())["scenario"] if path.exists() else "normal"
        self.scenario = scenario
        if scenario == "disconnect":
            # Close TCP without MQTT DISCONNECT: broker must deliver the LWT.
            sock = self.client.socket()
            if sock:
                try:
                    sock.shutdown(socket.SHUT_RDWR)
                except OSError:
                    pass
                sock.close()
            self.client.loop(timeout=0.01)
            return
        if not self.client.is_connected() and now >= self.retry_at:
            try:
                self.client.connect("mosquitto", 1883, keepalive=5)
            except OSError:
                pass
            self.retry_at = now + self.backoff
            self.backoff = min(30, self.backoff * 2)
        self.client.loop(timeout=0.01)
        if self.client.is_connected() and now >= self.next_sample and scenario != "silent":
            payload = sample(self.device, self.seq, now - self.started, scenario)
            self.client.publish(f"{self.topic}/telemetry", json.dumps(payload), qos=1, retain=False)
            self.seq += 1
            self.next_sample = now + 2

    def stop(self):
        if self.client.is_connected():
            info = self.client.publish(f"{self.topic}/status", "offline", qos=1, retain=True)
            deadline = time.monotonic() + 2
            while not info.is_published() and time.monotonic() < deadline:
                self.client.loop(timeout=0.05)
            self.client.disconnect()


def main():
    running = True

    def stop(_signum, _frame):
        nonlocal running
        running = False

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    machines = [Machine(device) for device in DEVICES]
    while running:
        for machine in machines:
            machine.step(time.monotonic())
        Path("/control/heartbeat").touch()
        time.sleep(0.05)
    for machine in machines:
        machine.stop()


if __name__ == "__main__":
    main()
