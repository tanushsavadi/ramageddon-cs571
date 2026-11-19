# Guided exploration and Roofline

We kept the hardware scatterplot as the first view. Its fixed metric scales, two sample counts,
named chip inspection and persistent shortlist already support the D1 tasks well. The bigger
obstacle for a new reader was knowing which controls to combine and how a change in compute per
byte affects a possible workload. The analyst also needed a way to pass the exact filters to
someone else. We built the iteration on explorer commit `bc0f832` using the frozen November 4
snapshot. The growth, chip comparison and RAM price panels in that checkout are development placeholders.

The design decisions and estimates below describe the pre-correction prototype. The
[post-evaluation follow-up](post-evaluation-refinement.md) records current results.

## Design decisions

| Addition | What we use | Why it helps | How it works and what to watch |
| --- | --- | --- | --- |
| Explore a question | Dated accelerator variants, format, screen, capacity and bandwidth. The existing ratio fit deduplicates specifications. | The planner can locate memory capacity extremes (T3) or compare the H100 and H200 (T1/T6). The analyst can compare trends and check sensitivity (T2/T5). A first-time reader can start with a question. | We preview the target filters and grouping before applying them, then reuse the existing scatterplot, ranking and exact chip details. The bandwidth example adds the pair to the shortlist. The other guides keep shortlist membership. A one-step restore returns to the filters, grouping and shortlist from before the last preset. The labeled starting evidence stays fixed as readers customize the live plot. |
| Explain the memory wall with Roofline | Reported compute in TFLOP/s, decimal off-chip bandwidth in TB/s and hypothetical intensity in FLOP/byte. We derive the ridge and the lower of the two ceilings. | The H100/H200 example makes the T6 ratio change interpretable. A planner can see why two chips with the same compute peak can have different ceilings at the same intensity. This also introduces the metric to a new reader. | Lines and points use position on common log axes. Open marks show ridges, filled marks show the chosen intensity, and hue, shape and line dashes distinguish the two chips. A single slider moves the workload guide across both curves. Beside the chart we show exact values and the binding resource. We keep one precision for both chips and offer the example pair plus chips in the shortlist. |
| Share this view | Active tab, explorer grouping and hardware filter state, including ordered stable chip IDs. | A planner can hand over a shortlist. An analyst can give another person the settings needed to check a finding. | A versioned URL restores the view from the same snapshot. The clipboard action has a manual copy fallback. The link captures the settings at click time. It leaves view-local controls, inspection focus and the guide’s undo history to each session. |

The guide is closed on entry. Preview and Apply are separate actions so opening the menu can be
part of browsing. For example, the precision guide compares 1.67× for lowest float, 1.13× for
dense FP16/BF16 and 0.98× for FP32. Reporting coverage and release windows change along with format.
These estimates do not isolate a causal effect. The FP8 guide compares 1.40× (n = 18) with 1.00×
(n = 11), whose approximate interval is 0.61–1.62×. The screen flags unusual compute ratios, including
some the vendor audit supports. In the capacity guide, 256 GB for the MI325X is compared with 64 GB
across 45 dated datacenter / other variants with eligible capacity from 2022–2024.

Roofline starts with the dense FP16/BF16 example. We use reported peaks from the frozen dataset,
and the original Roofline paper uses measured sustainable bandwidth in its worked examples. The two lines share a
theoretical 989.5 TFLOP/s compute ceiling. The H200’s higher bandwidth gives it a ridge of 206.1
FLOP/byte, compared with 295.4 for the H100. At 250 FLOP/byte the H200 reaches its compute peak while
the H100 remains bandwidth-limited. The slider uses discrete, roughly logarithmic steps from 1 to
10,000 FLOP/byte. The ceiling is an upper bound under the model. Actual performance depends on each
workload’s off-chip traffic, kernel implementation and hardware constraints beyond these two peaks.
Peak specifications can also vary by configuration and arithmetic format. We omit curves for missing,
excluded or screened-out specifications and give a reason in text. The hardware screening toggle applies
in Roofline, while year, manufacturer and segment filters govern the explorer sample. The panel has its
own precision and workload settings. [Original Roofline paper](https://doi.org/10.1145/1498765.1498785)

## Course connections and ideas we left out

The what–why–how sequence in the midterm review helped us start from the task. The explorer supports
discovering trends and finding extremes. The guide lowers the effort of starting an investigation,
and a link helps present a finding with its context. Marks and Channels motivates common position for
comparing ceilings and uses distinct styles for chip identity even where the lines coincide. The
dashboard lecture connects the overview, selected chips and exact details. Its discussion of novice
and expert readers guided the optional placement. The Roofline uses D3 data joins keyed by chip ID
and labeled log axes. We used the course materials available locally for this pass. They included
Marks and Channels, Visualization Dashboards, the midterm review and the project brief. The review
and existing D1 notes cover related topics from lectures and labs whose standalone files were absent.

- We dropped the question “Are newer accelerators always better?” A planner needs to specify which
  resource matters. Capacity and the bandwidth example give narrower, answerable questions.
- We left matched-sample comparisons and the multi-format growth chart to the growth view. The guide
  uses the existing single-metric explorer and spells out the different chip samples.
- We left filtered export for later. The app would need to explain whether an export represented
  visible variants, manufacturer aggregates or the deduplicated fit sample. A shared URL is enough
  to reproduce the filter state in the current dashboard.
- We kept the raw-spec and model storage work in the comparison view. Adding hardware rankings by
  hypothetical workload to Roofline would give a simple bound too much weight in a sourcing decision.

## Evaluation and handoff

The [protocol](user-evaluation.md) keeps the original six tasks. It adds one optional Roofline prompt
and a way to note whether a participant finds the guide independently during task 1. Participant sessions are pending the integrated pilot. The prototype’s links carry shared state to the comparison placeholder and keep the price
route independent. After integration, check that a preset reaches the real growth view, a restored
shortlist reaches the actual comparison, and any teammate-specific state works as intended on navigation.
Only the explorer grouping was added to the [shared state contract](DATA_DICTIONARY.md#state-and-view-modules).

For D2, use the team’s integrated overview and figures for the original tasks first. An FP8 guide image
can stand in for the existing screening figure if there is room for the sample caveat at print size.
For Dec 8, the Roofline sequence at 100, 250 and 1,000 FLOP/byte makes the most sense in a live demo.
The shared link is handy for review and can go in the demo README after the team chooses a hosted URL.

## Browser evidence

The refreshed captures use Chrome, code at `bc31112` and the November 4 r2 hardware revision. The desktop
viewport is 1,200 CSS px wide. The mobile Roofline capture uses a 390 CSS px touch viewport.

- [Precision guide](exploration-figures/guided-precision-desktop.png) with dense FP16/BF16 selected after applying the lowest-float starting view.
- [FP8 guide](exploration-figures/guided-fp8-desktop.png) with both starting fits in view and screening switched to exclude flagged rows.
- [Desktop Roofline](exploration-figures/roofline-250-desktop.png) and [mobile Roofline](exploration-figures/roofline-250-mobile.png) at dense FP16/BF16 and 250 FLOP/byte.

Run the unit checks with `node --test dashboard/tests/*.test.mjs`. Run
`dashboard/tests/explorer.browser.cjs` and `dashboard/tests/exploration.browser.cjs` with the
[existing Playwright setup](../deliverables/d2/explorer.md#browser-rerun). Set `RAMAGEDDON_URL` if
the test server uses a different port. The new browser suite tests the four presets, undo, manual
changes, exact frozen Roofline values, missing data, clipboard and reload, and both 390 and 320 px
touch layouts. The [validation rerun](post-evaluation-refinement.md#ten-tasks-rerun-in-chrome) records the latest checks. The original suite also verifies the
normal six CSV loads and recovery from a simulated data-fetch failure.
