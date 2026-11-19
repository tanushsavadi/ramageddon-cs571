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
| A. Hardware explorer | Browse trends (T2), find unusually memory-rich chips (T3), start a format comparison (T5), identify jumps and drops (T6), and browse vendor spread within a period (T7). One SVG point per eligible chip uses temporal and log quantitative position. Vendor hue identifies frequent groups, a ring marks selection, and a hollow point marks screened compute. Memory metrics expose a filtered ranking and median. The manufacturer view aligns each named group’s range and median. | One overview keeps the shortlist and metric domain through precision changes. The growth view supplies the cross-format comparison. The manufacturer summary trades distribution shape for a compact range and visible counts. |
| B. Growth by precision | Compare changes in compute, bandwidth and FLOP/byte (T5). Put dot-and-whisker marks on one log scale with a 1× reference and align the three estimates for each precision. | A fitted scatterplot line shows direction in one sample. A coordinated panel also shows the two components, uncertainty and counts. Same-chip fits within each precision make component comparisons interpretable. A shared-sample mode helps when formats differ in reporting coverage. |
| C. Chip comparison and model weights | Look up and compare T1 specs and derive T4 chip counts. Use aligned dot plots by metric alongside a labeled table. Show official values by configuration and display the storage estimate in decimal GB. | The table handles exact values and source notes, especially when the same chip has two configurations. Aligned position makes the relative size of differences easier to see. An axis per measure keeps the different units legible. |
| D. Consumer prices | Locate and compare the timing and size of DDR4 and DDR5 rises (T8). Inspect the exact monthly YoY value and matched-product count (T9). Use two lines, a 0% reference, and redundant labels and low-count marker shapes. | An integrated chart would visually pair two unrelated time series. A secondary tab keeps hardware controls focused and gives the price chart its own navigation. The data describe the timing and size of price changes. |

We chose a static HTML/CSS/JavaScript app. D3 binds CSV observations to SVG marks with stable keys and draws
scales and axes. The shared state is designed to let the scatter and growth view use the same hardware filters.
Chip selection already travels to the comparison route. Prices and model storage settings are designed to stay local to their views.
Details on hover and keyboard focus support exact lookup. Name search also reaches rows outside the scatter.
Search and rankings are local to the explorer. Its grouping lives in state for presets and shared URLs.

Explorer, guided questions, Roofline and hardware state sharing are implemented. Growth, chip comparison,
model weights and prices are planned in the teammate workstreams below. The current routes expose placeholders.

## What the data can support

- The [r2 datacenter fits](audits/growth_rates.md) are 1.03× per two years at FP32, 1.16× at dense FP16/BF16 and
  1.72× using each chip's fastest reported floating-point format. The [historical D1 comparison](audits/hardware-revision-2.md#research-impact)
  records the original estimates. The fastest-float series mixes formats over time. Report coverage,
  manufacturer imbalance and generation mix prevent a causal interpretation of the gap between series.
- A plotted value describes a theoretical peak per device. FLOP/byte is the arithmetic-intensity threshold in
  a simple roofline model. Assessing an actual workload requires its own arithmetic intensity and performance.
- The plot preserves named variants for comparison. The unweighted longitudinal fit counts spec-identical
  variants once using the D1 audit's rounded manufacturer/bandwidth/compute key. Missing measurements and
  absent dates are disclosed. An Epoch release date represents the reported date in the frozen data, and
  product availability can differ.
- Excluding the eight records on the screen moves the r2 FP8 fit from 1.30× (n = 18) to 1.00× (n = 11).
  FP4 has 11 eligible chips with the screen included and a short span. Use fit intervals and show the screen toggle.
  Keep suspicious, missing and bandwidth-excluded states distinct from a positive vendor check.
- The [r2 specification audit](audits/hardware-revision-2.md#focused-semantic-audit) records the source decisions.
  TPU v8i FP8 and tensor16 and the two MetaX bandwidths are withheld. Trainium3 uses AWS's 4.9 TB/s, with
  capacity unavailable because official sources use different units. AMD corroborates MI455X's roughly 4× FP8-to-BF16 ratio.
- For T1, show the Epoch value and named official values with units and provenance. B200 is 7.7 TB/s in Epoch
  and 8.0 TB/s for the audited HGX/DGX configuration. Rubin NVL72 is 19.2 TB/s and HGX Rubin NVL8's
  per-GPU row reports 22 TB/s. The archived HGX system row also conflicts with its per-GPU row.
- The estimator assumes all weights use one storage format and reports a capacity lower bound. Total model
  parameters are used for mixture-of-experts models. The price index tracks matched Amazon products and
  inherits catalog survivorship bias. Hardware data supply no evidence about the causes of retail price changes.

## Course material reviewed

We read the local *Semester Project Details* PDF and the [Gradescope D2 assignment](https://www.gradescope.com/courses/1389373).
Lecture 1 frames the course project and design process. Lecture 2 supplies the what, why and how
framework, item and attribute types, and the action–target taxonomy. Lecture 3 *Marks and Channels*
and *Visualizing Tables* emphasize the accuracy of alignment on a common scale. *Visualization
Dashboards* covers visual hierarchy, overview and details on demand, and coordinated views.
*Colour in Data Visualisation* supports categorical hue and redundant cues. The two D3 tutorials
guide SVG, keyed joins, scales and axes. The October 15 midterm review ties these choices back to
the data type and task. The [explorer audit](audits/explorer.md) maps these concepts to the implementation.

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

## Evaluation and demonstration

Use the [optional evaluation protocol](user-evaluation.md) after integrating the three workstreams.
Use the [team integration checklist](task-data-traceability.md#team-integration-checklist) before capturing
figures or piloting the study. Rehearse the [five-minute team demonstration](explorer-demo.md) on that build.

## Public portfolio preparation

- **README and reproducibility.** The private README already has the study question, an r2 finding, a local
  run command and audit instructions. After integration, add one current overview image and a short walkthrough,
  credit all three contributors, and test the exact demo commit in a clean offline checkout with the supplied CSVs.
  Pin the approved snapshot and document any inputs a reader must obtain separately. Keep course submissions,
  study notes and milestone logistics out of the public package unless the team clears them for release.
- **Data and attribution.** Keep Epoch's CC BY 4.0 attribution, license link, snapshot date and description
  of our corrections. Preserve vendor source links and D3's ISC notice. The team needs to choose a code license.
  Confirm permission for bundling MemRadar's derived matched index and archived assets, and review every raw
  archive individually. See the [source and redistribution notes](SOURCES.md#public-redistribution).
- **Hosting.** The dashboard can use a static host such as GitHub Pages. Build a curated public package with
  `dashboard/` and its approved data dependencies at the same relative paths. Verify all six CSV requests,
  hash navigation and share links at the real deployment subpath before publishing. Recruit and study using the local build.
  [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- **Short video.** After the final rehearsal, record a captioned 60–90 second version of the analytical story.
  Use the precision change, H100/H200 and a concrete weights decision. Keep numerical labels readable and
  show the snapshot, source credits and contributor names. Use the integrated build and its verified answers.
