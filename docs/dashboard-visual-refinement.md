# Memory Wall Research Atlas

RAMageddon asks how AI accelerator compute has changed relative to memory bandwidth, and how that comparison depends on numerical precision. The Atlas opens on the hardware scatterplot, with visible precision and metric controls and a chip inspector. Comparison, Model Weights and RAM Prices share the same navigation and interface.

## Design decision

We explored BL00D.MONEY in Chrome at desktop and phone widths. On desktop, case files sit next to the visualization and record inspection stays in a dedicated panel. A search result highlights its record, and the inspector keeps sources near the values they support. Changing the visualization mode preserves a recognizable workspace. On a phone, the site uses a distinct scroll layout with searchable records. The Atlas adopts the case-to-record flow through guided questions, chart-linked inspection, source links and an ordered shortlist. Time and manufacturer views suit RAMageddon’s dated specifications and categorical groups. [BL00D.MONEY](https://bl00d.money/)

We rendered three Chrome concepts with the 62 real default observations. Field Guide put the plot across the entire workspace and placed inspection below it. Investigation put filters and the chip record in one side rail. Chartbook aligned a separate inspector with the chart and put filters above. We combined the compact masthead, horizontal controls and plot-aligned inspector. The dark evergreen masthead makes navigation distinct from the light working canvas. White plots retain a stable background for the original mark colors and grid.

## Before and after

The integrated baseline is main at `b382a7f`. The initial PR is `2dbbd30`. Captures use Chrome with default hardware filters, dense FP16/BF16 and no shortlist, except for the labeled detail states.

| Viewport | Integrated main | Initial editorial redesign | Research Atlas |
| --- | --- | --- | --- |
| Desktop, 1440 × 1000 | [Integrated](visual-refinement/integrated-1440.webp) | [Editorial](visual-refinement/after-desktop.webp) | [Atlas](visual-refinement/atlas-1440.webp) |
| Laptop, 1200 × 800 | [Integrated](visual-refinement/integrated-1200.webp) | [Editorial](visual-refinement/after-laptop.webp) | [Atlas](visual-refinement/atlas-1200.webp) |
| Phone, 390 × 844 | [Integrated](visual-refinement/integrated-390.webp) | [Editorial](visual-refinement/after-mobile.webp) | [Atlas](visual-refinement/atlas-390.webp) |

| Chart SVG measurement | Integrated main | Editorial | Atlas |
| --- | ---: | ---: | ---: |
| 1440 px width, chart starts at | 718 px | 452 px | 436 px |
| 1440 px width, chart width | 949 px | 803 px | 1,067 px |
| 1200 px width, chart starts at | 735 px | 473 px | 428 px |
| 1200 px width, chart width | 811 px | 655 px | 874 px |
| 390 px width, chart starts at | 1,311 px | 945 px | 515 px |

At 1,100 CSS pixels and up, a scoped chip inspector shares the plot row. Below that point the chart takes the full content width. On phones the fit summary follows the plot, with Search and the selected chip's Inspect action providing direct access to records. Expanded filters and guided evidence take vertical space only when opened.

- [Desktop chip inspection](visual-refinement/atlas-inspector.webp) · [Phone chart](visual-refinement/atlas-390-plot.webp) · [Phone chip record](visual-refinement/atlas-mobile-inspector.webp)
- [FP8 screening fits](visual-refinement/atlas-fp8.webp) · [Comparison and Model Weights](visual-refinement/atlas-comparison.webp) · [Retail RAM prices](visual-refinement/atlas-prices.webp)

## Course alignment

The submitted D1, revised D2, October 8 Visualization Dashboards lecture, October 15 What–Why–How review and Lecture 3 Marks and Channels informed the design. The Oct 8 lecture’s overview, filtering and details-on-demand sequence sets the page hierarchy. Lecture 3 pp. 30 and 47–48 explain common-scale alignment, position accuracy and the limits of hue discriminability. The primary comparisons use position on explicit axes. Screened, selected and source-specific marks also use shape, fill, outline or line pattern. [Task traceability](task-data-traceability.md) · [D2 integration checks](../deliverables/d2/integration-checks.md)

| D1 task | Atlas path and evidence |
| --- | --- |
| T1 | Search or select chips and open Comparison. Aligned dot plots, exact specs and official configurations share the shortlist’s arithmetic precision. |
| T2 | Keep one precision in the time plot. Read the fitted change per two years, approximate interval and distinct-spec count. |
| T3 | Choose memory capacity or bandwidth and set the release years. Use the ranking, median and sample count. |
| T4 | Choose a model and weight format in Comparison. Storage precision is independent of arithmetic precision. Chip counts are weights-only lower bounds. |
| T5 | Jump to Growth and compare paired fits or a shared-chip sample against 1×. The FP8 time plot also shows both fit estimates for the active sample side by side. |
| T6 | Follow the bandwidth guide to H100 and H200, then open Roofline and change arithmetic intensity. Read the theoretical bandwidth and compute limits. |
| T7 | Switch to By manufacturer. Compare aligned ranges and medians, with visible endpoints and counts. |
| T8 | Open RAM price context. Compare DDR4 and DDR5 turning points on a common percentage axis with a 0% reference. |
| T9 | Inspect a month by touch, keyboard or the month selector. Read the exact change and matched-product count, including low-sample flags. |

The default FP8 sample estimates are 1.30× per two years with screened rows included (n = 18, approximate 95% interval 0.98–1.74×) and 1.00× with those rows excluded (n = 11, 0.61–1.62×). Both use the existing fit function. The guide retains its preset comparison. The live pair follows the manufacturer, segment and date filters and identifies insufficient samples. Retail prices provide separate market context. Hardware results use theoretical peaks and the price series cannot establish causation.

## Verification

- All **49 Node tests**, **four Chrome suites** and **six Python audits** passed. The Growth/Prices suite includes 13 scenarios with zero console, page or network faults. The Python audits ran in a disposable checkout and reproduced the shared-sample fixture byte for byte.
- Chrome rendered 1440, 1200, 1024, 768, 390 and 320 CSS pixel layouts without page-wide overflow. Keyboard and touch checks covered route focus, the ordered shortlist, chip search and selection, a thin or empty FP8 cohort, and the share-link fallback.
- Axe 4.14.1 found zero WCAG A/AA violations in 18 scans across three widths and six states, including expanded filters and the FP8 guide, Growth, Roofline, exact Comparison specs, Model Weights and Prices. Lighthouse 13.6 reported 100 for accessibility in a desktop Comparison snapshot and a simulated mobile Hardware navigation. The mobile run measured performance at 91, LCP at 1.2 s and CLS at 0.12.
- Playwright WebKit 26.6 exercised desktop and 320 px phone flows, including exact manufacturer ranges, FP8, model storage, prices and restored shortlist order. One nonfatal ResizeObserver warning when opening Prices reproduced on the integrated baseline. A manual screen-reader session remains outstanding.
- Impeccable 4.10 ran on the source and rendered desktop and phone. The rendered scans reported zero primary findings. The static scan reports a cramped title-question divider. The computed desktop inset is 16 px and the divider disappears on phones. Source-specific borders and the weights-only warning maintain visually distinct evidence and scope. [Impeccable](https://github.com/pbakaus/impeccable)

### Final navigation review

At 768 CSS pixels, Share overlapped the course label by about 27 pixels while the page still fit the viewport. The masthead now gives navigation its own row through 849 pixels. Copy confirmation sits below Share and leaves its width stable. Chrome checked the navigation, course label, Share and shortlist count at 14 widths, and an independent review swept every integer width from 720 through 1024 pixels. [Tablet before](visual-refinement/final-before-tablet.webp) · [Tablet after](visual-refinement/final-after-tablet.webp)

Returning from Comparison now focuses the Hardware trends region above the controls. The first Tab reaches Plot, and sequential navigation continues through precision, metric and sample filters. On a 390-pixel phone, the expanded FP8 guide stays open and the focus target is visible. Plot, Growth and Roofline retain their individual destinations. [First Tab before](visual-refinement/final-before-mobile-tab.webp) · [First Tab after](visual-refinement/final-after-mobile-tab.webp)

All 49 Node tests and four Chrome suites passed again with the new regressions. Eight targeted axe scans across four widths found zero WCAG A/AA violations.

## Demo and evaluation

Use the local preview from the repository root as described in the [README](../README.md). The course brief gives five minutes, with one to two minutes for the research question, data and intended users. For the live segment, compare the two FP8 fits, inspect H200 and follow a shortlist into Comparison and Model Weights. Close on the independent price context and the study’s limitations. A preloaded [Comparison fixture](http://127.0.0.1:8765/dashboard/?demo=1#comparison) gives a reproducible starting point. Follow the [evaluation protocol](user-evaluation.md) for facilitator prompts and evidence collection.

All six participant tasks were piloted internally in Chrome against the final Atlas and matched the facilitator answer key. Participant sessions and findings are pending.

The integrated prototype is on main. The submitted D2 report and approved print formatting are tracked separately in [PR #15](https://github.com/tanushsavadi/ramageddon-cs571/pull/15). [PR #14](https://github.com/tanushsavadi/ramageddon-cs571/pull/14) is awaiting live design review and merge approval.
