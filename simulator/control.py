"""docker compose exec simulator python -m simulator.control overheat machine-01."""

import argparse
import json
import os
from pathlib import Path

from simulator.model import DEVICES, SCENARIOS


def main():
    parser = argparse.ArgumentParser(description="Set a synthetic scenario until changed")
    parser.add_argument("scenario", choices=sorted(SCENARIOS))
    parser.add_argument("device", choices=(*DEVICES, "all"), nargs="?", default="machine-01")
    args = parser.parse_args()
    folder = Path(os.environ.get("CONTROL_DIR", "/control"))
    folder.mkdir(exist_ok=True)
    for device in DEVICES if args.device == "all" else [args.device]:
        path = folder / f"{device}.json"
        temporary = path.with_suffix(".tmp")
        temporary.write_text(json.dumps({"scenario": args.scenario}), encoding="utf-8")
        temporary.replace(path)
    print(f"Scenario {args.scenario}: {args.device}")


if __name__ == "__main__":
    main()
