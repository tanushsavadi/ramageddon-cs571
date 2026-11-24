<!--
Build from the repository root: .venv/bin/python deliverables/d2/build_report.py
Requires python-markdown, Google Chrome or CHROME_BIN, and Poppler pdfinfo.
Rubric checked against the COMPSCI 571 D2 handout in Gradescope (course 1389373).
Suggested Gradescope tags: Q1 and Q2 → 1. Q3 → 3–5. Q4 → 2.
Figures are Chrome captures of the integrated dashboard and the frozen 2026-11-04-r2 snapshot.
Figure 2a uses the Growth chart and FP8 guide from main at b382a7f. See integration-checks.md for the other captures.
-->

<section class="sheet text-sheet" markdown="1">
<header class="cover" markdown="1">
<p class="eyebrow">COMPSCI 571 · Deliverable 2 · Dashboard prototype</p>

# RAMageddon

<p class="subtitle">When Moore Met the Memory Wall</p>
<p class="byline">Tanush Savadi · Gaurang Patil · Aarya Doshi</p>
</header>

We ask whether AI accelerator compute has outpaced memory bandwidth and how that depends on precision. FLOP/byte is peak floating-point operations per second divided by memory bandwidth in bytes per second. Our ML infrastructure planner compares chips and estimates how many can hold a model's weights. Our semiconductor technology analyst checks trends and finds numbers to quote. We use Epoch AI hardware and models and MemRadar retail prices. Correcting hardware specifications after D1 changed some estimates.

## Q1. Views and visual representations

**Hardware Explorer (Fig. 1).** Each point represents an accelerator variant. We plot release date against FLOP/byte, compute, bandwidth or capacity on fixed log scales. Colors distinguish manufacturers, hollow points flag screened compute, and rings mark selections. The ratio plot shows a fit and its mean band. **By manufacturer** shows ranges, medians and counts. We rank capacity and bandwidth.

**Growth (Fig. 2a).** Each row shows fitted growth over two years on a log scale, with 1× marking no change. Circles, squares and diamonds distinguish compute, bandwidth and FLOP/byte. Whiskers show approximate 95% confidence intervals. **Roofline** (Fig. 3a) uses log axes and solid or dashed lines for each chip's ceiling. Open marks show where the bandwidth and compute limits meet. Filled marks show the ceiling at the chosen workload intensity.

**Chip comparison and model weights (Figs. 3b, 3c).** We align dots for FLOP/byte, compute, bandwidth and capacity, with a log scale for each measure. Circles show Epoch values and diamonds show official NVIDIA configurations. The estimator shows weight size in decimal GB and uses bars and labels for the minimum chip counts.

**RAM Prices (Fig. 2b).** We plot median year-over-year changes for matched products on one linear percent scale, with 0% as the reference. DDR4 uses a solid line and circles, and DDR5 uses a dashed line and squares. Hollow triangles flag months with fewer than 20 matches.

## Q2. Interaction and navigation

In **Hardware trends**, choose a precision and metric, then filter by manufacturer, segment, year or screening. We can preview, apply or undo a guided preset. Hover or focus a point for exact specs, or search by name. Click, tap or press Enter on a point to add or remove it from the shortlist.

Our filters update Explorer and Growth together. Selecting a row in Growth changes the precision in Explorer, and the precision buttons update the highlighted row. Use **Comparison sample** to compare two formats on the same set of chips. Changing filters keeps the shortlist intact. Roofline can use those chips and has its own precision and intensity controls. A share link restores the tab, filters and shortlist order.

In **Chip comparison**, the shortlist uses the shared arithmetic precision. Select a chip or use the arrow keys to see its configurations and sources. The model estimator has its own weight storage control. In **RAM price context**, pick a month to see exact changes and counts for both DDR types.

<footer class="page-foot"><span>RAMageddon · Deliverable 2</span><span>1 / 5</span></footer>
</section>

<section class="sheet text-sheet" markdown="1">
<p class="eyebrow">COMPSCI 571 · Design rationale</p>

## Q4. Why these choices fit our D1 tasks

We chose a scatterplot so the analyst can see trends and outliers across release dates. For the planner, aligned positions on a common scale make chip specs easier to compare. Log scales fit values that span several orders of magnitude. Explorer keeps each metric's scale fixed across precisions, even when a smaller sample leaves blank space. Growth adjusts its axis to show wide intervals. Shared filters keep views on the same sample settings. Details on demand give the planner exact specs and the analyst numbers to quote without crowding the charts.

| D1 task | How the prototype supports it |
| --- | --- |
| **T1 · Compare shortlisted chips** | Aligned dots compare specs at one precision. Source links and named configurations explain why Rubin can rank above or below H200 (Fig. 3b). |
| **T2 · Trace a fixed-precision trend** | Dated points show how individual chips vary around the fitted FLOP/byte trend (Fig. 1a). |
| **T3 · Find memory-rich chips** | Rankings show which chips stand out in a release window. In 2022–2024, MI325X has 256 GB versus an 80 GB datacenter/other median. |
| **T4 · Size a model's weights** | We multiply parameters by bytes per weight and round up after dividing by chip capacity. Labeled bars compare the minimum counts (Fig. 3c). |
| **T5 · Test compute versus bandwidth growth** | Growth fits all three measures on the same chips for each precision. Exclude flagged records to check FP8 or compare two formats on the same chips (Fig. 2a). |
| **T6 · Locate a jump or drop** | Inspect individual releases. Roofline helps explain why H200's extra bandwidth lowers its ridge despite the same compute peak as H100 (Figs. 1a, 3a). |
| **T7 · Summarize vendor spread** | We use one precision and release window. Aligned ranges, median dots and counts make the spread and sample size visible (Fig. 1b). |
| **T8 · Locate positive YoY readings** | Lines show how prices change over time. Shared axes and the 0% line make timing and size easier to compare. Shapes and dashes reinforce color (Fig. 2b). |
| **T9 · Quote an exact price change** | Selecting a month shows the exact change, number of matched products and any low-sample warning (Fig. 2b). |

### What the estimates mean

Plot counts include eligible variants. Before fitting, we keep only the earliest variant for each manufacturer and rounded compute-bandwidth pair. The precision rows can use different chips and years. We have fewer observations for FP8 and FP4, and the fastest reported float mixes formats.

We use vendor peak specs. Application performance can differ, and Roofline gives a theoretical ceiling. Chip counts cover weights alone and assume the storage format is usable. Our matched US listings can miss products no longer sold. Prices give market context, but our data cannot establish that AI demand caused the increases.

<p class="sources"><a href="https://epoch.ai/data/machine-learning-hardware">Epoch AI hardware</a>, <a href="https://epoch.ai/data/ai-models">Epoch AI models</a>, <a href="https://memradar.com/data/">MemRadar</a> and NVIDIA configuration sources. Corrected hardware snapshot 2026-11-04-r2.</p>

<footer class="page-foot"><span>RAMageddon · Deliverable 2</span><span>2 / 5</span></footer>
</section>

<section class="sheet figure-sheet" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Hardware Explorer</p>

## Figure 1. Find a chip and put it in context

<figure class="wide-figure explorer-figure" markdown="1">
<img src="figures/report-explorer.png" alt="Explorer scatterplot at dense FP16/BF16 with a fitted mean band, H200 specifications and a two-chip shortlist.">
<figcaption><strong>1a · Time and chip detail.</strong> We inspect H200 and shortlist H100 and H200 at dense FP16/BF16. The datacenter/other plot includes all years and manufacturers and keeps screened records. It shows 62 variants. The fit uses 50 distinct specs and gives 1.16× per two years.</figcaption>
</figure>

<figure class="split-figure">
<img src="figures/report-vendors.png" alt="Vendor table showing counts, ranges on a log scale and median FLOP per byte for the 2022 to 2024 window.">
<figcaption><strong>1b · By manufacturer.</strong> We keep the same precision and select releases from 2022 to 2024. NVIDIA accounts for 15 of the 31 variants and Biren has one. Dots show medians and lines show the observed ranges.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 2026-11-04-r2</span><span>3 / 5</span></footer>
</section>

<section class="sheet figure-sheet" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Growth and RAM Prices</p>

## Figure 2. Compare growth and look up prices

<figure class="growth-figure">
<img src="figures/report-growth.png" alt="Growth dot-and-whisker plot with five precision rows, FP8 highlighted and screened records excluded.">
<img src="figures/report-fp8-guide.png" alt="The existing guided FP8 readout shows both fits per two years: 1.30× with 18 chips and an approximate 95% interval of 0.98 to 1.74×, and 1.00× with 11 chips and an interval of 0.61 to 1.62×.">
<figcaption><strong>2a · Compare both FP8 fits.</strong> The guide shows both fits after our D1 feedback. The chart excludes flagged records. Corrected specs changed the included fit from 1.40× to 1.30× per two years. The excluded fit is still 1.00×.</figcaption>
</figure>

<figure class="stacked-figure" markdown="1">
<img src="figures/report-prices.png" alt="DDR4 and DDR5 matched-product YoY lines with exact values and counts for October 2026.">
<figcaption><strong>2b · Inspect October 2026.</strong> DDR4 is up 106.66% year over year (27 matches) and DDR5 is up 322.79% (61). The first positive published year-over-year reading is July 2025 for DDR4 and September 2025 for DDR5.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 2026-11-04-r2</span><span>4 / 5</span></footer>
</section>

<section class="sheet figure-sheet chip-figures" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Chip planning</p>

## Figure 3. Compare chips and size a model

<figure class="roofline-figure" markdown="1">
<img src="figures/report-roofline.png" alt="H100 and H200 Rooflines at the chosen workload intensity of 250 FLOP per byte.">
<figcaption><strong>3a · Move the workload slider.</strong> At 250 FLOP/byte in dense FP16/BF16, bandwidth limits the H100 to 837.5 TFLOP/s. Peak compute limits the H200 to 989.5 TFLOP/s.</figcaption>
</figure>

<figure class="wide-figure" markdown="1">
<img src="figures/report-comparison.png" alt="Four comparison measures for shortlisted accelerators, with Epoch circles and official diamonds.">
<figcaption><strong>3b · Compare configurations.</strong> Row 4 is NVIDIA VR200 (Vera Rubin). At dense FP16/BF16, NVL72 gives 208.3 FLOP/byte per GPU and HGX NVL8 gives 181.8. H200 is 206.1. B200 has 7.7 TB/s in Epoch and 8.0 TB/s from NVIDIA.</figcaption>
</figure>

<figure class="wide-figure" markdown="1">
<img src="figures/report-weights.png" alt="DeepSeek-V3 model lookup, independent weight storage control and minimum chip counts.">
<figcaption><strong>3c · Change weight storage.</strong> The screenshot shows DeepSeek-V3 at 8-bit FP8, which needs 671 GB and at least nine 80 GB H100s. Choosing 16-bit gives 1,342 GB and at least 17 H100s. Both are lower bounds for weights alone.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 2026-11-04-r2</span><span>5 / 5</span></footer>
</section>
