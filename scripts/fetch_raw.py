"""Download every source in data/sources.json into a new snapshot folder, data/raw/<UTC date>/.

Existing snapshots are never touched. Re-running on the same UTC day refuses to overwrite.
Usage: python3 scripts/fetch_raw.py
"""
import sys
import urllib.request
from datetime import datetime, timezone

from common import RAW_DIR, load_sources

USER_AGENT = "COMPSCI571-course-project-data-fetch/1.0"


def main():
    snap = RAW_DIR / datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if snap.exists():
        sys.exit(f"{snap} already exists; raw snapshots are never overwritten.")
    failures = []
    for source in load_sources():
        target = snap / source["path"]
        target.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(source["url"], headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                target.write_bytes(response.read())
            print(f"ok    {source['path']}")
        except Exception as error:  # keep going; report at the end
            failures.append(f"{source['id']}: {error}")
            print(f"FAIL  {source['path']}: {error}")
    print(f"\nSnapshot: {snap}\nNext: python3 scripts/make_manifest.py --snapshot {snap.name}")
    if failures:
        sys.exit("Some downloads failed:\n" + "\n".join(failures))


if __name__ == "__main__":
    main()
