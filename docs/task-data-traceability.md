# Task → data → view traceability (T1–T9)

Planning document for Deliverable 2. It checks that every task in the Deliverable 1 report can be answered with
the data we have, and which view would serve it. Counts come from `data/processed/accelerators.csv` and the fits in
`docs/audits/growth_rates.md` (datacenter chips, deduplicated, flagged bandwidth rows removed). This is the task and data map. View choices and current workstreams are in [project direction](project-direction.md).

## Feasibility at a glance

| Task | Persona | Status | Why |
| --- | --- | --- | --- |
| T1 FLOP/byte of shortlisted chips at our precision and configuration | P1 | Supported with caveats | Every chip with bandwidth and a format value has a ratio. Configuration differences exist only for NVIDIA flagships in our hand-entered table (Rubin 19.2 vs 22 TB/s; B200 7.7 vs 8.0 TB/s). For other vendors we only have Epoch's single row |
| T2 Is FLOP/byte at a fixed precision rising? | P1 | Supported (FP32, FP16); caveats for FP8/FP4 | FP32: 65 chips, 14 makers, 2012–2025. FP16/BF16: 51 chips, 9 makers, 2017–2026. FP8: 18 chips (11 without unverified rows), FP4: 10 chips, both only 2022/2024–2026 |
| T3 Memory-rich chips for their year | P1 | Supported | The default segment has 101 dated variants with comparable capacity and 114 with comparable bandwidth. Use a filtered release window and show the median and count |
| T4 Chips needed to hold a model's weights | P1 | Supported with caveats | 635 models since 2012 have a parameter count (309 open-weight). Weights only, so it is a lower bound. Mixture-of-experts models report total parameters, and the result assumes one format for all weights |
| T5 Does compute outpace bandwidth at each precision? | P2 | Supported with caveats | Robust for FP32 (0.98×), FP16/BF16 (1.13×) and the lowest-float series (1.67×; 1.62× without unverified rows). The FP8 trend is not robust (1.40× → 1.00×) |
| T6 Chips where FLOP/byte jumped or fell | P2 | Supported | Official NVIDIA values give clean examples (H100 295 → H200 206 at FP16) |
| T7 Spread across vendors for chips of the same period | P2 | Supported with caveats | NVIDIA is 23 of 51 FP16 chips and 37 of 65 FP32 chips. Single years hold 1–14 chips, so we need multi-year periods and visible counts |
| T8 When DDR4/DDR5 prices turned up | P2 | Supported | Matched index, 25 months per segment (Oct 2024–Oct 2026). DDR4 turned positive in Jul 2025, DDR5 in Sep 2025 (+6%). Says nothing about cause |
| T9 Exact change and product count | P2 | Supported | Every month has a value and its matched-product count, and low-count months are flagged |

No task is "not currently supported". None needs new data, but four need caveats that the interface must show
(below).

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
2. FP8 and FP4 fits rest on 18 and 10 chips, and the FP8 trend disappears without 8 unverified rows. Show n on every fit and let users toggle those rows.
3. "Lowest float format" mixes formats over time. Label it as such.
4. Chips needed = weights only (lower bound).
5. Price changes are matched-product medians for Amazon listings, with no causal link to the hardware data.
