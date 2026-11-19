# RAMageddon project direction

We ask whether peak AI accelerator compute has outpaced memory bandwidth, and how the answer changes
with numerical precision. Moore's Law gives historical context. The main analysis is about the memory wall.
The [submitted D1](../deliverables/d1/RAMageddon_D1_FINAL.pdf) and [task traceability](task-data-traceability.md)
define the personas and tasks. Our planner compares a shortlist and estimates weight storage. Our analyst
checks trends, outliers, vendor spread and what can fairly be quoted about the consumer price rise.

## What, why and how

Our main table has one item per accelerator. Release date is temporal, manufacturer and segment are categorical,
and capacity, bandwidth and peak compute are quantitative. The fixed formats have an ordinal bit-width order.
The mixed-format option is a separate analytical choice. We derive FLOP/byte from compute and bandwidth and
estimate growth factors over time. A factor of 1× marks no growth. The price table has one item per memory
generation and month, with 0% marking no year-over-year change.

| View | Why and how | Design choice |
| --- | --- | --- |
| A. Hardware explorer | Browse trends (T2), find unusually memory-rich chips (T3), start a format comparison (T5), identify jumps and drops (T6), and browse vendor spread within a period (T7). One SVG point per eligible chip uses shared temporal and log quantitative position. Vendor hue identifies frequent groups. A ring marks selection, and a hollow point marks a screened specification. | Fixed-precision small multiples let readers scan all precisions at once. One persistent scatterplot is cheaper to maintain and lets the same shortlist and domains carry through switches. The growth view supplies the cross-format overview. |
| B. Growth by precision | Compare changes in compute, bandwidth and FLOP/byte (T5). Put dot-and-whisker marks on one log scale with a 1× reference and align the three estimates for each precision. | A fitted scatterplot line shows direction in one sample. A coordinated panel also shows the two components, uncertainty and counts. Same-chip fits within each precision make component comparisons interpretable. A shared-sample mode helps when formats differ in reporting coverage. |
| C. Chip comparison and model weights | Look up and compare T1 specs and derive T4 chip counts. Use aligned dot plots by metric alongside a labeled table. Show official values by configuration and display the storage estimate in decimal GB. | The table handles exact values and source notes, especially when the same chip has two configurations. Aligned position makes the relative size of differences easier to see. An axis per measure keeps the different units legible. |
| D. Consumer prices | Locate and compare the timing and size of DDR4 and DDR5 rises (T8). Inspect the exact monthly YoY value and matched-product count (T9). Use two lines, a 0% reference, and redundant labels and low-count marker shapes. | An integrated chart would visually pair two unrelated time series. A secondary tab keeps hardware controls focused and gives the price chart its own navigation. The data describe the timing and size of price changes. |

We chose a static HTML/CSS/JavaScript app. D3 binds CSV observations to SVG marks with stable keys and draws
scales and axes. A small shared state lets the scatter and growth view use the same hardware filters and lets
chip selection travel to the comparison view. Prices and model storage settings remain local to their views.
Details on hover and keyboard focus support exact lookup, and the chip picker reaches rows omitted from the scatter.

## What the data can support

- The D1 datacenter fits are 0.98× per two years at FP32, 1.13× at dense FP16/BF16 and 1.67× using each
  chip's highest reported floating-point throughput. The last series mixes formats over time. Report coverage,
  manufacturer imbalance and generation mix prevent a causal interpretation of the gap between series.
- A plotted value describes a theoretical peak per device. FLOP/byte is the arithmetic-intensity threshold in
  a simple roofline model. Assessing an actual workload requires its own arithmetic intensity and performance.
- The plot preserves named variants for comparison. The unweighted longitudinal fit counts spec-identical
  variants once using the D1 audit's rounded manufacturer/bandwidth/compute key. Missing measurements and
  absent dates are disclosed. An Epoch release date represents the reported date in the frozen data, and
  product availability can differ.
- The eight screened non-NVIDIA rows need care. Removing them moved the D1 FP8 fit from 1.40× to 1.00×.
  FP4 has ten eligible D1 chips and a short span. Use sample sizes, fit intervals and a visible screen toggle.
  Keep suspicious, missing and bandwidth-excluded states distinct from a positive vendor check.
- AMD's public MI455X comparison reports about 20 PFLOP/s for FP8/FP6, 5 for FP16/BF16 and 23.3 TB/s.
  That supports the approximate 4× ratio in the snapshot. Google's TPU 8i table corroborates capacity,
  bandwidth and 10.1 PFLOP/s **at FP4**, leaving the frozen FP8 value unresolved. MetaX confirms 64 GB on
  its C500 PCIe product page and gives no bandwidth number there. We keep the frozen values, D1 screen
  and the two MetaX bandwidth exclusions. [AMD MI400 specs](https://www.amd.com/en/products/accelerators/instinct/mi400.html)
  · [Google TPU 8i technical table](https://cloud.google.com/blog/products/compute/tpu-8t-and-tpu-8i-technical-deep-dive)
  · [MetaX C500 product page](https://www.metax-tech.com/en/goods/prod.html?cid=107&id=21)
- For T1, show the Epoch value and named official values with units and provenance. B200 is 7.7 TB/s in Epoch
  and 8.0 TB/s for the audited HGX/DGX configuration. Rubin NVL72 is 19.2 TB/s and HGX Rubin NVL8's
  per-GPU row reports 22 TB/s. The archived HGX system row also conflicts with its per-GPU row.
- The estimator assumes all weights use one storage format and reports a capacity lower bound. Total model
  parameters are used for mixture-of-experts models. The price index tracks matched Amazon products and
  inherits catalog survivorship bias. Hardware data supply no evidence about the causes of retail price changes.

## Course material reviewed

We read the local *Semester Project Details* PDF and the [Gradescope D2 assignment](https://www.gradescope.com/courses/1389373).
The local course materials are in the neighboring `COMPSCI 571 - HW1/Class Resources` folder. Lecture 1 frames
the course project and design process. Lecture 2 supplies item and attribute types and the action–target
taxonomy. *Visualizing Tables* supplies marks, position on a common scale, chart choice and validation levels.
*Colour in Data Visualisation* supports categorical hue, attention and redundant cues. *D3 Setup and Drawing
with SVG* and *Basic Charts, Scales, and Axes* guide the implementation. The networks/trees material describes
data with explicit links or hierarchy. Our analytical tables do not require those representations.

The separate Lecture 3 *Marks and Channels* and *Visualization Dashboards* decks were unavailable in the
course-material folder and Drive search. The notes here use the corresponding material in the reviewed decks
and do not attribute coordination guidance to the missing lecture.

## Parallel work and milestones

| Owner | Branch and implementation | Review and report responsibilities |
| --- | --- | --- |
| Tanush | `feat/hardware-explorer` · shared foundation, hardware explorer, filters and linked selection | Explorer figures and Q2 rationale. Integrate feature PRs, run end-to-end checks and own the submission checklist. |
| Gaurang | `feat/growth-and-prices` · paired growth fits, shared-sample mode and matched-price view | Test against the statistical and price audits, capture both views, and check the final report's quantitative claims. |
| Aarya | `feat/chip-model-comparison` · selected-chip views, configuration sources and weights estimator | Verify memory calculations, capture the comparison view, and assemble the PDF from all three contributions. |

All three implement, test and present their own views. Gaurang has two charts and the most statistical validation.
Aarya balances that with exact configuration handling, estimator controls and report assembly. Tanush owns the
common interface plus integration and figure verification. Branches start from the foundation on `main`.
Teammates can use real data and the demo selection independently. Coordinate any shared contract edits with the team.

| Target | Work |
| --- | --- |
| Nov 18–19 | Land the foundation, verify D2 requirements and start all three branches. |
| Nov 20–21 | Implement, test and draft view choices and captions on each branch. |
| Nov 22 | Review feature PRs, integrate, and check selection, precision, missing values and navigation end to end. |
| Nov 23 | Capture and label figures, assemble the PDF, and have a teammate who did not assemble it audit Q1–Q4. |
| Nov 24 | Correct regressions, verify page limits and tags, and submit one team PDF before 11:59 PM ET. |
| Nov 25–Dec 7 | Polish the core interactions and README, run an optional evaluation, and rehearse the final demonstration. |
| Dec 8 | Bring a local working copy. Use the five-minute demo to introduce the problem, then show three minutes of representative tasks. |

## Optional evaluation before the demo

Invite 3–5 peers with ML systems or hardware experience and classmates who read technology reports. In 15–20
minute think-aloud sessions, ask them to compare H100 and H200 at BF16, explain how the growth picture changes
from fixed formats to lowest float, estimate the H100s needed for DeepSeek-V3 weights, and find an October 2026
DDR5 value and its matched-product count. Record completion, time, wrong turns, requests for help and the
participant's explanation of the result. Ask which label least helped them, what they would quote, and which
claim they would hesitate to make. Summarize outcomes per task and anonymized observations. Fix repeated
confusions, then repeat the affected tasks on the revised dashboard. The optional course report allows up to
two text pages plus one figure page. No evaluation has been run.
