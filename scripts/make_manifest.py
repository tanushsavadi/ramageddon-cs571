"""Write MANIFEST.csv for a raw snapshot: one row per file with URL, download time, size and SHA-256.

The download time is the file's modification time (files are copied with `cp -p`
or written by fetch_raw.py, so it is the moment the bytes arrived).

Usage: python3 scripts/make_manifest.py [--snapshot YYYY-MM-DD]
"""
import hashlib
from datetime import datetime, timezone

from common import load_sources, snapshot_dir, write_csv


def main():
    snap = snapshot_dir()
    by_path = {s["path"]: s for s in load_sources()}
    rows = []
    for path in sorted(p for p in snap.rglob("*") if p.is_file() and p.name != "MANIFEST.csv"):
        rel = path.relative_to(snap).as_posix()
        source = by_path.get(rel, {})
        stat = path.stat()
        rows.append({
            "path": rel,
            "source_id": source.get("id", ""),
            "publisher": source.get("publisher", ""),
            "url": source.get("url", ""),
            "downloaded_utc": datetime.fromtimestamp(stat.st_mtime, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "bytes": stat.st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "license": source.get("license", ""),
            "role": source.get("role", ""),
        })
    unlisted = [r["path"] for r in rows if not r["source_id"]]
    write_csv(snap / "MANIFEST.csv", rows, list(rows[0].keys()))
    print(f"Wrote {snap / 'MANIFEST.csv'} ({len(rows)} files)")
    if unlisted:
        print("Files with no entry in data/sources.json:", ", ".join(unlisted))


if __name__ == "__main__":
    main()
