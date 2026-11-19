# Team handoff · Aarya Doshi

Implement the chip comparison and model-weight estimator for RAMageddon, the UMass Amherst COMPSCI 571
project by Tanush Savadi, Gaurang Patil and Aarya Doshi. Deliverable 2 is due Nov 24 at 11:59 PM ET and the
live demo is Dec 8. The dashboard asks how peak AI accelerator compute and memory bandwidth have changed
at different numerical precisions. The ML infrastructure planner uses your view to compare a shortlist at a
workload-relevant precision and check what model weights would fit. The semiconductor analyst uses other views.

Verify `data/processed/SNAPSHOT.txt` reads `2026-11-04-r2`. See the [r2 handoff](post-evaluation.md)
for configuration, bandwidth and weights checks.

## Start from the shared foundation

Clone `https://github.com/tanushsavadi/ramageddon-cs571.git` or update a clean checkout. Fetch `origin`
and branch from the r2 `origin/main` as `feat/chip-model-comparison`. If that branch exists, inspect its history,
resume it and bring in the updated `origin/main`. Own [#6](https://github.com/tanushsavadi/ramageddon-cs571/issues/6) and
[#7](https://github.com/tanushsavadi/ramageddon-cs571/issues/7), plus the report assembly part of
[#2](https://github.com/tanushsavadi/ramageddon-cs571/issues/2).

From the root run `python3 -m http.server 8765 --bind 127.0.0.1`. Open
`http://127.0.0.1:8765/dashboard/?demo=1#comparison`. The fixture preselects real H100 SXM5 80GB,
H200 SXM and B200 IDs. The normal route without the query has an
empty selection. Use `#hardware` to change the arithmetic precision. Run `node --test dashboard/tests/*.test.mjs`
with Node 22+. D3 7.9.0 is bundled.

Own `dashboard/views/comparison.mjs` plus any `comparison-*` or `model-weights*` helpers or styles inside
`dashboard/views/`. Scope styles to your container. Put tests in `dashboard/tests/comparison.test.mjs`
and `dashboard/tests/model-weights.test.mjs`, rationale in `deliverables/d2/chip-model-comparison.md` and
captures under `deliverables/d2/figures/` prefixed `comparison-`. Coordinate any shared contract edit with
Tanush. Preserve data, D1 files and other views.

## Actual module and data interface

Export `mount(container, { d3, data, actions })`. Build DOM once and return `update(state)`. You get
`data.accelerators`, `data.chipsById` (Map keyed by `chip_id`), `data.models`,
`data.modelsByName` (Map keyed by `model`) and `data.official` (the joined official-spec records).
A hidden container can report zero width until selected. Use a responsive viewBox or observe size changes.

- `data/processed/accelerators.csv` has `chip_id`, `name`, `manufacturer`, `type`, `segment`,
  `release_date`, `memory_gb` (decimal GB), `bandwidth_tbps` (decimal TB/s), `datasheet`, `spec_flag`
  and `exclude_bandwidth`. The loader adds `uncertain_compute` (the eight-row non-NVIDIA screen),
  `bandwidth_note`, `official_configs` (exact official name matches) and UTC `releaseDate`.
- In `dashboard/state.mjs`, `PRECISIONS` describes `fp32` via `fp32_tflops` and `fpb_fp32`,
  `tensor16` via `tensor16_tflops` and `fpb_tensor16`, `fp8` via `fp8_tflops` and `fpb_fp8`,
  `fp4` via `fp4_tflops` and `fpb_fp4`, and `lowest` via `lowest_float_tflops` and `fpb_lowest_float`.
  Use `lowest_float_format` to say which format was used. Units are TFLOP/s and FLOP/byte.
- `data/processed/models.csv` has unique `model` names in this snapshot, `organization`,
  `publication_date`, `parameters` (count), `confidence`, `open_weights`, and known examples
  `weights_gb_16bit`, `weights_gb_8bit`, `weights_gb_4bit`. Blank numeric and text cells become `null`.
  Training hardware strings are neither necessary nor reliable as a join.
- The loader joins `data/processed/nvidia_official_ratios.csv` and
  `data/manual/nvidia_official_specs.csv` on `spec_id`. Use `chip`, `configuration`, `epoch_hardware_name`,
  `source_url`, `bandwidth_tbps`, `memory_gb`, `fp16_bf16_dense_tflops`, `fp8_dense_tflops`,
  `fp4_dense_tflops`, `fpb_fp16_dense`, `fpb_fp8_dense`, `fpb_fp4_dense`, `lowest_float_format`,
  `fpb_lowest_float_dense`, `notes` and the basis fields. `rubin_hgx` has no explicit Epoch key.
  For `nvidia-vr200-vera-rubin`, you can present it as the separately named Rubin configuration beside
  `rubin_nvl72`. Preserve its per-GPU/system-row conflict in the details.
- `state.selectedChipIds` is the ordered shortlist across filters and navigation. `state.precision` is the
  hardware format. `metric`, `manufacturers`, `segment`, `dateRange` and `includeUncertain` affect the
  explorer and growth samples as documented in `docs/DATA_DICTIONARY.md`. Keep selected rows in
  comparison and label applicable data limits. Use `actions.toggleChip(id)` and
  `actions.clearSelection()` for shortlist changes. Model and storage format are local state.

## Chip comparison · T1

T1 asks which shortlisted chips have higher FLOP/byte at the precision the planner would use, and whether
the result changes between official configurations. Create aligned positional comparisons of compute,
bandwidth, capacity and ratio with one readable scale per measure, plus an accessible exact-spec table.
Keep the order and selected chip labels synchronized. Expose missing, excluded and screened states.
Never display on-chip SRAM as comparable off-chip bandwidth. Distinguish an audited official specification
from a frozen Epoch value and from a missing cross-check. Use source links and names for configurations.
B200 has 7.7 TB/s in Epoch and 8.0 in the HGX/DGX cross-check. Rubin has 19.2 TB/s and 22 TB/s in the
two official per-GPU entries. FP32 has no corresponding official field in this table.

Support zero, one and multiple selections, removal, changes of hardware precision and keyboard inspection.
Use the fixture, then coordinate a linked browser test with Tanush's explorer after integration.

## Model weights · T4

T4 asks how many chips are needed to hold a large open model's weights at FP16 versus FP8. Let users
look up a model by name and select storage precision separately from compute. Show weight memory in
decimal GB as `parameters × bytesPerParameter / 1e9`. Use 2 bytes for FP16, 1 for FP8 and 0.5 for
packed 4-bit weights. For each chip with applicable capacity, show `Math.ceil(weightGB / memory_gb)`.
Give missing model counts or chip capacity an explicit unavailable state. Groq's on-chip SRAM and Dojo's
no-off-chip-memory row do not provide applicable capacity. Use total parameters for mixture-of-experts
models. Label this a **weights-only lower bound**. Serving and training needs depend on activations,
KV cache, packing metadata, runtime overhead and parallelism. Avoid inferring native compute format support
from the storage choice. Display Epoch confidence and open-weights status when useful.

Validate DeepSeek-V3 (671B parameters) gives 1,342 GB for FP16 and 671 GB for FP8. An 80 GB H100 needs a
minimum of 17 or 9 chips respectively, and 4-bit storage gives 335.5 GB. Include exact-divisibility and
missing data tests, plus a config-specific comparison and a browser keyboard check.

## Deliver and assemble

Build and test the feature, capture the comparison and the DeepSeek-V3 readout, and draft a short
“we” rationale connecting position, exact lookup, derived quantities and task mapping to T1/T4. Record
inputs and the Git commit used for the screenshots. Inspect your diff, make atomic commits and push.
Open a PR to `main` linking #6 and #7. Include verification commands, checked examples and remaining
limitations. Bring a short explanation of your view to the live demo.

After the feature PRs are integrated, assemble the report on a separate branch from the updated main.
Use `deliverables/d2/report-source.md`, the verified Gradescope requirements, and all three contributions.
The document is one team PDF with at most two text pages and three figure pages. Tag actual pages for
Q1–Q4. Use actual screenshots for working states and explicitly label any proposed states. Keep edited
source, assets and export instructions in `deliverables/d2/`. Ask Tanush and Gaurang to review the rubric
and the numbers before the team submits.
