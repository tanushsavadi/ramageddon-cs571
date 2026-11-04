# Data dictionary

Processed tables live in `data/processed/` and are rebuilt by `python3 scripts/clean.py` from one raw snapshot in
`data/raw/<date>/`. Raw files are never edited. Blank cells mean "not reported" and are never treated as zero.

Attribute types follow Lecture 2 (Data and Task Abstraction): **categorical**, **ordinal**, **quantitative**;
**temporal** marks a time position. Units are given for every quantitative attribute.

## accelerators.csv — one item per accelerator (Epoch AI ML Hardware), 183 rows

| Column | Type | Unit | From raw column | Notes |
| --- | --- | --- | --- | --- |
| chip_id | key | – | Hardware name | lowercase slug |
| name | categorical (key) | – | Hardware name | |
| manufacturer | categorical | – | Manufacturer | ~20 levels |
| type | categorical | – | Type | GPU, TPU, NPU, … (18 blank) |
| segment | categorical | – | derived from name | `consumer/workstation` if the name contains GeForce, TITAN, Quadro or RTX; else `datacenter/other` (heuristic) |
| release_date | temporal | YYYY-MM-DD | Release date | 18 blank |
| release_year | temporal (quantitative) | decimal year | derived | year + (month − 1)/12 |
| memory_gb | quantitative | GB (10⁹ bytes) | Memory (bytes) | |
| bandwidth_tbps | quantitative | TB/s (10¹² byte/s) | Memory bandwidth (byte/s) | |
| fp32_tflops | quantitative | TFLOP/s | FP32 (single precision) performance | |
| tensor16_tflops | quantitative | TFLOP/s | Tensor-FP16/BF16 performance | Epoch groups BF16 and NVIDIA tensor FP16. Matches NVIDIA dense figures for checked chips |
| fp8_tflops, fp4_tflops | quantitative | TFLOP/s | FP8 / FP4 performance | sparse columns (30 / 21 rows) |
| formats_available | categorical (set) | – | derived | floating-point formats the chip reports, highest precision first, e.g. `FP32;TF32;FP16;FP16/BF16 tensor;FP8`. A blank cell means not reported, not unsupported |
| lowest_float_format | ordinal | – | derived | floating-point format with the highest FLOP/s among FP4, FP8, FP16/BF16 tensor, FP16, TF32, FP32. Integer formats excluded |
| lowest_float_tflops | quantitative | TFLOP/s | derived | value of that format |
| epoch_max_performance | quantitative | OP/s | Max performance | Epoch's own maximum across **all** formats, including INT8/INT4 OP/s. Kept only to reproduce the first-pass fit |
| int8_tops | quantitative | TOP/s | INT8 performance | integer ops, not FLOPs |
| fpb_fp32, fpb_tensor16, fpb_fp8, fpb_fp4, fpb_lowest_float | quantitative (derived) | FLOP per byte | derived | peak FLOP/s ÷ memory bandwidth. Blank if either input is blank |
| transistors_millions | quantitative | millions | Transistors (millions) | 86 rows |
| process_nm | ordinal (from quantitative) | nm | Process size (nm) | 65 → 3 |
| tdp_w | quantitative | W | TDP (W) | |
| release_price_usd | quantitative | USD (nominal) | Release price (USD) | 60 rows |
| datasheet | link | URL | Link to datasheet | first link only |
| spec_flag | categorical | – | `data/manual/spec_flags.csv` | `suspected_unit_error`, `on_chip_sram`, `no_off_chip_memory`, or blank |
| exclude_bandwidth | categorical (bool) | – | `data/manual/spec_flags.csv` | True when the bandwidth figure is not comparable off-chip DRAM/HBM bandwidth. These rows are dropped from every bandwidth and FLOP/byte fit and figure (MetaX MXC500 ×2, GroqChip LPU v1, Tesla D1 Dojo) |

Chips with no release date (18 rows, mostly announced or roadmap parts such as Microsoft Maia 300, OpenAI Jalapeno and Huawei Ascend 960/970) have no time position, so they never enter a time-based fit or figure.

## models.csv — one item per notable AI model (Epoch AI), 1,092 rows

| Column | Type | Unit | From raw column | Notes |
| --- | --- | --- | --- | --- |
| model | categorical (key) | – | Model | |
| organization | categorical | – | Organization | |
| publication_date / publication_year | temporal | date / decimal year | Publication date | |
| parameters | quantitative | count | Parameters | 728 filled. Mixture-of-experts models report total, not active, parameters |
| training_compute_flop | quantitative | FLOP | Training compute (FLOP) | 543 filled |
| confidence | ordinal | – | Confidence | Speculative < Likely < Confident (some blank/Unknown) |
| open_weights | categorical | – | Open model weights? | Yes / No / blank |
| frontier_model | categorical | – | Frontier model | True (124) or blank |
| training_hardware | text | – | Training hardware | comma-separated chip names |
| hardware_quantity | quantitative | chips | Hardware quantity | |
| weights_gb_16bit / _8bit / _4bit | quantitative (derived) | GB | derived | parameters × 2 / 1 / 0.5 bytes ÷ 10⁹. Weights only (no KV cache or activations) |

## model_hardware_links.csv — one link per (model, hardware mention), 387 rows

| Column | Type | Notes |
| --- | --- | --- |
| model | key → models.csv | |
| hardware_mention | text | one comma-separated entry from Training hardware |
| hardware_quantity | quantitative (chips) | copied from the model row (applies to the whole cell, not per mention) |
| match | categorical | exact / case-whitespace / unmatched |
| hardware_name | key → accelerators.csv | blank when unmatched |
| family_level_name | categorical (bool) | True when the matched row is a family name (e.g. "NVIDIA A100") that prefixes more specific rows |

## dram_retail_monthly.csv — one item per (segment, month), MemRadar levels

| Column | Type | Unit | Notes |
| --- | --- | --- | --- |
| segment | categorical | – | ddr4, ddr5, nvme_ssd, sata_ssd |
| month | temporal | YYYY-MM | |
| median_price_usd | quantitative | USD (nominal) | median listing price across products tracked that month |
| median_usd_per_gb | quantitative | USD/GB (nominal) | median of each product's price ÷ capacity (SSDs: per drive is more meaningful) |
| product_count | quantitative | products | the set changes month to month. A low count means a noisy median |
| implied_capacity_gb | quantitative (derived) | GB | median price ÷ median $/GB, a rough capacity indicator only |

## dram_matched_yoy.csv — MemRadar matched-product index, Oct 2024 – Oct 2026

| Column | Type | Unit | Notes |
| --- | --- | --- | --- |
| segment, month | categorical, temporal | – | |
| median_yoy_pct | quantitative (diverging around 0) | % | median of per-product price change vs the same month a year earlier |
| pairs | quantitative | products | products priced in both months |
| low_n_flag | categorical (bool) | – | MemRadar marks months with fewer than 20 pairs |

## nvidia_official_ratios.csv — derived from data/manual/nvidia_official_specs.csv

Hand-entered dense per-GPU specs quoted from NVIDIA pages (URL and access time on every row). Sparse figures are
halved, and board or rack totals are divided by the GPU count. `fpb_*` = TFLOP/s ÷ TB/s = FLOP per byte.
Rubin appears twice because NVIDIA lists two per-GPU bandwidths (19.2 TB/s for NVL72, 22 TB/s for HGX NVL8).

## Audit outputs

- `audit_growth_sample.csv`: for each chip, whether it is in each growth-rate specification (see `docs/audits/growth_rates.md`).
- `audit_dram_level_vs_matched.csv`: level-based vs matched year-over-year change by month (see `docs/audits/ddr5_price_audit.md`).
