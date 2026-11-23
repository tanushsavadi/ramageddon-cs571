"""Regenerate the independent shared-sample fixture on the frozen r2 data.

python3 dashboard/tests/growth-shared-audit.py > dashboard/tests/growth-shared-audit.json
Uses the existing Python audit, never the JavaScript implementation under test.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
from audit_growth import dedupe, growth
from common import read_csv, num

acc = read_csv(ROOT / "data/processed/accelerators.csv")
results = []
for mode, keys in [("fp32-tensor16", ["fp32_tflops", "tensor16_tflops"]),
                   ("tensor16-fp8", ["tensor16_tflops", "fp8_tflops"])]:
    for include in [True, False]:
        rows = dedupe([r for r in acc if r["segment"] == "datacenter/other"
                       and r["release_year"] and r["exclude_bandwidth"] != "True"
                       and (include or r["uncertain_compute"] != "True")
                       and all(num(r[k]) for k in [*keys, "bandwidth_tbps"])], keys[0])
        fits = []
        for key in keys:
            measures = {
                "compute": lambda r: num(r[key]),
                "bandwidth": lambda r: num(r["bandwidth_tbps"]),
                "ratio": lambda r: num(r[key]) / num(r["bandwidth_tbps"]),
            }
            fits.append({label: growth([(num(r["release_year"]), value(r)) for r in rows])
                         for label, value in measures.items()})
        results.append({"mode": mode, "includeUncertain": include,
                        "ids": [r["chip_id"] for r in rows], "fits": fits})
print(json.dumps({"source": "Independent Python scripts/audit_growth.py dedupe() and growth(); "
                 "frozen 2026-11-04-r2; eligibility requires both formats before first-format deduplication.",
                 "comparisons": results}, indent=2))
