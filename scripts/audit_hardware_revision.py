"""Compare the submitted D1 data, an MTIA-only counterfactual, and the corrected prototype.

Run clean.py first. The original input comes from the Git revision used in the evaluation.
"""
import csv
import subprocess
from statistics import median

from audit_growth import dedupe, growth
from common import PROCESSED_DIR, ROOT, num, read_csv, write_csv

BASELINE = "357e7cf"
FORMATS = {
    "fp32": "fp32_tflops",
    "tensor16": "tensor16_tflops",
    "fp8": "fp8_tflops",
    "fp4": "fp4_tflops",
    "lowest": "lowest_float_tflops",
}


def baseline():
    data = subprocess.check_output(
        ["git", "show", f"{BASELINE}:data/processed/accelerators.csv"], cwd=ROOT, text=True,
    )
    return list(csv.DictReader(data.splitlines()))


def screened(row):
    if "uncertain_compute" in row:
        return row["uncertain_compute"] == "True"
    fp8, tensor16 = num(row["fp8_tflops"]), num(row["tensor16_tflops"])
    return row["manufacturer"] != "NVIDIA" and fp8 and tensor16 and abs(fp8 / tensor16 - 2) >= 0.05


def cohort(rows):
    return [r for r in rows if r["segment"] == "datacenter/other" and r["release_year"]]


def fits(rows, revision):
    for precision, compute in FORMATS.items():
        for include in (True, False):
            candidates = [r for r in rows if include or not screened(r)]
            plotted = [r for r in candidates if r["exclude_bandwidth"] != "True"
                       and num(r[compute]) and num(r["bandwidth_tbps"])]
            sample = dedupe(plotted, compute)
            measures = {
                "compute": lambda r: num(r[compute]),
                "bandwidth": lambda r: num(r["bandwidth_tbps"]),
                "ratio": lambda r: num(r[compute]) / num(r["bandwidth_tbps"]),
            }
            result = {"revision": revision, "precision": precision, "include_screened": include,
                      "candidates": len(candidates), "plotted": len(plotted), "n": len(sample)}
            for label, value in measures.items():
                fit = growth([(num(r["release_year"]), value(r)) for r in sample])
                result["years"] = fit["span"]
                for stat in ("g", "lo", "hi"):
                    result[f"{label}_{stat}"] = f"{fit[stat]:.8f}"
            yield result


def describe_recent(rows):
    recent = [r for r in rows if 2022 <= int(num(r["release_year"])) <= 2024]
    for key in ("memory_gb", "bandwidth_tbps"):
        eligible = [(num(r[key]), r["name"]) for r in recent if num(r[key])
                    and (r["exclude_bandwidth"] != "True" if key == "bandwidth_tbps"
                         else r["spec_flag"] not in ("on_chip_sram", "no_off_chip_memory"))]
        ranks = sorted(eligible, key=lambda entry: (-entry[0], entry[1]))
        print(f"  {key}: n={len(ranks)}, median={median(v for v, _ in ranks):g}, top five={ranks[:5]}")
    groups = {}
    for r in recent:
        value = num(r["fpb_tensor16"])
        if value and r["exclude_bandwidth"] != "True":
            groups.setdefault(r["manufacturer"], []).append(value)
    for name, values in sorted(groups.items()):
        print(f"  {name}: n={len(values)}, median={median(values):.2f}, range={min(values):.2f}–{max(values):.2f}")


def main():
    original = baseline()
    corrected = read_csv(PROCESSED_DIR / "accelerators.csv")
    revised_by_id = {r["chip_id"]: r for r in corrected}
    mtia_only = [revised_by_id[r["chip_id"]] if r["chip_id"].startswith(("meta-mtia-v1-", "meta-mtia-v2-")) else r
                 for r in original]
    results = []
    for revision, data in (("d1", original), ("mtia-only", mtia_only), ("r2", corrected)):
        rows = cohort(data)
        results.extend(fits(rows, revision))
        print(f"{revision} · 2022–2024 ({sum(2022 <= int(num(r['release_year'])) <= 2024 for r in rows)} dated)")
        describe_recent(rows)
    write_csv(PROCESSED_DIR / "audit_hardware_revision.csv", results, list(results[0]))


if __name__ == "__main__":
    main()
