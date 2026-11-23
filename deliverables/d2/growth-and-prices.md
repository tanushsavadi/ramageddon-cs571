# Growth and retail prices · issues #4 and #5

## Copy-ready rationale

**Growth · T2 and T5, with T7 in the Explorer.** We help the hardware analyst discover and compare whether
reported peak compute has grown faster than off-chip memory bandwidth, and whether the answer
depends on precision. The underlying items are accelerator specifications; the displayed items
are fitted estimates for FP32, dense FP16/BF16, FP8, FP4 and each chip's fastest reported float.
Attributes include precision, measure, two-year growth factor, approximate 95% interval, sample
count and release period. We align point and whisker marks by categorical precision rows on one
logarithmic quantitative axis. Common position supports comparison; equal ratios occupy equal
distances. The 1× reference means no estimated change. Hue and circle/square/diamond symbols
distinguish compute, bandwidth and FLOP/byte. The legend identifies whiskers as approximate 95%
intervals. For T7, use the Explorer's By manufacturer view with the same precision and release
window to compare vendor ranges, medians and counts. Growth provides context for the filtered cohort.

We keep all five precision rows visible and emphasize the Explorer's selected precision with an
outline and background. Activating a row with a pointer, Enter or Space changes the shared
precision; arrow keys move focus between rows. Manufacturer, segment, inclusive release-year and
screening controls update the fits. Native local controls switch to either shared-sample comparison
and back. A disclosed table supplies six-decimal estimates, intervals, counts and release periods;
an additional disclosure lists the fitted chip IDs. On mobile, headings sit above the marks while
all rows retain the same horizontal scale. Hidden views redraw when they become visible.

Our main tradeoff is showing all intervals on a common adaptive domain: wide FP4 intervals reduce
the space available for small differences near 1×, but remain visible evidence about the fit.
The axis can change with filters or shared mode, so comparisons should use the labeled scale,
not remembered pixel positions across settings. Numerical extremes beyond 10⁻⁶–10⁶ are clipped
with outward arrowheads and a visible notice. An interval wholly outside the axis uses one arrow
at the relevant edge. The table uses scientific notation for extreme values so tiny positive
bounds retain their magnitude.
Shared mode plots just the two FLOP/byte estimates to make the format comparison direct; all
three measures remain in the exact table. Sparse and identical-date samples receive an unavailable
message instead of fitted marks.

**Retail prices · T8, T9.** We help the analyst discover the timing and magnitude of matched-product
retail price changes and identify an exact month, percentage and denominator. The data items are
monthly observations; attributes are month, DDR generation, median year-over-year percentage
change, matched-product count and low-sample status. We use temporal line marks on a shared
linear percentage scale, with a labeled 0% reference. DDR4 uses a blue solid line and circles;
DDR5 uses a brown dashed line and squares. Hollow triangles identify fewer than 20 matched
products. We preserve absent calendar months as line gaps.

We provide a local month selector and Previous/Next buttons, along with pointer and keyboard
inspection of every plotted observation. One Tab stop enters the chart. Arrow keys move by month or generation, and Home/End
move to the first/last available observation. A vertical guide and outlines identify the selected
month; a persistent, politely announced detail table shows both generations' exact values and
sample status. Mobile layouts preserve these values as labeled records. Hardware filters,
precision and shortlist changes leave this view's paths, values and selected month unchanged.

Our tradeoff is preserving one common y-scale: this makes generation differences honest but
compresses the early negative observations beside the much larger 2026 increases. Exact month
inspection recovers those small differences. The first positive *published year-over-year*
observation is derived for each generation; this is different from the first month-over-month
price increase. Lines show the published sample and do not explain the cause of the changes.

## Method and limitations

We use the frozen **2026-11-04-r2** revision and the existing `pairedRows` and `fitLogTrend`
helpers. For each precision, compute, bandwidth and compute/bandwidth use exactly the same
chip rows. The fit is unweighted log10 OLS on release year at month resolution, with growth
`10^(2 × slope)` and an approximate interval from slope ± 1.96 × SE. Missing/nonpositive values,
undated chips and noncomparable off-chip bandwidth are excluded. Rounded duplicate specifications
retain the earliest eligible row per manufacturer. Shared mode requires **both** formats before
deduplication on the first format; it passes one identical row array to both sets of fits.

Different default precision rows have different chips and release windows; fixed precision does
not itself control hardware composition. Vendors are unequally represented and samples are not
weighted by shipments. These are reported theoretical peaks, not application benchmarks or
evidence that a workload is memory-bound. FP8/FP4 have small samples and short time spans.
The specification screen tests sensitivity and is not proof a flagged value is incorrect.
Regression intervals do not include uncertainty about specification correctness. Fastest float
mixes formats across chips. TPU v8i's disputed FP8/tensor16 values remain absent in either screen
setting. We preserve the verified audit method and do not change the frozen inputs.

We plot `dram_matched_yoy.csv`, **not** the changing-composition monthly price-level table.
MemRadar compares each matched product with itself one year earlier and publishes the median
of those percentage changes. Products contributing to different months may differ. The historical
catalog was assembled in July 2026, leaving survivorship bias from discontinued products.
These observations represent the published retail listing sample, not all sales. Neither this
chart nor its proximity to the hardware views establishes why prices changed or a causal
relationship between AI hardware and consumer RAM prices.

## Verified figure values

Default hardware state: datacenter/other, all manufacturers and years, screened rows included.
Values below are growth factors per two years; brackets contain approximate 95% intervals.
The exact regression checks use the independent audit CSV to a tolerance of 10⁻⁸.

| Precision | n | Compute | Bandwidth | FLOP/byte |
| --- | ---: | --- | --- | --- |
| FP32 | 64 | 1.61 [1.43, 1.82] | 1.57 [1.35, 1.81] | 1.03 [0.91, 1.17] |
| Dense FP16/BF16 | 50 | 1.96 [1.59, 2.41] | 1.69 [1.36, 2.09] | 1.16 [1.03, 1.31] |
| FP8 | 18 | 3.54 [1.89, 6.62] | 2.72 [1.80, 4.10] | 1.30 [0.98, 1.74] |
| FP4 | 11 | 2.80 [0.68, 11.55] | 2.29 [1.04, 5.05] | 1.22 [0.57, 2.63] |
| Fastest float | 86 | 3.00 [2.53, 3.56] | 1.75 [1.55, 1.97] | 1.72 [1.53, 1.93] |

Screened specifications excluded: FP8 **n = 11**, FLOP/byte **1.00× [0.61, 1.62]**.
This is a change in the deduplicated fit, not a count of all flagged rows.

| Shared formats | n | First-format FLOP/byte | Second-format FLOP/byte |
| --- | ---: | --- | --- |
| FP32 / dense FP16/BF16 | 36 | 1.09 [0.84, 1.41] | 1.23 [1.05, 1.44] |
| Dense FP16/BF16 / FP8 | 17 | 0.86 [0.62, 1.19] | 1.28 [0.95, 1.73] |

Both modes also match independently generated membership and interval fixtures with screened
specifications excluded (n = 34 and n = 10 respectively).

| Price observation | Median matched YoY change | Matched products | Status |
| --- | ---: | ---: | --- |
| DDR5 · October 2026 | +322.79% | 61 | 20 or more |
| DDR4 · October 2026 | +106.66% | 27 | 20 or more |
| DDR4 · April 2025 | −20.85% | 16 | Low sample |
| DDR4 · first positive published YoY, July 2025 | +13.70% | 27 | 20 or more |
| DDR5 · first positive published YoY, September 2025 | +6.14% | 50 | 20 or more |

The full series preserves all 50 loaded observations: 25 per generation, October 2024–October 2026.

## Reproducible screenshots

The following panel crops are from the functioning dashboard at 1440 × 960 CSS px and 1× density,
with revision **2026-11-04-r2**. They omit unrelated teammate views, preserving labels and exact
readouts for use at page width. The captures use implementation commit **98584d00eda0821702a8d8142e25aacab9070d93**.

| Figure | Inputs and selected state | Purpose and numerical readout |
| --- | --- | --- |
| [Growth overview](figures/growth-overview.png) | Default hardware state; all five samples; dense FP16/BF16 selected | Compare all five paired fits. n = 64/50/18/11/86, FLOP/byte 1.03/1.16/1.30/1.22/1.72×. |
| [Screened FP8](figures/growth-screened-fp8.png) | Default filters except screened rows excluded; FP8 selected | Sensitivity: 1.00× [0.61, 1.62], n = 11. |
| [Shared sample](figures/growth-shared-sample.png) | Default hardware state; dense FP16/BF16 vs FP8 shared mode; dense FP16/BF16 selected | Identical 17 chips, 2022-05–2026-09; 0.86× versus 1.28×. |
| [October 2026 prices](figures/prices-october-2026.png) | Prices; October 2026 selected by pointer; hardware defaults | DDR4 +106.66% / 27 products, DDR5 +322.79% / 61. |
| [Low-sample prices](figures/prices-low-sample.png) | Prices; April 2025 selected locally | DDR4 −20.85% / 16 products; low-sample triangle and explicit status. |

## Executed checks and rerun

Baseline before edits: **15 Node tests passed**. Final suite: **31 passed, 0 failed** (16 added).
The Growth tests compare every estimate/interval in both screen settings and all default chip
membership against independent Python artifacts. Shared fixtures include exact IDs and all three
fit measures for both modes in both screening settings. Filter boundaries, sparse/constant dates,
missing values, duplicates and unchanged samples under metric/shortlist selection are covered.
Price tests preserve all source records, validate exact examples and turning months, and cover gaps.

```sh
node --test dashboard/tests/*.test.mjs
python3 scripts/audit_growth.py
python3 scripts/audit_hardware_revision.py
python3 scripts/audit_ddr5.py
python3 dashboard/tests/growth-shared-audit.py > /tmp/growth-shared-audit.json
cmp dashboard/tests/growth-shared-audit.json /tmp/growth-shared-audit.json
git diff --check
```

All three audits completed and reproduced the tracked artifacts without changes. The independent
shared fixture regenerated byte for byte. The original data, shared modules, D1 artifacts and
teammate views remain unchanged.

Start the local server from the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

With a local Playwright installation and Chrome, run each browser suite:

```sh
export RAMAGEDDON_PLAYWRIGHT=/path/to/node_modules/playwright
export RAMAGEDDON_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node dashboard/tests/explorer.browser.cjs
node dashboard/tests/exploration.browser.cjs
RAMAGEDDON_FIGURES=deliverables/d2/figures node dashboard/tests/growth-prices.browser.cjs
```

Omit the Playwright path if Node resolves it and omit the Chrome path if Playwright's Chromium is
installed. `RAMAGEDDON_URL` overrides the localhost dashboard URL. `RAMAGEDDON_REVIEW` optionally
writes desktop and both mobile panel captures outside the repository.

The original suite passed **12 browser scenarios**. After the review fixes, **13 scenarios** passed
with **0 console, page or network faults**. The suite checks
all five rows, exact values, both directions of precision coordination, retained keyboard focus,
screening, both shared modes, empty/filter recovery, all 50 price marks, pointer and keyboard
inspection, low counts, independence from every hardware filter and shortlist, hidden-mount
resizing, touch at 390 and 320 px, no horizontal page overflow, actual broken line paths across
missing months, and mounted empty/same-date/extreme-interval states. It also checks mobile tick
labels do not overlap. Both existing browser suites passed: Explorer's desktop/touch/error flows
and guided states, Roofline and share links at desktop/390/320 px. The mechanical UI detector
reported no findings. We inspected desktop and mobile captures and corrected mobile Growth tick
crowding, reference lines crossing headings, the price-axis endpoint label and sparse labels on narrow shared-sample axes.
The PR review added direct taps on overlapping mobile price marks, a keyboard exit and re-entry check,
and real-data 2017 and 2022 regressions for clipped arrows and tiny positive Growth bounds.

These automated checks and visual reviews are not a participant study or a complete screen-reader
audit. The charts have keyboard focus, named controls and live exact readouts; screen-reader behavior
across browser/assistive-technology combinations remains unmeasured. The five PNGs are contribution
evidence for #4/#5; the team can select them when assembling its report separately.

## D2 integration handoff

- Use the Growth overview and October 2026 Prices figures for the main rationale. The screened
  FP8, shared-sample and April low-count captures show how the views expose sensitivity and data
  limits. Identify the r2 revision, the Growth cohort and two-year unit, the interval convention,
  and the price denominator and survivorship limitation in the captions or text.
- Describe Growth as a fixed-precision trend and a paired compute/bandwidth comparison for T2 and
  T5. For T7, cite the Explorer's manufacturer ranges and counts. Describe Prices as matched
  retail context for T8 and T9. Its first positive published YoY observations do not establish
  a month-over-month turning point or the cause of the price changes.
- After integrating comparison and the weight estimator, start from a shared shortlist, choose a
  Growth precision, and verify the comparison still has the same ordered chip IDs and uses that
  precision where relevant. Verify the estimator's storage format remains local. Reload the share
  URL and confirm navigation and hardware state restore. Then inspect a price month and confirm
  that hardware and estimator interactions leave the price readout intact.

Sources: [growth audit](../../docs/audits/growth_rates.md),
[r2 fit baselines](../../data/processed/audit_hardware_revision.csv),
[price audit](../../docs/audits/ddr5_price_audit.md), [MemRadar](https://memradar.com/data/).
