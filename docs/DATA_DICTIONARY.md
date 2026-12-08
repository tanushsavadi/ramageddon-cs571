# Data dictionary

Processed tables live in `data/processed/` and are rebuilt by `python3 scripts/clean.py` from one raw snapshot in
`data/raw/<date>/`. Raw files are preserved. Blank cells mean unavailable, including missing or withheld values.
The prototype uses the [r2 correction ledger](../data/manual/hardware-revision-2.json) for the November 4 snapshot.

Attribute types follow Lecture 2 (Data and Task Abstraction): **categorical**, **ordinal**, **quantitative**;
**temporal** marks a time position. Units are given for every quantitative attribute.

## accelerators.csv — one item per accelerator (Epoch AI ML Hardware), 183 rows

| Column | Type | Unit | From raw column | Notes |
| --- | --- | --- | --- | --- |
| chip_id | key | – | Hardware name | lowercase slug |
| name | categorical (key) | – | Hardware name | |
| manufacturer | categorical | – | Manufacturer | ~20 levels |
| type | categorical | – | Type | GPU, TPU, NPU, … (18 blank) |
| segment | categorical | – | derived from name | `consumer/workstation` if the name contains GeForce, TITAN, Quadro or RTX; else `datacenter/other`. The r2 ledger reclassifies the RX 7900 XTX. |
| release_date | temporal | YYYY-MM-DD | Release date | 18 blank |
| release_year | temporal (quantitative) | decimal year | derived | year + (month − 1)/12 |
| memory_gb | quantitative | GB (10⁹ bytes) | Memory (bytes) | Reported off-chip capacity. Check release/configuration and GB/GiB provenance for exact sizing. |
| bandwidth_tbps | quantitative | TB/s (10¹² byte/s) | Memory bandwidth (byte/s) | Reported off-chip bandwidth. Excluded values are blank. |
| fp32_tflops | quantitative | TFLOP/s | FP32 (single precision) performance | |
| tensor16_tflops | quantitative | TFLOP/s | Tensor-FP16/BF16 performance | Epoch groups BF16 and NVIDIA tensor FP16. Matches NVIDIA dense figures for checked chips |
| fp8_tflops, fp4_tflops | quantitative | TFLOP/s | FP8 / FP4 performance | 29 / 21 nonblank values in r2. Formats and sparse/dense basis depend on the source |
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
| exclude_bandwidth | categorical (bool) | – | `data/manual/spec_flags.csv` | True for the four original bandwidth exclusions (MetaX MXC500 ×2, GroqChip LPU v1, Tesla D1 Dojo). Their bandwidth and derived ratios are blank. Other revision-specific holdouts also use blank values. |
| uncertain_compute | categorical (bool) | – | raw FP8 and tensor16 | Historical non-NVIDIA screen from the snapshot values, including rows with a later holdout. |
| spec_revision_note | text | – | correction ledger | Optional device-specific interpretation of revised or withheld attributes. The ledger carries the source and old values. |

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

Built from `data/manual/memradar_price_index_records.csv`, a copy of the segment-level records table on MemRadar's
index page (October 2026 record, frozen November 1, 2026). The page itself is not redistributed because it also lists
product-level prices.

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

- `audit_hardware_revision.csv`: comparative growth factors, intervals and counts for D1, the MTIA-only scenario and r2.
- `audit_growth_sample.csv`: for each chip, whether it is in each growth-rate specification (see `docs/audits/growth_rates.md`).
- `audit_dram_level_vs_matched.csv`: level-based vs matched year-over-year change by month (see `docs/audits/ddr5_price_audit.md`).

## Dashboard contract

`dashboard/data.mjs` loads six files from the repository root. Parsed rows retain their CSV column names.
Numeric fields become numbers, blank cells become `null`, and `exclude_bandwidth`, `uncertain_compute` and `low_n_flag` become
booleans. Use positive numeric values on logarithmic scales. The browser fetches the existing files and
does no preprocessing or source refresh.

| File | Key and fields used by the dashboard |
| --- | --- |
| `data/processed/accelerators.csv` | Stable `chip_id` from the frozen source, `name`, `manufacturer`, `type`, `segment`, `release_date` (ISO) plus `releaseDate` (UTC Date), `release_year` (month-resolution decimal year), `memory_gb`, `bandwidth_tbps`, `formats_available`, `lowest_float_format`, compute and ratio columns below, `datasheet`, `spec_flag`, `exclude_bandwidth`. |
| `data/processed/models.csv` | Unique `model` name in this snapshot, `organization`, `publication_date`, `publication_year`, `parameters` (count), `confidence`, `open_weights`, and `weights_gb_16bit`, `weights_gb_8bit`, `weights_gb_4bit` for validation. |
| `data/processed/dram_matched_yoy.csv` | `segment` + `month`, `median_yoy_pct` in percentage points relative to 0% change, `pairs` (matched products), `low_n_flag`. The loader returns DDR4/DDR5 only, sorted by month, and adds `monthDate` (UTC first day). |
| `data/processed/nvidia_official_ratios.csv` | `spec_id`, `chip`, `configuration`, `epoch_hardware_name`, `bandwidth_tbps`, `fpb_fp16_dense`, `fpb_fp8_dense`, `fpb_fp4_dense`, `lowest_float_format`, `fpb_lowest_float_dense`, `source_url`. |
| `data/manual/nvidia_official_specs.csv` | Joined by `spec_id`. Adds `accessed_utc`, `fp16_bf16_dense_tflops`, `fp8_dense_tflops`, `fp4_dense_tflops`, `memory_gb`, `fp16_basis`, `fp8_basis`, `fp4_basis`, `bandwidth_basis`, `memory_basis`, `notes`. |
| `data/manual/spec_flags.csv` | `hardware_name`, `flag`, `action`, `reason`. Exact name lookup attaches `bandwidth_note`. |

Manufacturers are NVIDIA, Huawei, Google, AMD, Cambricon, Kunlunxin Baidu, Intel, Meta, Amazon AWS, Microsoft,
MetaX, Iluvatar CoreX, National University of Defense Technology, Moore Threads (Tencent), Sunway, Biren, Tesla,
Hygon, Alibaba, PEZY and OpenAI, plus one blank. Chip types are GPU, TPU, NPU, XPU-R, GPGPU, Other, XPU, ASIC,
LPU, Hybrid CPU and DCU (GPGPU), plus blanks. Segment values are `datacenter/other` and `consumer/workstation`.

| Precision ID | Compute in TFLOP/s | Ratio in FLOP/byte |
| --- | --- | --- |
| `fp32` | `fp32_tflops` | `fpb_fp32` |
| `tensor16` | `tensor16_tflops` | `fpb_tensor16` |
| `fp8` | `fp8_tflops` | `fpb_fp8` |
| `fp4` | `fp4_tflops` | `fpb_fp4` |
| `lowest` | `lowest_float_tflops` | `fpb_lowest_float` |

The `lowest` option takes the maximum reported floating-point throughput in the cleaner. Its
`lowest_float_format` can differ by chip and includes conventional FP16 as well as tensor FP16/BF16.
Ratio is TFLOP/s ÷ TB/s. Both use decimal tera units. Both model size and chip capacity use decimal GB
(10⁹ bytes). The weights estimate is independent of the hardware arithmetic precision.

`uncertain_compute` is the frozen audit screen. It marks a non-NVIDIA row when both FP8 and tensor16 rates are
positive in the raw snapshot and their ratio differs from 2 by at least 0.05. It identifies eight dated rows.
TPU v8i remains in the screen even though its FP8 and tensor16 quantities are withheld. A flagged ratio can be valid. A row without a flag has no guarantee of verification. For individual official
evidence, `official_configs` lists records with an exact `epoch_hardware_name` join. The independent `rubin_hgx`
configuration lacks that key and is available through the comparison view's `official` list. Keep its provenance
when presenting it beside `rubin_nvl72`. Do not collapse conflicting configurations into a single number.

`exclude_bandwidth` always excludes the row from off-chip bandwidth and ratio plots or fits. Other attributes
can remain eligible. On-chip-only capacity is unsuitable for estimating weights in off-chip accelerator memory.
A chip without a release date stays available by ID for lookup and is ineligible for time plots and fits. The snapshot
does not provide a general verified-shipment flag.

### State and view modules

`dashboard/state.mjs` exports `PRECISIONS`, `METRICS`, `SEGMENTS`, `matchesHardware(chip, state)` and
`inYearRange(chip, state.dateRange)`. The first predicate handles manufacturers, segment and the uncertainty toggle.
The second handles inclusive calendar years and returns false for absent dates. Keep these checks separate when
counting why a row is absent.

| State or action | Meaning |
| --- | --- |
| `precision` | Default `tensor16`. Sets explorer/comparison compute precision and highlights a growth row. |
| `metric` | Explorer only. `ratio` (default), `bandwidth`, `capacity`, `compute`. |
| `explorerMode` | Explorer grouping, `time` (default) or `vendor`. Consumed by the explorer, presets and share links. |
| `manufacturers` | `null` means all, `[]` means none, otherwise exact names. The empty string represents the unknown manufacturer. |
| `segment` | `datacenter/other` (default), `consumer/workstation` or `all`. |
| `dateRange` | `[fromYear, toYear]`, inclusive. `null` means open-ended on either side. |
| `includeUncertain` | Defaults true to match D1. It controls the compute-ratio audit screen. |
| `selectedChipIds` | Ordered list of selected stable IDs. Selection persists across filters and navigation. |
| `actions.setHardware(patch)` | Supply changed fields. Treat current state and data as read-only. |
| `actions.toggleChip(id)`, `clearSelection()`, `resetFilters()` | Change membership, clear the shortlist, or restore the default filters while keeping the shortlist and explorer grouping. |

Each view exports `mount(container, { d3, data, actions })`. It builds its DOM once, handles local interaction
inside the module and returns `update(state)` for hardware-driven renders. Explorer and growth get
`data.accelerators` and `data.chipsById` (`Map`). Comparison additionally gets `data.models`,
`data.modelsByName` (`Map`) and `data.official`. `prices.mjs` receives `{ d3, data: { prices } }`;
it renders on mount or via an optional zero-argument callback and receives no hardware state or actions.
Containers may initially be hidden. Use a responsive SVG viewBox or react to width changes with ResizeObserver.

Each view owns its container. Scope new CSS to that container or load a view-specific stylesheet from the
module so teammates can work without editing `index.html`, `styles.css` or `app.mjs`. The shared CSS
defines `.panel`, `.note`, `.chart`, `.axis-label`, button/focus styles and color variables. Keyboard focus
should expose the same details as hover and names should be available in text. Use keyed D3 bindings for chips,
model names for model options, and `segment` plus `month` for price points. The shared fixture is
`/dashboard/?demo=1#comparison`. It uses the same loader and three real chips.

A version 1 share link uses `ramView=1` and the existing tab hash. It restores hardware state before
mounting the views. The link uses repeated `vendor` and ordered `chip` parameters, with
`vendors=none` for a deliberately empty vendor filter. Unknown values fall back to defaults or are
skipped. Links with no supported version follow ordinary navigation, including the demo fixture.
Hardware filters can still change in the current session. Roofline precision, workload intensity and
chip choices are local to the explanatory panel, as are growth, model and price controls to their views.

`dashboard/trends.mjs` exposes the D1 paired and deduplicated sample through
`pairedRows(accelerators, state, precision)`. `fitLogTrend(rows, valueOf)` returns a two-year `growth`
factor, an approximate 95% `interval`, `n`, the decimal-year `span` and `meanAt(decimalYear)`
for the fitted line and mean confidence band. It returns `null` for insufficient data or constant dates.
Reuse the same paired rows for compute, bandwidth and ratio fits. Shared-precision samples are a growth
view responsibility.
