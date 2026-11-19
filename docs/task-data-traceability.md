# Task → data → view traceability (T1–T9)

Planning document for Deliverable 2. It checks that every task in the Deliverable 1 report can be answered with
the data we have, and which view serves it. The checks below use `2026-11-04-r2`. Fit counts come from
the [growth audit](audits/growth_rates.md). The [revision audit](audits/hardware-revision-2.md) compares them
with submitted D1. See [project direction](project-direction.md) for view ownership and implementation status.

## Feasibility at a glance

| Task | Persona | Status | Why |
| --- | --- | --- | --- |
| T1 FLOP/byte of shortlisted chips at our precision and configuration | P1 | Supported with caveats | Every chip with bandwidth and a format value has a ratio. Configuration differences exist only for NVIDIA flagships in our hand-entered table (Rubin 19.2 vs 22 TB/s; B200 7.7 vs 8.0 TB/s). For other vendors we only have Epoch's single row |
| T2 Is FLOP/byte at a fixed precision rising? | P1 | Supported with coverage limits | FP32: 64 chips, 2012–2025. Dense FP16/BF16: 50 chips, 2017–2026. FP8: 18 chips from 2022–2026 (11 with screened rows excluded). FP4: 11 chips from 2024–2026 |
| T3 Memory-rich chips for their year | P1 | Supported | The default segment has 100 dated variants with comparable capacity and 113 with comparable bandwidth. Use a filtered release window and show the median and count |
| T4 Chips needed to hold a model's weights | P1 | Supported with caveats | 635 models since 2012 have a parameter count (309 open-weight). Weights only, so it is a lower bound. Mixture-of-experts models report total parameters, and the result assumes one format for all weights |
| T5 Does compute outpace bandwidth at each precision? | P2 | Supported with caveats | R2 gives FP32 1.03×, FP16/BF16 1.16× and fastest reported float 1.72× (1.68× with flagged rows excluded). FP8 remains sensitive (1.30× → 1.00×) |
| T6 Chips where FLOP/byte jumped or fell | P2 | Supported | Official NVIDIA values give clean examples (H100 295 → H200 206 at FP16) |
| T7 Spread across vendors for chips of the same period | P2 | Supported with caveats | For 2022–2024 at dense FP16/BF16, 31 variants are plotted. NVIDIA contributes 15 and Biren contributes one. Use a common period and show each group's count |
| T8 When DDR4/DDR5 prices turned up | P2 | Supported | Matched index, 25 months per segment (Oct 2024–Oct 2026). DDR4 turned positive in Jul 2025, DDR5 in Sep 2025 (+6%). Says nothing about cause |
| T9 Exact change and product count | P2 | Supported | Every month has a value and its matched-product count, and low-count months are flagged |

The dataset can support all nine tasks. Growth, comparison, weights and prices need their teammate implementations before the full checklist can pass.

## Traceability matrix

| Task | User's question | Data and attributes | Data abstraction | Task abstraction (Lecture 2) | Possible view | Useful interaction | What the user can conclude |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | "Which of these 3–4 chips needs the most arithmetic per byte at BF16/FP8?" | Accelerators: name, FLOP/s per format, bandwidth; NVIDIA table: configuration | Items with derived quantitative ratio; configuration categorical | Discover · Lookup · Compare · values | Detail panel: dot plot of FLOP/byte for selected chips, one row per chip | Select chips in the main view; switch format; see both Rubin configurations as a range | Which candidates are hardest to keep busy at the precision they will actually run |
| T2 | "At BF16, are newer chips harder to feed than older ones?" | release date, FLOP/s (one format), bandwidth | Temporal position × derived quantitative | Discover · Browse · Identify · trend | **Main view**: scatter of FLOP/byte (log) vs release date | Precision selector; fit line with CI and n | Whether waiting for the next generation helps (at fixed FP16 it has barely changed) |
| T3 | "Which chips have unusually high bandwidth or capacity for when they came out?" | release date, bandwidth, capacity | Temporal × quantitative | Discover · Explore · Identify · outliers | Main view with y switched to bandwidth or capacity | Filter years; choose bandwidth or capacity; inspect the five highest and their difference from the sample median | Candidates for memory-heavy inference |
| T4 | "How many H100s or B200s just to hold DeepSeek-V3 at FP8?" | Models: parameters; chips: capacity; chosen format | Derived per model–chip–format combination (not stored) | Derive · Lookup · Compare · values | Small calculator inside the detail panel | Pick model and format; result for each selected chip, labeled "weights only, lower bound" | Whether capacity, not compute, sets the purchase size |
| T5 | "Is 'compute grows faster than bandwidth' true at each precision?" | release date, FLOP/s, bandwidth, format | Derived growth factor (diverging around 1×) | Discover · Browse · Compare · trends | Main view + growth panel (compute vs bandwidth per format, like Fig. 1b) | Precision selector; toggle unverified rows; vendor filter | The apparent gap changes with the precision definition and the composition of the sample |
| T6 | "Where did a generation jump or drop?" | chip, release date, FLOP/byte | Items on temporal axis | Discover · Locate · Identify · extremes | Main view | Filter by manufacturer or search for a release; inspect a labeled point or compare shortlisted values | Specific turning points to cite (H200, Rubin) |
| T7 | "Is one flagship representative, or do vendors spread widely?" | manufacturer, release date, FLOP/byte | Categorical × derived quantitative | Discover · Browse · Summarize · distribution | Manufacturer ranges and medians on a shared log scale | Use one precision and release window, then compare named groups with their counts | How wide the spread is around any headline chip |
| T8 | "When did DDR5 and DDR4 prices turn up, and by how much?" | MemRadar matched YoY %, segment, month | Temporal × quantitative (diverging around 0%) | Discover · Locate · Compare · trends | Separate price panel: two lines on one % axis with a zero line | Hover a month | Timing and size of the rise, without any causal claim |
| T9 | "What exact number can I quote for October 2026?" | YoY %, matched products, low-n flag | Single value | Present · Lookup · Identify · value | Same price panel | Tooltip with value and product count | A quotable number with its sample size (DDR5 +323%, 61 products) |

## Overlaps and priorities

- **One main view serves most tasks.** T2, T3, T5, T6 and T7 all read the same scatter of chips over time, with a
  different y-attribute, format or highlight. T1 and T4 share one detail panel. T8 and T9 share the price panel. So the
  nine tasks need about four views, not nine features.
- **T2 is T5 restricted to one format.** We keep both because the personas reach it differently (P1 starts from
  their own precision, P2 compares all formats), but they need no separate views.
- **Primary tasks: T5, T2, T1.** They answer the central question.
  **Secondary: T3, T4, T6, T7.** **Context: T8, T9.** If time runs short, the price panel and the T4 calculator are the
  first things to simplify.

## Caveats the interface must show

1. Peak specifications, not measured performance. A high FLOP/byte does not prove a workload is memory-bound (roofline).
2. FP8 and FP4 fits use 18 and 11 chips. Excluding rows on the eight-record screen leaves 11 eligible FP8 chips and a 1.00× estimate. Show n and the interval, and let users toggle the screen.
3. “Fastest reported float per chip” mixes formats over time. Show the format used for each chip.
4. Chips needed = weights only (lower bound).
5. Price changes are matched-product medians for Amazon listings, with no causal link to the hardware data.

## Team integration checklist

Run after the feature PRs land. Record the commit, `2026-11-04-r2` snapshot, browser and viewport, and any open issue beside the failed row. Start from a fresh hardware route without `?demo=1`. Unless specified, use datacenter/other, all dates and vendors, with screened rows included. Run the Node and two Chrome suites from the [D2 rerun notes](../deliverables/d2/explorer.md#browser-rerun), then exercise the complete flows below.

| Pass | Test | Expected result |
| --- | --- | --- |
| ☐ | **T1** Shortlist H100 SXM5 80GB, H200 SXM and Vera Rubin. Inspect dense FP16/BF16, switch to FP8, and compare official configurations. | H100/H200 show 295.4/206.1 FLOP/byte at dense FP16/BF16 and 590.7/412.3 at FP8. Rubin NVL72/HGX NVL8 show 19.2/22 TB/s and 208.3/181.8 dense FP16 FLOP/byte, with sources and the HGX basis caveat. B200's Epoch 7.7 and official 8.0 TB/s have distinct labels. |
| ☐ | **T2** Read the fixed-precision trend and change the hardware cohort. | Dense FP16/BF16 shows 62 plotted variants and 50 fitted specs at 1.16× per two years (1.03–1.31×). FP32 is 1.03× (n = 64, 0.91–1.17×). Filters update the fit and its scope together. |
| ☐ | **T3** Rank capacity and bandwidth for 2022–2024. | MI325X leads capacity at 256 GB versus an 80 GB median (44 variants). B200 leads snapshot bandwidth at 7.7 TB/s versus 1.64 TB/s (45 variants). MI308X can appear for capacity, with bandwidth unavailable. |
| ☐ | **T4** Find DeepSeek-V3 and change weight storage format. | 16/8/4-bit weights are 1,342/671/335.5 GB. An 80 GB H100 needs at least 17/9/5 chips. Corrected MTIA v1 and v2 need 21/11/6 and 11/6/3. Check exact divisibility, missing parameters, and unavailable off-chip capacity for Groq or Trainium3. Format choice stays independent of compute precision. |
| ☐ | **T5** Compare Growth across formats, then exclude screened rows and use shared-sample mode. | FP32, dense FP16/BF16, FP8, FP4 and fastest float ratios are 1.03/1.16/1.30/1.22/1.72× (n = 64/50/18/11/86). Dense FP16/BF16 compute and bandwidth are 1.96× and 1.69× on the same chip IDs. FP8 with screening exclusions is 1.00× (n = 11, 0.61–1.62×). Reset for shared FP32/tensor16 (n = 36, 1.09/1.23×) and tensor16/FP8 (n = 17, 0.86/1.28×). Check intervals and graceful empty or same-date samples against the [growth audit](audits/growth_rates.md). |
| ☐ | **T6** Trace a drop across named releases. | H100 to H200 is 295.4 → 206.1 FLOP/byte at dense FP16/BF16. Both have 989.5 TFLOP/s and bandwidth rises from 3.35 to 4.8 TB/s. |
| ☐ | **T7** Compare manufacturer ranges in 2022–2024 at dense FP16/BF16. | Of 31 plotted variants, NVIDIA spans 37.0–403.2 FLOP/byte (n = 15), AMD spans 185.0–246.7 (n = 3), and Biren is a single 624.4 point. Meta's corrected median is 577.6 (n = 2). |
| ☐ | **T8** Locate the first positive matched YoY month for DDR4 and DDR5. | DDR4 July 2025 at +13.70%, DDR5 September 2025 at +6.14%. Both use the same percent scale with a 0% line. Interpret as matched US retail listings and disclose catalog survivorship. |
| ☐ | **T9** Look up a month and a low-count reading by pointer and keyboard. | October 2026 DDR5 is +322.79% (61 products) and DDR4 is +106.66% (27). April 2025 DDR4 is −20.85% (16, low sample). Show MemRadar attribution and count alongside value. |
| ☐ | **Linked views and shortlist** Change precision, segment, inclusive years, vendor and screen. Navigate away and back. Filter out selected chips, reset filters, and remove or clear chips. | Updates reach Explorer and Growth and the shared arithmetic precision reaches comparison. Ordered chip IDs survive filters, reset and navigation. Check empty, one-chip and multi-chip states. Changing hardware settings leaves the RAM price view's controls and numbers alone. |
| ☐ | **Guides and Roofline** Preview and apply each of the four starting questions, customize a filter and undo. Open Roofline from the H100/H200 guide and move the intensity slider. | Preview leaves the current view as it is. Apply reaches the intended linked state, the bandwidth guide adds the pair, and undo restores previous filters, grouping and shortlist. At 250 FLOP/byte, H100 is bandwidth-limited at 837.5 TFLOP/s while H200 is compute-limited at 989.5. At 1,000 both are compute-limited at 989.5. Missing FP4 clears stale outputs and announces the reason. |
| ☐ | **Share** Copy a filtered, grouped comparison state with an ordered shortlist and open it in a fresh browser context. Try manual copy with clipboard access denied. | Active tab, grouping, metric, precision, dates, vendor, segment, screen and chip IDs round-trip. View-local controls such as model/storage and Roofline start from their defaults. |
| ☐ | **Encodings and access** Check one desktop and 390/320 CSS px touch layouts, keyboard-only operation and a screen reader. | Units and precision labels agree across views. Log scales and reference lines are labeled. Color has a redundant cue. Focus is visible and predictable, exact values are reachable without hover, status updates read correctly, and controls and tables remain usable without page-level horizontal overflow. |
