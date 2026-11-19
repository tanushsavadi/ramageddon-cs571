# Formative evaluation and follow-up

D1 defined the planner and analyst tasks. The first working prototype mapped them to a positional
scatterplot, filtered rankings, vendor dot-and-range summaries and exact chip details. Guided
questions, a persistent shortlist, share links and Roofline made it possible to follow a result
from the chart into a comparison. The independent evaluator ran ten tasks on `357e7cf`, captured
screenshots, inspected keyboard and accessibility behavior, and then checked the records and course
rationale. The original report and its captures remain in the evaluation folder. It was a
single-evaluator heuristic pass with simulated personas. Human participant sessions are pending.
[Original prototype design](exploration-iteration.md) · [Human evaluation protocol](user-evaluation.md)

| Finding | Decision |
| --- | --- |
| Analytical correctness | Fixed both MTIA memory tiers through preprocessing, reclassified the documented desktop Radeon, and followed up on the influential and excluded records. Held unsupported TPU v8i FP8 and BF16 values out of both screening settings. Reran the fits, intervals, rankings and vendor summaries. |
| Accessibility and interaction | Reproduced and fixed the stale Roofline status when chips or precision change. The cards and status share the same results. Slider movement updates the cards immediately and coalesces announcements. The share action names the filters and shortlist it captures. A fresh link restores those and the active tab. |
| Usability and expressiveness | Moved the question guide beside the starting controls and added a mobile jump to search. Renamed the per-chip format rule, put the different-sample and TPU notes by the chart, and labeled plotted variants, distinct fit specs and interval meanings. The capacity guide identifies its preset years. The bandwidth example has trial intensities. |
| Design tradeoffs | Kept positional comparisons on shared scales, the exact ranked tables, guide preview and undo, selection persistence, and the two redundant Roofline line and marker styles. Fixed axes leave some whitespace. The smaller viewport still requires scrolling for the entire chart and inspector. Palette, exact spacings and heuristic ratings did not drive changes. |
| Teammate integration | Matched-sample Growth, Comparison and Weights, and the independent Prices panel stay in their assigned workstreams. Their integrated browser paths and PDF figure assembly still need a joint pass. |

[Data provenance and impact](audits/hardware-revision-2.md) · [Teammate handoff](team-handoff/post-evaluation.md)

## Ten tasks rerun in Chrome

| Task | Observed r2 result |
| --- | --- |
| 1. Fixed FP16/BF16 | 62 of 129 plotted, fit n=50, 1.16× per two years with a 1.03–1.31× interval. |
| 2. Fastest reported float per chip | 108 of 129 plotted, fit n=86, 1.72× with a 1.53–1.93× interval. FP32 is 1.03×, n=64. |
| 3. FP8 reliability | 1.30× with flags included (0.98–1.74×, n=18), 1.00× with flags excluded (0.61–1.62×, n=11). TPU v8i’s withheld attributes and source were inspectable. |
| 4. H100 versus H200 | Both are 989.5 TFLOP/s dense, with bandwidth 3.35 and 4.8 TB/s and ratios 295.4 and 206.1 FLOP/byte respectively. Both configurations reached the shortlist. |
| 5. Capacity leader | MI325X, 256 GB. MI300X and MI308X have 192 GB, B200 180 GB and H200 SXM 141 GB. |
| 6. Capacity against median | 80 GB across 44 variants. MI325X is 176 GB above the median (3.2×). |
| 7. Vendor distributions | 31 of 53 variants plotted. Meta’s median is 577.6 FLOP/byte (n=2) and AMD’s is 217.9 (n=3). NVIDIA is still 209.5 (n=15). |
| 8. Roofline at 250 | H100 837.5 TFLOP/s, bandwidth-limited. H200 989.5 TFLOP/s, compute-limited. |
| 9. Roofline at 10,000 | End moved to the upper slider bound. Both are compute-limited at 989.5 TFLOP/s. |
| 10. Share and restore | Fresh context restored the vendor grouping, 2022–2024, dense FP16/BF16, screen exclusions, Google and Huawei deselected, and the ordered H100/H200 shortlist. It reproduced 23 of 44 dated variants. Roofline has local scenario controls. |

The original 250 → None → FP4 interaction left the status announcing both chips’ numerical
ceilings. After the fix, Chrome's accessible status at the same step reads “FP4 at 250 FLOP/byte.
NVIDIA H100 SXM5 80GB, No reported compute peak at this precision.” The browser regression also
checks the intermediate one-chip status, the screening and shortlist changes, and one announcement
for a burst of slider events. A real screen-reader session remains separate from these checks.

Both Chrome suites exercised desktop, keyboard and 390/320 CSS px touch flows. We also checked the
1366 × 768 entry view and inspected refreshed D2 and guide screenshots. The standard data
preprocessing and audits, the original vs. corrected Python fit comparison, and 15 Node tests
passed. The Node checks independently compare all five JavaScript fits against the Python audit
with both screen settings. The November 4 raw snapshot, the submitted D1 PDF and the D1 figures
match the baseline.

## Before and after

| Evidence | Before | After |
| --- | --- | --- |
| MTIA v2 and 2022–2024 ranking | [Original data and inspector](exploration-figures/mtia-v2-before.png) | [Corrected data and inspector](exploration-figures/mtia-v2-after.png) |
| Analytical context | [Pre-correction Explorer at 357e7cf](https://github.com/tanushsavadi/ramageddon-cs571/blob/357e7cf/deliverables/d2/figures/explorer-overview.png) | [Fixed precision context](../deliverables/d2/figures/explorer-overview.png) · [FP8 guide](exploration-figures/guided-fp8-desktop.png) · [Laptop entry](exploration-figures/laptop-overview.png) |
| Roofline | The independent report includes the original stale status in its transcript. | [FP4 unavailable](exploration-figures/roofline-fp4-unavailable.png) · [250 desktop](exploration-figures/roofline-250-desktop.png) · [250 mobile](exploration-figures/roofline-250-mobile.png) |

The prototype workstream needs no additional feature for D2. Before assembling the submission,
coordinate the r2 merge, repeat the linked checks on the teammate views and verify the PDF's
page limits and figure readability. Run the human protocol after those interactions stabilize.
