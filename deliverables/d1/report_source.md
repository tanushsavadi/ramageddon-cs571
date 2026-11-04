<!--
Deliverable 1 source. Edit this file, then rebuild the PDF with:
    .venv/bin/python scripts/build_d1.py
Pages 1-2 are text, pages 3-4 are figures. The build fails if the PDF is not exactly 4 pages.
Every number below comes from data/processed/, docs/audits/growth_rates.md or figures/fig_numbers.json.
-->

<header class="title-block">
<h1>RAMageddon: When Moore Met the Memory Wall</h1>
<p class="subtitle">COMPSCI 571 Semester Project, Deliverable 1: Data, Users, Tasks, and Data/Task Abstraction</p>
<p class="team">Team: Tanush Savadi, Gaurang Patil, Aarya Doshi</p>
</header>

For decades, Moore's Law (transistor counts doubling roughly every two years [8]) has been shorthand for steady hardware progress. Computer architects have also warned about a "memory wall": processors get faster more quickly than memory can feed them [7]. One widely cited estimate for AI hardware puts peak server FLOP/s growth at 3.0× every two years over the last 20 years, against 1.6× for DRAM bandwidth [5]. **Our question is whether AI accelerator compute has really outpaced memory bandwidth, and whether the answer changes with numerical precision** (FP32, dense FP16/BF16, FP8, FP4). A second, smaller view shows the recent jump in consumer memory prices as market context; our data cannot say what caused it.

## Q1. Dataset Description

**What we use.** Our core dataset is **Epoch AI's Machine Learning Hardware** table [1]: 183 accelerators (GPUs, TPUs and other AI chips) from 21 manufacturers, 165 of them with a release date between June 2008 and September 2026. Of its 40 columns we use release date, manufacturer, memory capacity and bandwidth, and peak FLOP/s per number format (FP32 for 127 chips, dense FP16/BF16 tensor for 71, FP8 for 30, FP4 for 21). We add two supporting sources. **Epoch AI's Notable AI Models** table [2] lists 1,092 models with publication date and parameter count (728 filled). We use it only to turn parameter counts into weight sizes that we can compare with chip memory. **MemRadar** [3] gives monthly median retail prices for DDR4 (Nov 2019 to Oct 2026) and DDR5 (Jun 2022 to Oct 2026) memory on Amazon. It also publishes a matched-product index that compares each product with its own price a year earlier (Oct 2024 to Oct 2026). Finally, we hand-entered official NVIDIA per-GPU specifications for eight flagship GPUs, V100 through Rubin [4], to check Epoch's values.

**What it represents and who made it.** All sources are public and none of the data is personal. The Epoch tables are research datasets compiled from vendor datasheets and papers (CC BY 4.0). MemRadar is a public tracker built on licensed Amazon price history. Hardware rows are *manufacturer peak specifications*, not measured performance.

**Why it is interesting.** The memory-wall gap is usually quoted as a single growth rate. When we fit trends ourselves (Figure 1), the answer depended on precision. At the lowest floating-point precision each chip supports, peak FLOP/s per byte of bandwidth grew 1.67× per two years (n = 87). At a fixed precision it barely moved (FP32 0.98×, dense FP16/BF16 1.13×), so a single headline number hides how much the answer depends on precision. On the consumer side, the same DDR5 kits cost a median 323% more in October 2026 than a year earlier (61 products, Figure 2).

**Scope and limits.** 143 dated chips have a bandwidth value and at least one floating-point rate. They come from 16 manufacturers and cover four formats, enough for trend, comparison and outlier analysis. We never mix integer TOP/s with FLOP/s. Epoch's NVIDIA values match NVIDIA's dense (non-sparse) specs. Eight other-vendor rows have FP8 rates that are not the usual 2× their FP16 rate (TPU v8i lists 9×), so they may be sparse or mislabeled. Dropping them leaves the FP16 and lowest-precision trends nearly unchanged, but the FP8-only trend falls from 1.40× to 1.00×, so we do not yet rely on the FP8 and FP4 fits. We dropped four rows whose bandwidth is not comparable off-chip memory bandwidth: two MetaX MXC500 entries with a likely 10× unit error, the Groq LPU's on-chip SRAM, and Tesla's Dojo D1, which lists no off-chip memory. The 18 undated chips, mostly announced or roadmap parts, are left out of trends. Even NVIDIA's own pages disagree: Rubin is listed at 19.2 TB/s and at 22 TB/s, giving 208 or 182 FLOP/byte at dense FP16. MemRadar covers Amazon listings only, and its catalog has survivorship bias, so we quote its matched index rather than ratios of monthly medians.

## Q2. User Identification

These are proposed personas built around questions our data can answer. We have not interviewed or observed real users.

<div class="persona-table" markdown="1">

| | **P1: ML infrastructure planner** | **P2: Semiconductor technology analyst** |
|---|---|---|
| **Background** | Runs the shared GPU cluster for a university research-computing group. Knows FLOP/s, HBM and batch size, and reads vendor datasheets. Not a chip designer. | Writes about chips and AI infrastructure for an industry newsletter. Comfortable with log scales and growth rates, but has no hardware engineering training. |
| **Motivation and goals** | Choose the next accelerator purchase for LLM training (BF16) and inference (FP8). Avoid paying for compute that memory bandwidth or capacity cannot keep busy. | Check widely repeated claims ("compute grows 3× per two years, memory 1.6×"; "RAM prices have quadrupled") before publishing, and find a defensible number to quote. |
| **Context of use** | At a desk during the yearly procurement cycle, comparing a shortlist over several days and sharing views with a faculty committee. | On a deadline, while drafting an article. Needs a quick overview, then exact values with sample sizes. |
| **Challenges** | Vendors quote peak numbers in different formats and configurations (dense vs. sparse, per GPU vs. per rack), and spec pages can disagree. | It is easy to compare numbers that measure different things (INT vs. FP, unmatched price medians), and tempting to read cause into timing. |
| **Tasks** | Compare chips' compute per byte at a chosen precision; check memory against model size (T1–T4, Q3). | Test the memory-wall claim per precision; date and size the DDR price rise (T5–T9, Q3). |

</div>

## Q3. Task Identification

We first wrote each task the way the user would say it. Q4 translates them into abstract tasks.

**P1, planner** (goal: buy chips that will not sit idle waiting on memory for the workloads we run).
**T1** Compare how many FLOPs each byte of bandwidth has to feed on our shortlisted chips at the precision we would actually run (BF16 or FP8), and check whether that number changes between official configurations, since it tells us how hard each chip is to keep busy. **T2** At that fixed precision, see whether newer generations need more arithmetic per byte than older ones, to judge whether waiting for the next generation makes the memory problem better or worse. **T3** Find chips that are unusually memory-rich (bandwidth or capacity) for their release year, as candidates for memory-heavy inference. **T4** Work out how many of a given chip we need just to hold a large open model's weights at FP16 versus FP8. For example, DeepSeek-V3's 671B parameters need about 1.34 TB at FP16 and 0.67 TB at FP8 for the weights alone. That is a lower bound, since serving also needs memory for activations and the KV cache, but it already shows that capacity, not compute, may set how many chips we buy.

**P2, analyst** (goal: publish an accurate statement about the memory wall and about memory prices).
**T5** Test whether "compute grows faster than bandwidth" holds at each fixed precision, or only when lower-precision formats are counted, because that decides which version of the claim can be published. **T6** Pinpoint the chips where compute per byte jumped or fell. For example, NVIDIA's H200 dropped to 206 FLOP/byte at FP16 from the H100's 295 because it added bandwidth without adding compute. **T7** Summarize how spread out compute per byte is across vendors among chips released around the same time, so that one flagship is not presented as the trend. **T8** Find when same-product DDR5 and DDR4 prices turned upward year over year and compare the size of the two rises, to see whether both generations moved together and how large a rise can fairly be reported. **T9** Look up the exact year-over-year change for a month and how many products it is based on, so it can be quoted.

## Q4. Data and Task Abstraction

**Data abstraction.** In Lecture 2's terms, all of our data are **tables**: items in rows, attributes in columns (Figure 3). The items are accelerators (183), AI models (1,092) and segment-months of retail prices. Every item has a **temporal position** (release date, publication date or month). The attributes are **categorical** (manufacturer, chip type, segment, spec flag, open weights), **ordinal** (number format, ordered by bits per value from FP32 down to FP4; Epoch's confidence label) and **quantitative** (capacity, bandwidth, FLOP/s per format, parameters, prices). Most quantities are **sequential**, and several span three or more orders of magnitude (bandwidth 0.03–23 TB/s, peak compute 0.6–40,300 TFLOP/s), so we plan log scales. Two are **diverging**: price change around 0% and growth factors around 1×. Our key **derived attribute** is

<p class="formula">compute-to-bandwidth ratio (FLOP/byte) = peak FLOP/s ÷ memory bandwidth (byte/s),</p>

computed separately for each precision. Lecture 2 names this action *produce → derive*. The ratio puts two attributes with different units into one comparable number, which also means we never need a dual axis. In roofline terms [6] it is the chip's *ridge point*. A kernel is memory-bound only if its own arithmetic intensity falls below that point. So a higher ratio means more workloads *could* be limited by bandwidth, but it does not show that any particular application is. We will say this in the dashboard. Other derived attributes are model weight size (parameters × 2, 1 or 0.5 bytes) and growth per two years from a log-linear fit. The number of chips needed to hold a model's weights (weights ÷ chip capacity, rounded up) is not an attribute of either table. It is computed on demand for the model, chip and format a user picks. We do not rely on **links** between items. Only 369 of the 1,092 models list their training hardware, and many list only a family name such as "NVIDIA A100". We therefore keep the tables separate and align them on the time axis; T4 pairs a model and a chip at query time, which needs no stored join. A small fourth table holds our hand-entered NVIDIA specs, one row per official configuration (e.g. Rubin NVL72 vs. HGX), which we use to check Epoch's values and for T1.

**Task abstraction.** Figure 4 maps each domain task to Brehmer and Munzner's {action, target} pairs from Lecture 2 [9], at the analyze, search and query levels. Most tasks are *discover* tasks. P1 starts from known chips, so their tasks begin with *lookup* (T1, T4). P2 starts from the whole dataset and *browses* or *locates* (T5 to T8). The targets are mainly **trends** (T2, T5, T8), **outliers** and **extremes** (T3, T6), a **distribution** (T7) and single **values** (T1, T4, T9). Two consequences guide our design for Deliverable 2. First, nearly every task conditions on a number format, so precision must act as one shared filter across all views. Second, T5 and T7 need the full set of chips while T1 and T4 need a few named ones, so the dashboard needs both an overview and details on demand.

<div class="refs" markdown="1">

**References.** [1] Epoch AI, "Data on Machine Learning Hardware," epoch.ai/data/machine-learning-hardware, CC BY 4.0, retrieved Nov 4, 2026. [2] Epoch AI, "Data on Notable AI Models," epoch.ai/data/ai-models, CC BY 4.0, retrieved Nov 4, 2026. [3] MemRadar, Memory Price Index and monthly data, memradar.com/price-index and memradar.com/data, retrieved Nov 4, 2026. [4] NVIDIA product pages (A100, H100, H200, HGX, DGX B200, GB200/GB300 NVL72, Vera Rubin NVL72) and V100 datasheet, nvidia.com, accessed Nov 4, 2026. [5] A. Gholami, Z. Yao, S. Kim, C. Hooper, M. W. Mahoney, K. Keutzer, "AI and Memory Wall," *IEEE Micro*, 2024 (arXiv:2403.14123). [6] S. Williams, A. Waterman, D. Patterson, "Roofline: An Insightful Visual Performance Model for Multicore Architectures," *Commun. ACM* 52(4), 2009. [7] W. A. Wulf, S. A. McKee, "Hitting the Memory Wall: Implications of the Obvious," *ACM SIGARCH Comput. Archit. News* 23(1), 1995. [8] G. E. Moore, "Progress in Digital Integrated Electronics," *IEEE IEDM*, 1975. [9] M. Brehmer, T. Munzner, "A Multi-Level Typology of Abstract Visualization Tasks," *IEEE TVCG* 19(12), 2013; N. Mahyar, Lecture 2: "Data and Task Abstraction," Fall 2026.

</div>

<div class="pagebreak"></div>

<figure class="fig">
<img src="../../figures/fig1_flop_per_byte.svg" alt="Figure 1: compute-to-bandwidth ratio over time by precision, and compute vs bandwidth growth rates">
<figcaption><b>Figure 1. Whether compute outpaces bandwidth depends on the precision we count (preliminary).</b> Data: Epoch AI ML Hardware [1], snapshot of Nov 4, 2026. All values are manufacturer <i>theoretical peaks</i> per chip. NVIDIA rows match NVIDIA's dense specs [4]; 8 other-vendor rows with unusual FP8/FP16 ratios are not yet verified. Sample: datacenter chips with a release date and a value for that format, 2012–2026. Spec-identical variants are counted once, and the four non-comparable bandwidth rows from Q1 are excluded. Missing values are dropped, never set to zero, so each format uses a different set of chips. (a) FLOP/byte = peak FLOP/s ÷ memory bandwidth (byte/s), log axis shared across panels. (b) Growth per two years for compute and bandwidth on the same chips. The bottom row uses each chip's lowest-precision float format, so it mixes formats over time. Fits are unweighted OLS on log values and describe the listed chips, not market volume. FP8 and FP4 have few chips, hence the wide intervals, and they are not robust: without the 8 unverified rows the FP8 FLOP/byte trend drops from 1.40× to 1.00× (n = 11). The FP16 (1.13×) and lowest-precision (1.67× → 1.62×) results barely change (docs/audits/growth_rates.md).</figcaption>
</figure>

<figure class="fig">
<img src="../../figures/fig2_ddr_prices.svg" alt="Figure 2: year-over-year change in same-product DDR4 and DDR5 retail prices">
<figcaption><b>Figure 2. Consumer memory prices, a secondary market-context view.</b> Median change in each product's Amazon price versus the same month a year earlier, over products priced in both months (MemRadar matched-product index [3], Oct 2024 – Oct 2026). Labels give the October 2026 value and the number of matched products. Hollow markers are months MemRadar flags as having fewer than 20 matched products. We show it as market context only; it says nothing about what caused the rise.</figcaption>
</figure>

<div class="pagebreak"></div>

<figure class="fig fig-table">
<figcaption class="above"><b>Figure 3. Data abstraction: items, attributes and attribute types</b> (counts from our cleaned tables; † = derived by us).</figcaption>

<table class="abstraction">
<thead><tr><th>Table (items)</th><th>Attribute</th><th>Type (Lecture 2)</th><th>Range or levels</th></tr></thead>
<tbody>
<tr><td rowspan="9"><b>Accelerators</b><br>183 chips<br>(165 with a release date)</td><td>Release date</td><td>Temporal position; quantitative, sequential</td><td>Jun 2008 – Sep 2026</td></tr>
<tr><td>Manufacturer; chip type</td><td>Categorical</td><td>21 manufacturers; GPU, TPU, NPU, …</td></tr>
<tr><td>Segment</td><td>Categorical</td><td>datacenter 148, consumer/workstation 35</td></tr>
<tr><td>Memory capacity; memory bandwidth</td><td>Quantitative, sequential</td><td>0.13–432 GB; 0.03–23.3 TB/s</td></tr>
<tr><td>Peak FLOP/s at FP32, FP16/BF16, FP8, FP4</td><td>Quantitative, one attribute per format</td><td>reported by 127 / 71 / 30 / 21 chips</td></tr>
<tr><td>Number format</td><td>Ordinal</td><td>FP32 &gt; TF32 &gt; FP16 &gt; FP8 &gt; FP4 (bits per value)</td></tr>
<tr><td>Spec flag</td><td>Categorical</td><td>suspected unit error, on-chip SRAM, no off-chip memory (4 rows)</td></tr>
<tr><td>FLOP/byte per format †</td><td>Quantitative, sequential (log)</td><td>2 to 1,875 FLOP/byte</td></tr>
<tr><td>Growth per 2 years †</td><td>Quantitative, diverging around 1×</td><td>FLOP/byte: 0.98× (FP32) to 1.67× (lowest float format)</td></tr>
<tr><td rowspan="4"><b>AI models</b><br>1,092 models</td><td>Publication date</td><td>Temporal position</td><td>1950 – Oct 2026 (we focus on 2012 onward)</td></tr>
<tr><td>Parameters</td><td>Quantitative, sequential</td><td>728 filled</td></tr>
<tr><td>Open weights; confidence</td><td>Categorical; ordinal</td><td>Yes / No / unknown; Speculative &lt; Likely &lt; Confident</td></tr>
<tr><td>Weight size at FP16 / FP8 / 4-bit †</td><td>Quantitative</td><td>parameters × 2 / 1 / 0.5 bytes (weights only, a lower bound)</td></tr>
<tr><td><b>NVIDIA official specs</b><br>10 rows</td><td>Configuration; dense FP16/FP8/FP4 FLOP/s; bandwidth</td><td>Categorical; quantitative</td><td>8 GPUs, V100 to Rubin; Rubin NVL72 vs. HGX</td></tr>
<tr><td rowspan="3"><b>Memory prices</b><br>segment × month</td><td>Segment; month</td><td>Categorical; temporal position</td><td>DDR4, DDR5; Nov 2019 – Oct 2026</td></tr>
<tr><td>Median $/GB; products tracked</td><td>Quantitative</td><td>levels over a changing product set</td></tr>
<tr><td>Matched year-over-year change; matched products</td><td>Quantitative, diverging around 0%; quantitative</td><td>Oct 2024 – Oct 2026; DDR5 −21% to +406%</td></tr>
</tbody>
</table>
<p class="note">Dataset type: flat tables with no stored links between items, aligned on the time axis rather than joined. Chips needed to hold a model (⌈weight size ÷ chip capacity⌉) belongs to a model–chip–format combination the user picks, so it is computed on demand, not stored in either table.</p>
</figure>

<figure class="fig fig-table">
<figcaption class="above"><b>Figure 4. Task abstraction: persona → domain task (Q3) → {action, target} (Brehmer and Munzner, Lecture 2).</b></figcaption>

<table class="tasks">
<thead><tr><th>Persona</th><th>Domain task</th><th>Analyze</th><th>Search</th><th>Query</th><th>Target</th><th>Attributes used</th></tr></thead>
<tbody>
<tr><td rowspan="4">P1 planner</td><td>T1 FLOP/byte of shortlisted chips at our precision and configuration</td><td>Discover</td><td>Lookup</td><td>Compare</td><td>Values (derived)</td><td>chip, configuration, FLOP/s per format, bandwidth</td></tr>
<tr><td>T2 Is FLOP/byte at a fixed precision rising across generations?</td><td>Discover</td><td>Browse</td><td>Identify</td><td>Trend</td><td>release date, FLOP/byte (one format)</td></tr>
<tr><td>T3 Unusually memory-rich chips for their year</td><td>Discover</td><td>Explore</td><td>Identify</td><td>Outliers</td><td>release date, bandwidth, capacity, FLOP/s</td></tr>
<tr><td>T4 Chips needed to hold a model's weights at FP16 vs. FP8</td><td>Derive</td><td>Lookup</td><td>Compare</td><td>Values (derived)</td><td>parameters, bytes per value, capacity</td></tr>
<tr><td rowspan="5">P2 analyst</td><td>T5 Does compute outpace bandwidth at each fixed precision?</td><td>Discover</td><td>Browse</td><td>Compare</td><td>Trends (by format)</td><td>release date, FLOP/s, bandwidth, format</td></tr>
<tr><td>T6 Chips where FLOP/byte jumped or fell</td><td>Discover</td><td>Locate</td><td>Identify</td><td>Extremes, features</td><td>chip, release date, FLOP/byte</td></tr>
<tr><td>T7 Spread of FLOP/byte across vendors for chips of the same period</td><td>Discover</td><td>Browse</td><td>Summarize</td><td>Distribution</td><td>manufacturer, release date, FLOP/byte</td></tr>
<tr><td>T8 When DDR4/DDR5 prices turned up; size of each rise</td><td>Discover</td><td>Locate</td><td>Compare</td><td>Trends, features</td><td>segment, month, matched change</td></tr>
<tr><td>T9 Exact change and product count to quote</td><td>Present</td><td>Lookup</td><td>Identify</td><td>Value</td><td>segment, month, matched change, products</td></tr>
</tbody>
</table>
<p class="note">How this guides Deliverable 2 (not yet designed): trend targets (T2, T5, T8) suggest position along a common time axis. The distribution target (T7) suggests a dot or strip plot per period. Value targets (T1, T4, T9) need details on demand. Number format filters every view.</p>
</figure>
