"""Idempotent scoped authorizations, buckets and task bootstrap; no token logging."""

import json
import os
from pathlib import Path
from urllib.request import Request, urlopen

HOST = "http://influxdb:8086"
ADMIN = os.environ["INFLUX_ADMIN_TOKEN"]


def api(path, data=None):
    request = Request(
        HOST + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={"Authorization": f"Token {ADMIN}", "Content-Type": "application/json"},
    )
    with urlopen(request, timeout=15) as response:
        return json.load(response)


def main():
    org_id = api("/api/v2/orgs?org=industrial")["orgs"][0]["id"]
    buckets = {b["name"]: b for b in api("/api/v2/buckets?org=industrial")["buckets"]}
    for name, seconds in (("raw", 30 * 86400), ("aggregate", 365 * 86400)):
        if name not in buckets:
            buckets[name] = api(
                "/api/v2/buckets",
                {
                    "orgID": org_id,
                    "name": name,
                    "retentionRules": [{"type": "expire", "everySeconds": seconds}],
                },
            )
        if buckets[name]["retentionRules"][0]["everySeconds"] != seconds:
            raise RuntimeError("Existing bucket retention differs; manual migration required")
    for name, action, names in (
        ("write", "write", ["raw"]),
        ("read", "read", ["raw", "aggregate"]),
    ):
        directory = Path(f"/tokens-{name}")
        directory.mkdir(exist_ok=True)
        path = directory / "token"
        if not path.exists():
            auth = api(
                "/api/v2/authorizations",
                {
                    "orgID": org_id,
                    "description": f"iiot-{name}",
                    "permissions": [
                        {
                            "action": action,
                            "resource": {
                                "type": "buckets",
                                "id": buckets[n]["id"],
                                "orgID": org_id,
                            },
                        }
                        for n in names
                    ],
                },
            )
            # Consumers have different UIDs; volume is mounted only where needed.
            path.write_text(auth["token"], encoding="utf-8")
            path.chmod(0o644)
    tasks = api("/api/v2/tasks?org=industrial")["tasks"]
    if not any(t["name"] == "telemetry-1m" for t in tasks):
        api(
            "/api/v2/tasks",
            {
                "orgID": org_id,
                "flux": Path("/bootstrap/downsample.flux").read_text(),
                "status": "active",
            },
        )
    print("InfluxDB buckets, scoped tokens and aggregation task ready (credentials hidden).")


if __name__ == "__main__":
    main()
