# Hardware explorer design review · Nov 19, 2026

Scope is the hardware explorer in PR #8. The comparison, estimator, growth and price modules have their own
reviews after integration. These findings are historical. See the [post-evaluation refinement](../post-evaluation-refinement.md) for current evidence. The baseline is `cb64b4b`. The final assessment uses the frozen November 4 snapshot,
the submitted D1, the official Semester Project Details PDF and the Gradescope D2 assignment.

## Initial evaluation and changes

| Criteria | Priority | Baseline finding and response |
| --- | --- | --- |
| Central question and D1 fit (1, 15) | Keep | The scatterplot directly shows how compute per byte changes over time. It addresses T2 and gives T5 a way to inspect individual observations. A single focused plot works alongside the planned growth view. |
| First read, discovery and hierarchy (2, 7, 9) | Important | The generic title and separated fit notes made readers assemble the result. The title now names the metric and grouping. Fit, interval, n and release coverage are close to the plot. |
| Marks, channels, scales and comparisons (3, 4, 5) | Keep / important | Common position and stable log domains were already effective. A bounded year filter could label the first day of the next year at the right edge. That tick is omitted. The inspected point gets a name so nearby marks can be identified. |
| Useful interactions and purpose (6, 12) | Important | A long picker and overlapping dots made named lookups harder. Search finds any frozen row, including undated or currently hidden chips. The capacity/bandwidth ranking supports extremes. The vendor range view supports distribution comparisons on the same sample. |
| Uncertainty, missing values and possible misreading (8, 13) | Critical for interpretation | The phrase “screened spec” could imply that a memory value had failed verification. The plot now labels the compute screen and distinguishes screened omissions, excluded memory specs and missing measurements. Fixed and mixed formats have different samples. The vendor follow-up identifies which screened peaks have primary support and which still need verification. |
| Clutter and screen space (10, 11) | Important / optional | We retain the chart-first layout and a compact inspection panel. The summary replaces the time plot when opened, and the ranking appears with memory metrics. We visually checked the chart at desktop and narrow widths. |
| Recovery (14) | Important | The empty state now offers a direct route back to the default sample while retaining the shortlist. Search also reports when no chip name matches. |
| Feature requests weighed | Unnecessary | All-format scatterplot small multiples would compete with the growth panel. A box plot would imply more distribution detail than several vendors provide. Chip-to-chip connecting lines would require verified family relationships. The date selectors, named lookup and range summary serve the tasks with fewer marks and controls. |

## Course concepts applied

- **What, why and how.** Lecture 2 starts with tabular items and their attribute types, then asks what the
  reader wants to find. The time view supports *browse trends* and *locate extremes*. Search supports
  *lookup*. The manufacturer view supports *summarize a distribution*. The memory ranking supports
  *identify extremes*, within a period chosen by the reader. The midterm review reinforces this sequence.
- **Expressiveness and effectiveness.** The Marks and Channels and Visualizing Tables lectures emphasize
  alignment and a common frame for comparing magnitudes. Date and quantity use position, manufacturer uses
  categorical hue, and the fit line expresses a model. Vendor ranges use common log position with explicit
  counts. We keep exact values in the tables and details. Point size remains constant.
- **Colour.** The palette draws on qualitative color choices from class and darkens the small marks for
  contrast. Open circles, selection rings, exact names in details and directly labeled vendor rows provide
  cues beyond hue. Some hues still converge with simulated color-vision deficiency. Readers can identify
  vendors with the filter or use the directly labeled range view.
- **Dashboard organization.** The Dashboards lecture's overview, filter, and details-on-demand sequence
  maps to the time plot, shared controls, and chip inspection. The shortlist is linked by ID to the
  comparison route. The layout prioritizes the main chart while keeping details near it on desktop.
- **Implementation.** The D3 labs use data joins, scale domains and ranges, the margin convention and
  explicit axes. The explorer uses keyed SVG marks, a UTC time scale, fixed metric log domains, and a
  responsive viewBox. Its separate release-year window is a deliberate filter on the temporal domain.

## Final evaluation against D2

| Rubric | Explorer assessment | Remaining weakness or integration check |
| --- | --- | --- |
| **Q1 (4)** Views and representations | Scatterplot, spread summary and memory ranking fit temporal, nominal and quantitative attributes. T7 retains singletons and uses the same positive dated values as the scatter. | The minimum and maximum do not reveal clusters or density. Nearby dots can overlap. Exact vendor labels and name search help without changing positions. |
| **Q2 (4)** Interaction and navigation | Precision, years, vendors, segment and screen controls act on the same sample. Search, keyboard/pointer/touch inspection and persistent selection were exercised in Chrome. | Narrow layouts place the details after the chart. Selection across the integrated comparison/estimator and precision linkage to growth still need a joint run. |
| **Q3 (3)** Prototype figures | Five actual captures document settings, the shortlist and analytically different results. The figure notes identify the implementation commit. | The team still needs to choose and test the captures at their final PDF size, alongside the other views. |
| **Q4 (4)** Rationale and D1 fit | All five explorer tasks have direct support or a clear contribution. T1 and T4 receive the stable shortlist. The report notes the log-scale and sample choices. | The range and memory statistics describe the selected dated variants. Interpret them as descriptions of that sample. Evidence for FP8 and FP4 is sensitive to coverage, spec basis and individual rows. |

The default dense FP16/BF16 view reproduces 63 plotted variants and n = 51 for its 1.13× estimate. The mixed
sample gives 1.67× (n = 87); it changes both format and coverage. The FP8 fit drops from 1.40× to 1.00× after
screening. FP4 uses only ten deduplicated observations. The [specification follow-up](hardware-specs-followup.md)
records a verified bandwidth omission for Trainium3 and tests the impact of proposed changes outside the app.

The code and data contract are ready for teammate review. The finder, view mode and rankings are explorer-local.
The two handoffs still apply. The team should verify an H100/H200 shortlist in the actual comparison module, the
precision link to growth, and independent price navigation after the feature branches are integrated.

## Validation

- Eight Node tests passed. They cover the five frozen fits, pairing, exclusions, selection state, memory
  ranks and vendor summaries.
- Playwright with Chrome passed the desktop flow, 390 and 320 CSS px touch flows, six successful CSV
  loads in the normal flow and a simulated CSV failure. The normal desktop flow produced no console
  errors or warnings. Supplemental checks covered all four metric axes at widths from 320 to 1,440 CSS px.
- Chrome's deuteranopia, protanopia, tritanopia and grayscale simulations preserve the positional
  encodings and the screen/shortlist markings. The categorical marks tested at FP32 had at least
  3.75:1 contrast against the fit band.
- We reran the Python cleaner, NVIDIA ratio check, growth, DDR price and model-join audits in a scratch
  copy. The regenerated processed files and the original audit outputs matched the frozen versions.
- We previewed the FP16 overview at full figure width on a letter-size PDF page. The axis labels,
  fit, sample counts and inspection details stayed readable.
