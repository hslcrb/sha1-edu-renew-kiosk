#!/usr/bin/env python3
"""Check bundled source assets against their recorded byte lengths and SHA-256."""
import hashlib
import json
import sys
from pathlib import Path


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    manifest = json.loads((root / "assets/manifest.json").read_text(encoding="utf-8"))
    failures = []
    for asset in manifest["assets"]:
        path = (root / asset["path"]).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            failures.append(f"Missing or invalid path: {asset['path']}")
            continue
        data = path.read_bytes()
        if len(data) != asset["bytes"]:
            failures.append(f"Size mismatch: {asset['path']}")
        if hashlib.sha256(data).hexdigest() != asset["sha256"]:
            failures.append(f"SHA-256 mismatch: {asset['path']}")
    if failures:
        print("\n".join(failures), file=sys.stderr)
        return 1
    print(f"Verified {len(manifest['assets'])} original assets: sizes and SHA-256 match.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
