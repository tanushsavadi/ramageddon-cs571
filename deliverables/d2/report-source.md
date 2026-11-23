<!--
Build from the repository root: .venv/bin/python deliverables/d2/build_report.py
Requires python-markdown, Google Chrome or CHROME_BIN, and Poppler pdfinfo.
Rubric checked against the COMPSCI 571 D2 handout in Gradescope (course 1389373).
Suggested Gradescope tags: Q1 and Q2 → 1. Q3 → 3–5. Q4 → 2.
Figures are Chrome captures of the integrated dashboard and the frozen 2026-11-04-r2 snapshot.
See integration-checks.md for the exact capture revision.
-->

<section class="sheet text-sheet" markdown="1">
<header class="cover" markdown="1">
<p class="eyebrow">COMPSCI 571 · Deliverable 2 · Dashboard prototype</p>

# RAMageddon

<p class="subtitle">When Moore Met the Memory Wall</p>
<p class="byline">Tanush Savadi · Gaurang Patil · Aarya Doshi</p>
</header>

We built a dashboard to see whether AI accelerator compute has outpaced memory bandwidth at different precisions. The ML infrastructure planner needs a shortlist. The semiconductor analyst needs trends and exact numbers to quote. We use Epoch AI hardware and models with our r2 corrections, plus MemRadar retail prices.

## Q1. Views and visual representations

**Hardware Explorer (Fig. 1).** Each point is a named accelerator variant. Horizontal position is release date and vertical position is compute per byte, peak compute, off-chip bandwidth or capacity, on a fixed log scale for each metric. Hue groups manufacturers, hollow points flag screened specifications, and rings show selected chips. The ratio view adds a fitted line and mean band. **By manufacturer** aligns range lines and median dots on one log axis with counts. Capacity and bandwidth also have ranked tables.

**Growth (Fig. 2a).** Precision rows align fitted two-year growth factors on a log scale with 1× as no change. Circles, squares and diamonds distinguish peak compute, bandwidth and FLOP/byte. Whiskers show approximate 95% intervals. The shared modes compare two formats on the same chips. The Explorer's **Roofline** panel (Fig. 3a) uses log axes and solid or dashed lines for theoretical workload ceilings. Open marks show each chip's ridge and filled marks show the ceiling at the selected intensity.

**Chip comparison and model weights (Figs. 3b, 3c).** Each shortlist row aligns dots for FLOP/byte, compute, bandwidth and capacity. Each measure has its own log scale. Circles show Epoch data and diamonds show official NVIDIA configurations. The estimator shows decimal GB for a named model, then uses bars and labeled counts to compare the minimum chips needed.

**RAM Prices (Fig. 2b).** Two lines show matched-product median year-over-year changes on one linear percent scale with a 0% line. DDR4 uses a solid line and circles, DDR5 uses a dashed line and squares, and hollow triangles flag fewer than 20 matches. A month readout gives exact values and counts.

## Q2. Interaction and navigation

In **Hardware trends**, pick a precision and metric, then filter by manufacturer, segment, year or screening. A guided question lets us preview, apply and undo a preset. Hover or focus a point for exact specs, search by name, and click, tap or press Enter on a point to add or remove it from the shortlist.

The hardware filters update Explorer and Growth together. Activating a Growth row changes Explorer precision, and the precision buttons update Growth highlighting. Select **Comparison sample** in Growth to hold the chips constant across two formats. The shortlist survives filter changes and supplies chips to Roofline, which has local precision and intensity controls. A share link restores the tab, hardware filters and ordered shortlist.

Open **Chip comparison** to see the shortlist in its original order at the shared arithmetic precision. Select a chip or use arrow keys to inspect named configurations and source links. Search for a model and choose a weight storage format independently. In **RAM price context**, select a month by click, keyboard or menu to update both DDR readouts independently of hardware settings.

<footer class="page-foot"><span>RAMageddon · Deliverable 2</span><span>1 / 5</span></footer>
</section>

<section class="sheet text-sheet" markdown="1">
<p class="eyebrow">COMPSCI 571 · Design rationale</p>

## Q4. Why these choices fit our D1 tasks

We use common position when the reader needs to judge magnitude. The Explorer's fixed metric scales keep a change in precision from looking bigger just because the axis changed. That leaves some open space for narrow samples. Growth adapts its labeled log scale so wide intervals stay visible. We show exact values and counts when a reader needs to look up or quote a result.

| D1 task | How the prototype supports it |
| --- | --- |
| **T1 · Compare shortlisted chips** | Aligned dots compare peak specs at one precision. Named per-GPU configurations and source links explain why Rubin can fall on either side of H200 (Fig. 3b). |
| **T2 · Trace a fixed-precision trend** | Release-date points and a fit show how FLOP/byte moves across generations. The plot and fit report their counts separately (Fig. 1a). |
| **T3 · Find memory-rich chips** | Rank bandwidth or capacity in a release window. In 2022–2024, MI325X has 256 GB versus the datacenter/other median of 80 GB. |
| **T4 · Size a model's weights** | Choose a model and storage format. We multiply total parameters by bytes per weight and round the weight-to-capacity ratio up to give a minimum chip count (Fig. 3c). |
| **T5 · Test compute versus bandwidth growth** | Growth fits all three measures on the same chips per precision. Toggle the screen to check sensitivity (Fig. 2a), or hold chip membership fixed across two formats. |
| **T6 · Locate a jump or drop** | Inspect specific releases on the time plot. Roofline helps explain how H200 can have a lower ridge than H100 at the same dense compute peak (Figs. 1a, 3a). |
| **T7 · Summarize vendor spread** | Set the same precision and release window, then compare named manufacturers' ranges, medians and counts. A single-chip group stays visible (Fig. 1b). |
| **T8 · Locate the positive YoY readings** | The two DDR lines share time and percent axes. The 0% reference lets the analyst compare when each series was first positive and how large the rises were (Fig. 2b). |
| **T9 · Quote an exact price change** | Select a month to read the exact change and matched-product count for both types. The readout repeats the low-sample warning from the plot (Fig. 2b). |

### What the estimates mean

Plot counts include eligible variants. Fits keep the earliest variant per manufacturer and rounded specification pair. Default precision rows cover different chip sets and release windows. FP8 and FP4 are sparse, and the fastest reported float mixes formats. We add screening and same-chip modes so readers can see how sensitive a conclusion is to those choices.

Hardware values are theoretical peaks. Roofline gives a modeled ceiling. Weight counts are a lower bound and leave out serving memory and format compatibility. The retail series tracks matched US listings and is subject to catalog survivorship bias. The separate Prices tab keeps this context independent of the hardware filters.

<p class="sources">Sources: <a href="https://epoch.ai/data/machine-learning-hardware">Epoch AI hardware</a>, <a href="https://epoch.ai/data/ai-models">Epoch AI models</a>, <a href="https://memradar.com/data/">MemRadar</a> and NVIDIA configuration sources. Hardware revision: 2026-11-04-r2. Task wording follows our submitted D1.</p>

<footer class="page-foot"><span>RAMageddon · Deliverable 2</span><span>2 / 5</span></footer>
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

<footer class="page-foot"><span>Dashboard captures · 2026-11-04-r2</span><span>3 / 5</span></footer>
</section>

<section class="sheet figure-sheet" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Growth and RAM Prices</p>

## Figure 2. Compare growth and look up prices

<figure class="stacked-figure" markdown="1">
<img src="figures/report-growth.png" alt="Growth dot-and-whisker plot with five precision rows, FP8 highlighted and screened rows excluded.">
<figcaption><strong>2a · Screen the Growth sample.</strong> Uncheck Include screened rows. The FP8 FLOP/byte fit goes from 1.30× (18 chips) to 1.00× (11) per two years, with a 0.61–1.62× interval.</figcaption>
</figure>

<figure class="stacked-figure" markdown="1">
<img src="figures/report-prices.png" alt="DDR4 and DDR5 matched-product YoY lines with exact values and counts for October 2026.">
<figcaption><strong>2b · Inspect October 2026.</strong> DDR4 is +106.66% (27 matches) and DDR5 is +322.79% (61). The first positive readings are July 2025 for DDR4 and September 2025 for DDR5.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 2026-11-04-r2</span><span>4 / 5</span></footer>
</section>

<section class="sheet figure-sheet chip-figures" markdown="1">
<p class="eyebrow">Q3. Prototype figures · Chip planning</p>

## Figure 3. Compare chips and size a model

<figure class="roofline-figure" markdown="1">
<img src="figures/report-roofline.png" alt="H100 and H200 Rooflines at the chosen workload intensity of 250 FLOP per byte.">
<figcaption><strong>3a · Move the workload slider.</strong> At 250 FLOP/byte in dense FP16/BF16, H100 is bandwidth-limited at 837.5 TFLOP/s. H200 is compute-limited at 989.5 TFLOP/s.</figcaption>
</figure>

<figure class="wide-figure" markdown="1">
<img src="figures/report-comparison.png" alt="Four comparison measures for shortlisted accelerators, with Epoch circles and official diamonds.">
<figcaption><strong>3b · Compare configurations.</strong> At dense FP16/BF16, Rubin NVL72 and HGX NVL8 show 208.3 and 181.8 FLOP/byte. Those per-GPU values fall on either side of H200's 206.1. B200 shows 7.7 TB/s from Epoch and 8.0 TB/s from NVIDIA.</figcaption>
</figure>

<figure class="wide-figure" markdown="1">
<img src="figures/report-weights.png" alt="DeepSeek-V3 model lookup, independent weight storage control and minimum chip counts.">
<figcaption><strong>3c · Change weight storage.</strong> DeepSeek-V3 needs 1,342 GB at 16-bit (at least 17 H100s). The 8-bit choice gives 671 GB (at least nine H100s). Both estimates cover weights only.</figcaption>
</figure>

<footer class="page-foot"><span>Dashboard captures · 2026-11-04-r2</span><span>5 / 5</span></footer>
</section>
