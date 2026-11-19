# Team handoff · Gaurang Patil

Implement the growth comparison and the DDR4/DDR5 price view for RAMageddon, the UMass Amherst
COMPSCI 571 project by Tanush Savadi, Gaurang Patil and Aarya Doshi. Deliverable 2 is due Nov 24 at
11:59 PM ET and the live demo is Dec 8. Our analyst uses the dashboard to check whether peak accelerator
compute has grown faster than memory bandwidth at each precision. Our planner compares chips for workload
and storage decisions. The independent price tab lets the analyst quote matched-product retail changes.

Verify `data/processed/SNAPSHOT.txt` reads `2026-11-04-r2`. See the [r2 handoff](post-evaluation.md)
for default and shared-sample expectations.

## Start from the shared foundation

Clone `https://github.com/tanushsavadi/ramageddon-cs571.git` or update a clean checkout.
Fetch `origin` and branch from the r2 `origin/main` as `feat/growth-and-prices`. If that branch already exists,
inspect its history, resume it and bring in the updated `origin/main`. Own [#4](https://github.com/tanushsavadi/ramageddon-cs571/issues/4)
and [#5](https://github.com/tanushsavadi/ramageddon-cs571/issues/5).

Run `python3 -m http.server 8765 --bind 127.0.0.1` from the root. Open
`http://127.0.0.1:8765/dashboard/#hardware` for growth and `/dashboard/#prices` for price context.
D3 7.9.0 is bundled. Hardware controls work independently of Tanush's scatterplot. Run
`node --test dashboard/tests/*.test.mjs` with Node 22+.

Own `dashboard/views/growth.mjs`, `dashboard/views/prices.mjs`, and any helpers or styles prefixed
`growth` or `prices` inside `dashboard/views/`. Scope styles to your containers. Keep your tests in
`dashboard/tests/growth.test.mjs` and `dashboard/tests/prices.test.mjs`. Add your rationale in
`deliverables/d2/growth-and-prices.md` and figures under `deliverables/d2/figures/` with filenames
that start with `growth-` or `prices-`. Coordinate changes to shared files with Tanush. Preserve the frozen
data, D1 submissions, and other modules.

## Actual module and data interface

For growth, export `mount(container, { d3, data, actions })`, construct the controls and DOM once, and
return `update(state)`. The shell passes `data.accelerators` and `data.chipsById` (Map). For prices,
export `mount(container, { d3, data })` and use `data.prices`. It may return a zero-argument update.
The price panel receives no hardware state or callbacks. A hidden container can report zero width until
selected, so use a responsive viewBox or observe size changes.

- Accelerator CSV is `data/processed/accelerators.csv`. Use `chip_id`, `name`, `manufacturer`,
  `segment`, `release_date`, numeric `release_year`, and derived UTC `releaseDate`. The two segments are
  `datacenter/other` and `consumer/workstation`. `bandwidth_tbps` is decimal TB/s.
- The `PRECISIONS` mapping in `dashboard/state.mjs` pairs `fp32` with `fp32_tflops` / `fpb_fp32`,
  `tensor16` with `tensor16_tflops` / `fpb_tensor16`, `fp8` with `fp8_tflops` / `fpb_fp8`,
  `fp4` with `fp4_tflops` / `fpb_fp4` and `lowest` with `lowest_float_tflops` / `fpb_lowest_float`.
  Compute is TFLOP/s. Dividing by TB/s gives FLOP/byte. `lowest_float_format` records the format
  chosen by the cleaner's maximum floating-point throughput rule. The mixed option therefore changes
  the definition of peak compute across chips and excludes integer formats.
- The loader converts absent dates or quantities to `null`. Use `exclude_bandwidth` to reject four
  noncomparable bandwidth rows and `uncertain_compute` for the eight non-NVIDIA rows in the FP8/FP16
  audit screen. Screened means verify before interpreting. It can occur for a legitimate architectural reason.
- `data/processed/dram_matched_yoy.csv` has `segment`, `month` (YYYY-MM), `median_yoy_pct` in percent,
  `pairs` counting matched products and `low_n_flag` for fewer than 20. The loader returns 50 rows
  spanning Oct 2024–Oct 2026, segments `ddr4` and `ddr5`, booleans for flags, and `monthDate` as a UTC Date.
- Hardware state has `precision`, `metric`, `manufacturers` (null = all, [] = none, '' = unknown
  manufacturer when selected), `segment` (default `datacenter/other`), inclusive `dateRange` of calendar
  years or null endpoints, `selectedChipIds` and `includeUncertain` (default true). Use global
  manufacturer, segment, date and uncertainty filters. Treat explorer `precision` as the emphasized
  row. Use `actions.setHardware({ precision })` on activation. Metric and shortlist are local to the
  explorer/comparison flow. Shared-sample and price controls belong to your modules.

## Growth · T5, with T2 and T7 context

T5 asks if compute has outpaced bandwidth at each fixed precision or only when lower formats are counted.
Use aligned dot-and-whisker marks on a shared log scale with a 1× reference. Label the compute, bandwidth
and ratio estimates and make exact values, intervals, n and sample years accessible without color. Show all
five format rows. Keep the active explorer format highlighted and let users select a row by keyboard or pointer.

Use and verify `dashboard/trends.mjs`. Its `pairedRows(accelerators, state, precision)` applies the
hardware filters, requires positive compute and bandwidth on the same dated chip and applies the Python
audit's rounded spec deduplication. `fitLogTrend(rows, valueOf)` returns `{ n, span, growth, interval, meanAt }`
or null. It uses unweighted log10 OLS, growth = 10^(2 × slope), and the D1 approximate 95% interval
with 1.96 × slope SE. Fit three outcomes on exactly the same IDs. Keep log domains usable with extreme
intervals, sparse subsets and zero spread in dates.

Disclose that different formats normally use different sample compositions. Add an explicit shared-sample
comparison, beginning with the audited FP32 vs tensor16 and tensor16 vs FP8 pairs. Eligible rows report both
formats and bandwidth. Match the audit's first-format deduplication for those comparisons, and make the
sample/format choice visible. A filtered sample can be too small for a meaningful estimate. Spell out its
status and distinguish uncertainty intervals on fitted growth from uncertainty about specifications.

Compare against `docs/audits/growth_rates.md`, `data/processed/audit_growth_sample.csv` and
`data/processed/audit_hardware_revision.csv`. Reproduce fit counts 64/50/18/11/86 and ratio factors
1.03/1.16/1.30/1.22/1.72 for the default audited segment and filter settings. With screened rows out, FP8
uses 11 chips and is approximately 1.00×. Tests should also show a shared-sample result, empty/same-date
behavior, and common membership for compute, bandwidth and ratio. Highlight limitations from vendor
imbalance, different release windows and theoretical peak values.

## Prices · T8 and T9

T8 asks when matched DDR4 and DDR5 prices turned upward and how large the increases were. T9 asks for the
exact monthly change plus its product count. Plot two temporal lines on a common percent scale with a 0%
reference. Use distinct hues with direct labels or a redundant style. Give low-sample months a distinct shape
and test inspection by mouse and keyboard. Use the published median year-over-year change and exact
matched counts. Preserve missing months as gaps. The catalog has survivorship bias and provides no causal
link to accelerators. The level table `dram_retail_monthly.csv` answers a different question.

Validate DDR5 Oct 2026 +322.79% / 61 products and a true low-n month against the CSV and
`docs/audits/ddr5_price_audit.md`. Verify that hardware controls leave price settings and values alone.
Include MemRadar attribution in the view.

## Deliver and review

Make working views and test them in the browser using the real CSVs. Include a focused rationale in “we”
language covering the data, task, marks, channels and one tradeoff for each chart. Capture the all-precision
growth chart plus a screened or shared-sample state, and an exact price month including the product count.
Record the input/filter state and commit used for each capture. Commit tested units separately, inspect the
diff and push the branch. Open a PR to `main` linking #4 and #5. List commands, numerical checks, actual
browser flows, screenshots and remaining caveats. The team reviews and integrates the PR on Nov 22.
