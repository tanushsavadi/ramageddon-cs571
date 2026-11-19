"""Build tidy processed tables from one raw snapshot. Raw files are only read, never changed.

Outputs (data/processed/):
  accelerators.csv          one row per Epoch ML Hardware chip, units converted, FLOP/byte derived
  models.csv                one row per Epoch notable model, weight footprint derived
  model_hardware_links.csv  one row per (model, training-hardware mention), with match status
  dram_retail_monthly.csv   MemRadar monthly levels (median $/GB over whatever products were tracked)
  dram_matched_yoy.csv      MemRadar matched-product year-over-year index, parsed from its index page
  nvidia_official_ratios.csv  FLOP/byte from hand-entered official NVIDIA specs (data/manual)

Usage: python3 scripts/clean.py [--snapshot YYYY-MM-DD]
"""
import json
import re
from datetime import datetime
from html.parser import HTMLParser

from common import MANUAL_DIR, PROCESSED_DIR, decimal_year, num, read_csv, snapshot_dir, write_csv

REVISION = json.loads((MANUAL_DIR / "hardware-revision-2.json").read_text(encoding="utf-8"))
TERA = 1e12
CONSUMER_WORDS = ("GeForce", "TITAN", "Titan", "Quadro", "RTX")
# Floating-point tensor/vector formats, lowest precision first. INT formats and FP64 are excluded.
FLOAT_FORMATS = [
    ("FP4", "FP4 performance (FLOP/s)"),
    ("FP8", "FP8 performance (FLOP/s)"),
    ("FP16/BF16 tensor", "Tensor-FP16/BF16 performance (FLOP/s)"),
    ("FP16", "FP16 (half precision) performance (FLOP/s)"),
    ("TF32", "TF32 (TensorFloat-32) performance (FLOP/s)"),
    ("FP32", "FP32 (single precision) performance (FLOP/s)"),
]


def float_formats_present(values):
    """(label, value) for each floating-point format the chip reports, lowest precision first."""
    return [(label, values[label]) for label, _ in FLOAT_FORMATS if values[label]]


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def ratio(flops, bandwidth):
    return flops / bandwidth if flops and bandwidth else None


def clean_accelerators(snap):
    rows = read_csv(snap / "epoch" / "ml_hardware.csv")
    # Hand-reviewed problems (unit errors, on-chip SRAM) from data/manual/spec_flags.csv.
    flags = {f["hardware_name"]: f for f in read_csv(MANUAL_DIR / "spec_flags.csv")}
    corrections = REVISION["chips"] if snap.name == REVISION["snapshot"] else {}
    remaining = set(corrections)
    out = []
    for r in rows:
        name = r["Hardware name"].strip()
        chip_id = slug(name)
        manufacturer = r["Manufacturer"].strip()
        segment = "consumer/workstation" if any(w in name for w in CONSUMER_WORDS) else "datacenter/other"
        flag = flags.get(name, {})
        exclude_bandwidth = flag.get("action") == "exclude_bandwidth"
        # Preserve membership in the frozen sensitivity screen even when an input is withheld.
        fp8 = num(r["FP8 performance (FLOP/s)"])
        tensor16 = num(r["Tensor-FP16/BF16 performance (FLOP/s)"])
        screened = bool(manufacturer != "NVIDIA" and fp8 and tensor16 and abs(fp8 / tensor16 - 2) >= 0.05)
        correction = corrections.get(chip_id, {})
        if correction:
            remaining.remove(chip_id)
            for field, (old, new) in correction["fields"].items():
                if num(r[field]) != old:
                    raise ValueError(f"{chip_id}: unexpected snapshot value for {field}")
                r[field] = new
            if "segment" in correction:
                old, new = correction["segment"]
                if segment != old:
                    raise ValueError(f"{chip_id}: unexpected snapshot segment")
                segment = new
        bw = None if exclude_bandwidth else num(r["Memory bandwidth (byte/s)"])
        values = {label: num(r[col]) for label, col in FLOAT_FORMATS}
        present = [(label, v) for label, v in values.items() if v]
        # Lowest-precision floating-point format = the one with the highest FLOP/s.
        low_label, low_value = max(present, key=lambda p: p[1]) if present else ("", None)
        out.append({
            "chip_id": chip_id,
            "name": name,
            "manufacturer": manufacturer,
            "type": r["Type"].strip(),
            "segment": segment,
            "release_date": r["Release date"].strip(),
            "release_year": decimal_year(r["Release date"].strip()),
            "memory_gb": (num(r["Memory (bytes)"]) or 0) / 1e9 or None,
            "bandwidth_tbps": bw / TERA if bw else None,
            "fp32_tflops": (values["FP32"] or 0) / TERA or None,
            "tensor16_tflops": (values["FP16/BF16 tensor"] or 0) / TERA or None,
            "fp8_tflops": (values["FP8"] or 0) / TERA or None,
            "fp4_tflops": (values["FP4"] or 0) / TERA or None,
            "formats_available": ";".join(label for label, v in reversed(float_formats_present(values))),
            "lowest_float_format": low_label,
            "lowest_float_tflops": low_value / TERA if low_value else None,
            "epoch_max_performance": num(r["Max performance"]),
            "int8_tops": (num(r["INT8 performance (OP/s)"]) or 0) / TERA or None,
            "fpb_fp32": ratio(values["FP32"], bw),
            "fpb_tensor16": ratio(values["FP16/BF16 tensor"], bw),
            "fpb_fp8": ratio(values["FP8"], bw),
            "fpb_fp4": ratio(values["FP4"], bw),
            "fpb_lowest_float": ratio(low_value, bw),
            "transistors_millions": num(r["Transistors (millions)"]),
            "process_nm": num(r["Process size (nm)"]),
            "tdp_w": num(r["TDP (W)"]),
            "release_price_usd": num(r["Release price (USD)"]),
            "datasheet": correction.get("source") or r["Link to datasheet"].split("\n")[0].strip(),
            "spec_flag": flag.get("flag", ""),
            "exclude_bandwidth": exclude_bandwidth,
            "uncertain_compute": screened,
            "spec_revision_note": correction.get("note", ""),
        })
    if remaining:
        raise ValueError(f"Corrections did not match any snapshot rows: {sorted(remaining)}")
    return out


def clean_models(snap):
    rows = read_csv(snap / "epoch" / "notable_ai_models.csv")
    models, links = [], []
    for r in rows:
        params = num(r["Parameters"])
        hardware = r["Training hardware"].strip()
        models.append({
            "model": r["Model"].strip(),
            "organization": r["Organization"].strip(),
            "publication_date": r["Publication date"].strip(),
            "publication_year": decimal_year(r["Publication date"].strip()),
            "parameters": params,
            "training_compute_flop": num(r["Training compute (FLOP)"]),
            "confidence": r["Confidence"].strip(),
            "open_weights": r["Open model weights?"].strip(),
            "frontier_model": r["Frontier model"].strip(),
            "training_hardware": hardware,
            "hardware_quantity": num(r["Hardware quantity"]),
            "weights_gb_16bit": params * 2 / 1e9 if params else None,
            "weights_gb_8bit": params * 1 / 1e9 if params else None,
            "weights_gb_4bit": params * 0.5 / 1e9 if params else None,
        })
        for mention in (m.strip() for m in hardware.split(",")):
            if mention:
                links.append({"model": r["Model"].strip(), "hardware_mention": mention,
                              "hardware_quantity": num(r["Hardware quantity"])})
    return models, links


def match_links(links, accelerators):
    names = {a["name"] for a in accelerators}
    normalized = {re.sub(r"\s+", " ", n).lower(): n for n in names}
    # A "family" row is a hardware name that is a strict prefix of another row (e.g. "NVIDIA A100").
    family = {n for n in names if any(o != n and o.startswith(n + " ") for o in names)}
    for link in links:
        mention = link["hardware_mention"]
        key = re.sub(r"\s+", " ", mention).lower()
        if mention in names:
            link["match"], link["hardware_name"] = "exact", mention
        elif key in normalized:
            link["match"], link["hardware_name"] = "case/whitespace", normalized[key]
        else:
            link["match"], link["hardware_name"] = "unmatched", ""
        link["family_level_name"] = link["hardware_name"] in family
    return links


def clean_dram_monthly(snap):
    rows = read_csv(snap / "memradar" / "memradar-price-index-monthly.csv", comment="#")
    out = []
    for r in rows:
        price, per_gb = num(r["median_price_usd"]), num(r["median_usd_per_gb"])
        out.append({
            "segment": r["segment"], "month": r["month"],
            "median_price_usd": price, "median_usd_per_gb": per_gb,
            "product_count": int(r["product_count"]),
            # Ratio of two medians, so only a rough indicator of typical capacity.
            "implied_capacity_gb": price / per_gb if price and per_gb else None,
        })
    return out


class RecordsTable(HTMLParser):
    """Collect the cells of <table id="pim-records-table"> on MemRadar's price-index page."""

    def __init__(self):
        super().__init__()
        self.inside, self.rows, self.cell = False, [], None

    def handle_starttag(self, tag, attrs):
        if tag == "table" and dict(attrs).get("id") == "pim-records-table":
            self.inside = True
        elif self.inside and tag == "tr":
            self.rows.append([])
        elif self.inside and tag in ("td", "th"):
            self.cell = ""

    def handle_endtag(self, tag):
        if tag == "table" and self.inside:
            self.inside = False
        elif self.inside and tag in ("td", "th") and self.cell is not None:
            self.rows[-1].append(self.cell.strip())
            self.cell = None

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data


def clean_dram_matched(snap):
    parser = RecordsTable()
    parser.feed((snap / "memradar" / "pages" / "price-index.html").read_text(encoding="utf-8"))
    header, *body = parser.rows
    segments = [h for h in header[1:] if h != "n"]
    out = []
    for row in body:
        month = datetime.strptime(row[0].strip(), "%B %Y").strftime("%Y-%m")
        for i, segment in enumerate(segments):
            change, n = row[1 + 2 * i], row[2 + 2 * i]
            out.append({
                "segment": segment.lower().replace(" ", "_"), "month": month,
                "median_yoy_pct": num(change.replace("%", "").replace("+", "")),
                "pairs": int(n.rstrip("*")), "low_n_flag": n.endswith("*"),
            })
    return out


def official_ratios():
    rows = read_csv(MANUAL_DIR / "nvidia_official_specs.csv")
    out = []
    for r in rows:
        bw = num(r["bandwidth_tbps"])
        fp16, fp8, fp4 = (num(r[k]) for k in ("fp16_bf16_dense_tflops", "fp8_dense_tflops", "fp4_dense_tflops"))
        lowest = next(((label, v) for label, v in (("FP4", fp4), ("FP8", fp8), ("FP16/BF16", fp16)) if v), ("", None))
        per_byte = lambda tflops: tflops / bw if tflops and bw else None  # TFLOP/s / (TB/s) = FLOP/byte
        out.append({
            "spec_id": r["spec_id"], "chip": r["chip"], "configuration": r["configuration"],
            "epoch_hardware_name": r["epoch_hardware_name"], "bandwidth_tbps": bw,
            "fpb_fp16_dense": per_byte(fp16), "fpb_fp8_dense": per_byte(fp8), "fpb_fp4_dense": per_byte(fp4),
            "lowest_float_format": lowest[0], "fpb_lowest_float_dense": per_byte(lowest[1]),
            "source_url": r["source_url"],
        })
    return out


def main():
    snap = snapshot_dir()
    accelerators = clean_accelerators(snap)
    models, links = clean_models(snap)
    links = match_links(links, accelerators)
    tables = {
        "accelerators.csv": accelerators,
        "models.csv": models,
        "model_hardware_links.csv": links,
        "dram_retail_monthly.csv": clean_dram_monthly(snap),
        "dram_matched_yoy.csv": clean_dram_matched(snap),
        "nvidia_official_ratios.csv": official_ratios(),
    }
    for name, rows in tables.items():
        write_csv(PROCESSED_DIR / name, rows, list(rows[0].keys()))
        print(f"{name:28} {len(rows):5} rows")
    revision = REVISION["revision"] if snap.name == REVISION["snapshot"] else snap.name
    (PROCESSED_DIR / "SNAPSHOT.txt").write_text(f"Built from data/raw/{snap.name}\nRevision: {revision}\n")


if __name__ == "__main__":
    main()
