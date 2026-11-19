# Hardware explorer · Deliverable 2 contribution

## Copy-ready report text

**Q1 — Views and visual representations.** We plot one named accelerator variant per point, with
reported release date on the horizontal axis and compute per byte, peak compute, bandwidth, or
capacity on the vertical axis. A fixed log scale for each metric gives equal space to equal ratios
and keeps comparisons consistent across filter and precision changes. Hue groups manufacturers,
hollow points flag screened compute, and rings mark the shortlist. The ratio plot shows a log-linear
fit and an approximate 95% band for its mean.

**Q2 — Interaction and navigation.** Readers start with the time overview, choose a precision and
metric, and narrow the sample by year, manufacturer, segment, or screening status. They can search by
name or inspect points with a pointer, keyboard, or touch. Inspection shows exact specifications and
labels one release on the plot. Chip selections stay in the shortlist across filters. The comparison
route already receives their IDs. The comparison and model-weight views are planned for that route (T1/T4).

**Q4 — Design rationale and fit to D1.** Position on a common scale makes changes between releases
easy to compare (T2/T6). We show the fit size separately from the plotted count because the fit
deduplicates identical specifications. The plots expose how date coverage and sample membership
change between fixed and mixed precision, especially for FP8 and FP4 (T5). Capacity and bandwidth
rankings compare chips with the median of the filtered period (T3). A separate manufacturer view
aligns ranges and medians and includes each group's count, so a single chip's value is easy to put
in context (T7). These are peak specifications. An application's bottleneck depends on its own
arithmetic intensity.

## Q3 — Figure choices

All five images come from the running dashboard with the November 4 r2 hardware revision. Each uses the
`datacenter/other` segment, all manufacturers, and the same shortlist of NVIDIA H100 SXM5 80GB and
NVIDIA H200 SXM. The figures use the explorer and Roofline refinement at `bc31112`. Controls are
included to show the study settings. The captures omit browser chrome and views owned by teammates.

| Figure | Metric and precision | Years and screen | Inspected chip and purpose |
| --- | --- | --- | --- |
| [FP16/BF16 overview](figures/explorer-overview.png) | Compute per byte, dense FP16/BF16 | All years, included | H200. **T2/T6:** 62 variants and a fit of 1.16× per two years (n = 50). The H100/H200 ratios are 295.4 and 206.1 FLOP/byte. |
| [Fastest reported float](figures/explorer-lowest.png) | Compute per byte, fastest reported float per chip | All years, included | H200, using FP8. **T5:** 108 variants and a fit of 1.72× (n = 86) on the same axes as FP16. Both format and sample membership change. |
| [FP8 sensitivity](figures/explorer-precision.png) | Compute per byte, FP8 | All years, excluded | H200. **T5:** 12 plotted variants, n = 11 in the fit, 1.00× with interval 0.61–1.62×. With screened rows included, the estimate is 1.30× (n = 18), with a 0.98–1.74× interval. |
| [Memory capacity](figures/explorer-capacity.png) | Capacity in GB, FP16/BF16 in chip details | 2022–2024, included | AMD MI325X. **T3:** 256 GB, 176 GB above the 80 GB median of 44 plotted variants. Capacity is independent of arithmetic precision. |
| [Manufacturer spread](figures/explorer-manufacturers.png) | Compute per byte, dense FP16/BF16 | 2022–2024, included | Meta MTIA v2. **T7:** 31 variants across nine labeled manufacturers. Meta has two and its median is 577.6 FLOP/byte. |

For the report, use the overview at page width. Pair targeted crops of the two ratio plots if you need to
show a precision change on one figure page. The capacity figure can illustrate lookup and details on demand
with the ranking and inspected chip visible. Choose from these alongside the integrated team figures.

### Browser rerun

Start the server from the README. With a local [Playwright](https://playwright.dev/) install, run:

```sh
RAMAGEDDON_PLAYWRIGHT=/path/to/node_modules/playwright \
RAMAGEDDON_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
RAMAGEDDON_FIGURES=/tmp/ramageddon-figures \
node dashboard/tests/explorer.browser.cjs
```

Omit `RAMAGEDDON_PLAYWRIGHT` if Node can resolve the package, `RAMAGEDDON_CHROME` if Playwright's
Chromium is installed, and `RAMAGEDDON_FIGURES` to run without captures. Desktop captures use a
1,200 CSS px viewport and 2× pixel density. The script checks real CSV loading, keyboard and pointer
selection, search, filters, fits, rankings, manufacturer spread, navigation, touch and data-load failure.

See the [explorer audit](../../docs/audits/explorer.md) for rubric coverage, limitations and integration checks.
