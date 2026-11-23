<!--
Build from the repository root: .venv/bin/python deliverables/d2/build_report.py
Requires python-markdown, Google Chrome or CHROME_BIN, and Poppler pdfinfo.
Rubric checked against the COMPSCI 571 D2 handout in Gradescope (course 1389373).
Suggested Gradescope tags: Q1 and Q2 → 1. Q3 → 3–5. Q4 → 2.
Figures 1a, 1b, 2a, 2b and 3a are actual Chrome crops at 1050 CSS px, 2× density,
using main at 7495217 and snapshot 2026-11-04-r2. Their settings are in the captions.
For Aarya: replace Figure 3b with actual captures and update the related Q1/Q2 prose
and T1/T4 rows after checking the ordered shortlist, configuration sources and storage
format independence. Recheck the page count and final figure sizes after the swap.
-->

<section class="sheet text-sheet" markdown="1">
<header class="cover" markdown="1">
<p class="eyebrow">COMPSCI 571 · Deliverable 2 · Prototype draft</p>

# RAMageddon

<p class="subtitle">When Moore Met the Memory Wall</p>
<p class="byline">Tanush Savadi · Gaurang Patil · Aarya Doshi</p>
</header>

We built a dashboard to see whether AI accelerator compute has outpaced memory bandwidth at different precisions. The ML infrastructure planner needs a shortlist. The semiconductor analyst needs trends and exact numbers to quote. We use Epoch AI hardware and models with our r2 corrections, plus MemRadar retail prices.

## Q1. Views and visual representations

**Hardware Explorer (Fig. 1).** Each point is a named accelerator variant. Horizontal position is release date and vertical position is compute per byte, peak compute, off-chip bandwidth or capacity, on a fixed log scale for each metric. Hue groups manufacturers, hollow points flag screened specifications, and rings show selected chips. The ratio view adds a fitted line and mean band. **By manufacturer** aligns range lines and median dots on one log axis with counts. Capacity and bandwidth also have ranked tables.

**Growth (Fig. 2a).** Precision rows align fitted two-year growth factors on a common log scale with 1× as no change. Circles, squares and diamonds distinguish peak compute, bandwidth and FLOP/byte. Whiskers show approximate 95% intervals. Shared modes compare two formats on the same chips.

**Roofline (Fig. 2b).** Two lines on log axes show the theoretical throughput ceilings over workload arithmetic intensity. Hue, dashes and point shapes distinguish the chips. Open marks show where each line changes from bandwidth- to compute-limited. Filled marks show the ceiling at the chosen workload.

**RAM Prices (Fig. 3a).** Two lines show monthly matched-product median year-over-year changes on one linear percent scale with a 0% line. DDR4 uses a solid line and circles, DDR5 uses a dashed line and squares, and hollow triangles flag fewer than 20 matches. The selected month has an exact readout.

**Planned comparison and estimator (Fig. 3b).** We plan aligned positions for each hardware measure and a table of exact specifications and named configurations. The estimator will show model-weight size and chip counts for the chosen storage format.

## Q2. Interaction and navigation

In **Hardware trends**, pick a precision and metric, then filter by manufacturer, segment, year or screening. A guided question lets us preview, apply and undo a preset. Hover or focus a point for exact specs, search by name, and click, tap or press Enter on a point to add or remove it from the shortlist.

The hardware filters update Explorer and Growth together. Activating a Growth row changes Explorer precision, and the precision buttons update Growth highlighting. Select **Comparison sample** in Growth to hold the chips constant across two formats. The shortlist survives filter changes and supplies chips to Roofline, which has local precision and intensity controls. A share link restores the tab, hardware filters and ordered shortlist.

The planned comparison will use the shortlist and hardware precision. Weight storage format will have its own control. In **RAM price context**, clicking a point, using the keyboard or selecting a month updates both DDR readouts independently of the hardware view.

<footer class="page-foot"><span>RAMageddon · D2 draft</span><span>1 / 5</span></footer>
</section>

<section class="sheet text-sheet" markdown="1">
<p class="eyebrow">COMPSCI 571 · Design rationale</p>

## Q4. Why these choices fit our D1 tasks

We use common position when the reader needs to judge magnitude. The Explorer's fixed metric scales keep a change in precision from looking bigger just because the axis changed. That leaves some open space for narrow samples. Growth adapts its labeled log scale so wide intervals stay visible. We show exact values and counts when a reader needs to look up or quote a result.

| D1 task | How the prototype supports it |
| --- | --- |
| **T1 · Compare shortlisted chips** | The shortlist already preserves named chips. The planned comparison aligns FLOP/byte at one precision and labels official configurations, so the planner can check the specification basis (Fig. 3b). |
| **T2 · Trace a fixed-precision trend** | Release-date points and a fit show how FLOP/byte moves across generations. The plot and fit report their counts separately (Fig. 1a). |
| **T3 · Find memory-rich chips** | Rank bandwidth or capacity in a release window. In 2022–2024, MI325X has 256 GB versus the datacenter/other median of 80 GB. |
| **T4 · Size a model's weights** | The planned estimator looks up total parameters, multiplies by bytes per weight, then divides by each chip's off-chip capacity and rounds up (Fig. 3b). |
| **T5 · Test compute versus bandwidth growth** | Growth fits all three measures on the same chips per precision. Toggle the screen to check sensitivity (Fig. 2a), or hold chip membership fixed across two formats. |
| **T6 · Locate a jump or drop** | Inspect specific releases on the time plot. Roofline helps explain how H200 can have a lower ridge than H100 at the same dense compute peak (Figs. 1a, 2b). |
| **T7 · Summarize vendor spread** | Set the same precision and release window, then compare named manufacturers' ranges, medians and counts. A single-chip group stays visible (Fig. 1b). |
| **T8 · Locate the positive YoY readings** | The two DDR lines share time and percent axes. The 0% reference lets the analyst compare when each series was first positive and how large the rises were (Fig. 3a). |
| **T9 · Quote an exact price change** | Select a month to read the exact change and matched-product count for both types. The readout repeats the low-sample warning from the plot (Fig. 3a). |

### What the estimates mean

Plot counts include eligible variants. Fits keep the earliest variant per manufacturer and rounded specification pair. Default precision rows cover different chip sets and release windows. FP8 and FP4 are sparse, and the fastest reported float mixes formats. We add screening and same-chip modes so readers can see how sensitive a conclusion is to those choices.

Hardware values are theoretical peaks. Roofline shows a modeled ceiling for a hypothetical workload, and the planned estimator gives a weights-only lower bound. The retail series describes changes in matched US listings and inherits catalog survivorship bias. Its separate tab keeps price inspection independent of hardware filters.

<p class="sources">Sources: <a href="https://epoch.ai/data/machine-learning-hardware">Epoch AI hardware</a>, <a href="https://epoch.ai/data/notable-ai-models">Epoch AI models</a>, <a href="https://memradar.com/data/">MemRadar</a> and NVIDIA configuration sources. Hardware revision: 2026-11-04-r2. Task wording follows our submitted D1.</p>

<footer class="page-foot"><span>RAMageddon · D2 draft</span><span>2 / 5</span></footer>
</section>

<section class="sheet figure-sheet" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Hardware Explorer</p>

## Figure 1. Find a chip and put it in context

<figure class="wide-figure explorer-figure" markdown="1">
<img src="figures/report-explorer.png" alt="Explorer scatterplot at dense FP16/BF16 with a fitted mean band, H200 specifications and a two-chip shortlist.">
<figcaption><strong>1a · Time and chip detail.</strong> In the datacenter/other cohort with all years and manufacturers and screening included, we inspect the H200 and shortlist the H100 and H200. The ratio plot shows 62 variants. The 50-spec fit is 1.16× per two years.</figcaption>
</figure>

<figure class="split-figure">
<img src="figures/report-vendors.png" alt="Vendor table showing counts, ranges on a log scale and median FLOP per byte for the 2022 to 2024 window.">
<figcaption><strong>1b · By manufacturer.</strong> At the same precision, restrict releases to 2022–2024. Of 31 variants, NVIDIA has 15 and Biren has one. Dots mark medians and lines span observed ranges.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 7495217 · r2</span><span>3 / 5</span></footer>
</section>

<section class="sheet figure-sheet" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Growth and Roofline</p>

## Figure 2. Test the trend and explain a chip difference

<figure class="stacked-figure" markdown="1">
<img src="figures/report-growth.png" alt="Growth dot-and-whisker plot with five precision rows, FP8 highlighted and screened rows excluded.">
<figcaption><strong>2a · Screen the Growth sample.</strong> Select FP8 and uncheck Include screened rows in Hardware trends. The FP8 FLOP/byte estimate moves from 1.30× (18 chips) to 1.00× (11 chips) per two years, with a 0.61–1.62× interval after exclusion.</figcaption>
</figure>

<figure class="stacked-figure" markdown="1">
<img src="figures/report-roofline.png" alt="H100 and H200 Roofline curves with the intensity slider at 250 FLOP per byte and exact ceiling cards.">
<figcaption><strong>2b · Move the workload slider.</strong> At 250 FLOP/byte and dense FP16/BF16, the H100 ceiling is bandwidth-limited at 837.5 TFLOP/s. The H200 reaches its compute ceiling of 989.5 TFLOP/s.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 7495217 · r2</span><span>4 / 5</span></footer>
</section>

<section class="sheet figure-sheet" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Prices and planned views</p>

## Figure 3. Price lookup and shortlist workflows

<figure class="wide-figure" markdown="1">
<img src="figures/report-prices.png" alt="DDR4 and DDR5 matched-product YoY lines with the exact values and counts for October 2026.">
<figcaption><strong>3a · Actual Prices view.</strong> Select October 2026 to read DDR4 at +106.66% (27 matched products) and DDR5 at +322.79% (61). The first positive published YoY readings are July 2025 for DDR4 and September 2025 for DDR5.</figcaption>
</figure>

<figure class="planned-figure">
<div class="plan-grid">
  <div class="plan-card">
    <p class="plan-label">Planned sketch · T1</p>
    <h3>Compare official configurations</h3>
    <p class="plan-input">Shortlist → Vera Rubin → dense FP16/BF16</p>
    <dl><dt>NVL72</dt><dd>208.3 FLOP/byte</dd><dt>HGX NVL8</dt><dd>181.8 FLOP/byte</dd></dl>
    <p class="plan-note">Show both published configurations and their source notes.</p>
  </div>
  <div class="plan-card">
    <p class="plan-label">Planned sketch · T4</p>
    <h3>Estimate weight memory</h3>
    <p class="plan-input">DeepSeek-V3 → storage format → 80 GB H100</p>
    <dl><dt>16-bit</dt><dd>1,342 GB · at least 17 chips</dd><dt>8-bit</dt><dd>671 GB · at least 9 chips</dd></dl>
    <p class="plan-note">Weights only. Serving also needs activation and KV cache memory.</p>
  </div>
</div>
<figcaption><strong>3b · Planned interaction sketches.</strong> The comparison will inherit the hardware shortlist and precision. The estimator will let the planner change storage format independently. Values are worked examples from the r2 inputs.</figcaption>
</figure>

<footer class="page-foot"><span>Prices capture · 7495217 · r2</span><span>5 / 5</span></footer>
</section>
