"""Shared paths and small helpers for the data scripts (Python 3 standard library only)."""
import csv
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
MANUAL_DIR = ROOT / "data" / "manual"
PROCESSED_DIR = ROOT / "data" / "processed"
AUDIT_DIR = ROOT / "docs" / "audits"
SOURCES_FILE = ROOT / "data" / "sources.json"


def snapshot_dir(argv=None):
    """Snapshot folder from `--snapshot YYYY-MM-DD`, else the newest folder in data/raw."""
    argv = sys.argv[1:] if argv is None else argv
    if "--snapshot" in argv:
        folder = RAW_DIR / argv[argv.index("--snapshot") + 1]
    else:
        folders = sorted(p for p in RAW_DIR.iterdir() if p.is_dir())
        if not folders:
            sys.exit("No snapshot in data/raw. Run scripts/fetch_raw.py first.")
        folder = folders[-1]
    if not folder.is_dir():
        sys.exit(f"Snapshot folder not found: {folder}")
    return folder


def load_sources():
    return json.loads(SOURCES_FILE.read_text())


def read_csv(path, comment=None):
    with open(path, encoding="utf-8", newline="") as f:
        lines = (line for line in f if not (comment and line.startswith(comment)))
        return list(csv.DictReader(lines))


def write_csv(path, rows, fields):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def num(value):
    """Parse a numeric cell; blank or unparseable cells become None (never 0)."""
    try:
        value = float(str(value).replace(",", "").strip())
    except ValueError:
        return None
    return value if math.isfinite(value) else None


def decimal_year(date_str):
    """'2022-09-20' -> 2022.667 (month resolution: year + (month - 1) / 12)."""
    if not date_str or len(date_str) < 7:
        return None
    return int(date_str[:4]) + (int(date_str[5:7]) - 1) / 12


def ols(xs, ys):
    """Ordinary least squares y = a + b*x. Returns (slope, slope standard error, n)."""
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    intercept = my - slope * mx
    resid = sum((y - intercept - slope * x) ** 2 for x, y in zip(xs, ys))
    se = math.sqrt(resid / (n - 2) / sxx) if n > 2 else float("nan")
    return slope, se, n


def fmt(value, digits=2):
    return "" if value is None else f"{value:.{digits}f}"
