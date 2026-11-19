# Hardware explorer · design and figure notes

We use one point mark per chip and position it by reported release date and a quantitative metric. A
logarithmic y-axis gives equal distance to equal ratios and lets readers see changes at both ends of the
range. We keep each metric's y-domain fixed across format and filter changes. The year and segment filters
change the time window. We never connect individual chips with a line because adjacent releases can be
unrelated. The fitted line summarizes the ratio trend, with a band for uncertainty in the fitted mean.

For expressiveness, hue distinguishes nominal manufacturer groups and hollow points show screened
specifications. The visible ring encodes selection independently of hue. For effectiveness, quantitative
comparisons use position and exact numbers in the chip detail, rather than color or area. The legend counts
each displayed vendor group and the detail names the actual manufacturer. The counts describe this dataset
and its coverage.

Readers can start from an overview, narrow the time period and vendor group, change the numerical
precision, then inspect individual releases. This supports trends and jumps (T2/T6), and provides the
individual observations behind the growth comparison (T5). Switching to capacity or bandwidth finds
memory-rich points among nearby years (T3). We use a common period and show the point spread for T7.
Users can inspect or select a chip by keyboard, pointer or name. Selection is keyed to chip ID and remains
available to the comparison view through filters and precision changes (T1/T4).

The FP16 screen has 63 plotted variants with 51 chips in the deduplicated fit. In the pictured FP8 state,
we exclude screened rows and plot 12 of 122 eligible dated candidates with 11 chips in the fit. The same
shortlist survives. Fixed scales make it easier to see that the FP8 observations come from a much shorter
time window. The different samples and the uncertainty interval limit direct conclusions about precision.
T3 currently uses visual comparison with nearby dates. T7 supports browsing overlaid observations, so a
dense vendor cluster can conceal individual points and the grouped legend can hide differences within Other.

## Figures and browser rerun

- [explorer-overview.png](figures/explorer-overview.png) shows dense tensor FP16/BF16, all manufacturers,
  the default datacenter segment and H100 SXM5 / H200 SXM selected. The detail shows the H200.
- [explorer-precision.png](figures/explorer-precision.png) shows the same metric, segment, years and
  shortlist at FP8, with screened rows excluded. The captures end at the explorer panel.

Start the local server in the README. With a local [Playwright](https://playwright.dev/) install, run:

```sh
RAMAGEDDON_PLAYWRIGHT=/path/to/node_modules/playwright \
RAMAGEDDON_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
RAMAGEDDON_FIGURES=/tmp/ramageddon-figures \
node dashboard/tests/explorer.browser.cjs
```

If Playwright is installed on Node's normal resolution path, omit `RAMAGEDDON_PLAYWRIGHT`. If Playwright's
own Chromium is installed, omit `RAMAGEDDON_CHROME`. With no output directory, the script runs checks only.
It tests CSV loading, keyboard and pointer selection, the metric and hardware filters, missing and excluded
values, navigation, the empty state, a data-load error and touch interaction at a 390 px viewport. The capture
also includes a mobile chart for review. Browser tools are optional and the dashboard needs only Python to run.
