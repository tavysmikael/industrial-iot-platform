"""Health checks supervisor progress, not intentional device connectivity."""

import sys
import time
from pathlib import Path

path = Path("/control/heartbeat")
sys.exit(0 if path.exists() and time.time() - path.stat().st_mtime < 8 else 1)
