# Dashboard visual refinement

## Before and after

The baseline is main at `7495217`. Both captures start at dense FP16/BF16 with the default hardware sample. The Growth pair shows the same fastest-float selection. The prices pair shows October 2026.

| Chrome capture | Before | After |
| --- | --- | --- |
| Desktop, 1440 × 1000 | [Before](visual-refinement/before-desktop.webp) | [After](visual-refinement/after-desktop.webp) |
| Laptop, 1200 × 800 | [Before](visual-refinement/before-laptop.webp) | [After](visual-refinement/after-laptop.webp) |
| Phone, 390 × 844 | [Before](visual-refinement/before-mobile.webp) | [After](visual-refinement/after-mobile.webp) |
| Phone, scrolled to plot | [Before](visual-refinement/before-mobile-plot.webp) | [After](visual-refinement/after-mobile-plot.webp) |
| Growth by precision | [Before](visual-refinement/before-growth.webp) | [After](visual-refinement/after-growth.webp) |
| RAM prices | [Before](visual-refinement/before-prices.webp) | [After](visual-refinement/after-prices.webp) |

## Critique

The original already used sound conventions for comparison. The scatterplot shared its precision and filters with Growth, legends disclosed screened measurements, and approachable guided questions led to real analytical differences. The visual hierarchy worked against that structure. The uppercase kicker and large sans-serif question resembled a product landing page. White rounded boxes framed the filters, plots and chip details with similar visual weight. A desktop could fit the header and filters more readily than the plot. At 1200 × 800, the chart SVG began about 735 pixels down. At 390 × 844, it began at 1,311 pixels. The manufacturer table was compact, but filters, fit notes and cohort context competed with the marks. Prices and Roofline repeated the nested panel treatment.

A dark instrument console, a pure report page and an editorial research dashboard were considered. The editorial approach kept the control density needed for a working dashboard, with a smaller masthead, quiet surfaces, Source Serif 4 headings and a focused white plotting surface. At 1200 × 800 the SVG begins at 473 pixels. On the phone it begins at 945 pixels and is reachable directly from the Plot link. At 1440 pixels the plot itself is 803 pixels wide versus 949 before. That is the cost of keeping filters and inspection alongside it. Growth and Roofline use full-width sections.

## Interaction references

- Our World in Data makes view controls easy to find alongside the chart and puts sources and interpretation within reach. The Explorer now gives plot mode and cohort context priority and puts the detailed reading notes after the marks. [Our World in Data Grapher redesign](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)
- Epoch AI's Trends in AI pairs compact controls with individual research sections, and its overview links lead into those sections. The hardware view now has direct links to the Plot, Roofline and Growth. They move focus to the destination and open Roofline when needed. [Epoch AI Trends in AI](https://epoch.ai/trends)
- The Magic UI registry supplied the hover-button reference. A small arrow responds to hover or keyboard focus on the guide's Apply button. The effect is disabled with reduced motion. The static dashboard implements it in CSS and SVG. [Magic UI Interactive Hover Button](https://magicui.design/docs/components/interactive-hover-button)

## Course concepts

- **Marks and Channels and Basic Charts, Scales and Axes.** Temporal horizontal position and quantitative log position still encode release and FLOP/byte. Preserve domains, ticks, reference lines and uncertainty. Keep the grid subordinate to the marks.
- **Data and Task Abstraction and Visualizing Tables.** The layout separates cohort selection, pattern discovery and exact lookup. Manufacturer ranges and medians remain aligned to a common scale. Precise estimates and price counts use aligned tabular figures.
- **Visualization Dashboards.** The overview leads on wide screens. A named sample disclosure and direct chart links shorten the phone path. The shortlist and shared precision continue to coordinate views. Methodology and exact values are available on demand.
- **Colour in Data Visualisation.** Manufacturer and measure colors retain their established meanings. Hollow points and selection outlines, growth symbols and price line patterns give readers additional cues. Plum is used for interface state. [Project task and encoding rationale](task-data-traceability.md)

## Verification and limits

- Chrome and Playwright were used to review the masthead, navigation, guide preview and applied states, filters, plot, selected chip, manufacturer spread, rankings, Growth, Roofline, RAM prices, method disclosures and empty states. Browser layout checks at 320, 390, 768, 1024, 1200 and 1440 CSS pixels found no page-wide overflow. At narrow widths, some long technical labels wrap and the axis uses the existing responsive tick policy.
- The Node suite passed 31 tests. The three main Chrome suites passed, including 13 Growth and Prices scenarios. Hardware chart jumps were exercised by keyboard and touch, and animation was tested with both motion preferences. Chrome was also used for accessibility snapshots, contrast and style inspection, and a local performance trace.
- A disposable integration preview combined the redesign with PR #13 at `27cacbd`. It passed 47 Node tests and the Comparison Chrome suite, which covers linked precision, the Model Estimator, shared URLs and 320/390-pixel layouts.
- The final axe WCAG A/AA scans of Hardware, open filters and Roofline, and Prices reported no violations at 1440, 390 and 320 pixels. The final desktop Lighthouse snapshot scored 100 for accessibility. Measured muted-text contrast was 6.86:1 on paper and 7.60:1 on white. A screen-reader usability session and cross-browser testing remain outside this review. The local cold-load layout still shifts when the data-ready dashboard replaces the loading state.
- Impeccable 4.10 was available in Codex. Product context and design documentation accompany a single-reviewer visual critique, distill, typography, layout, polish and audit pass. The detector was run on the source and rendered localhost, and its screenshot command was run at all three primary sizes. The original scan flagged the kicker, nested cards and overly long notes. The final rendered desktop and phone scans flag the deliberately warm paper palette. The source-only scan additionally flags two insets that Chrome renders with spacing. No design service account was needed. [Impeccable](https://github.com/pbakaus/impeccable)

PR #12 owns the D2 report. PR #13 owns Comparison and the Model Estimator. Keep this redesign for review after the November 24, 11:59 PM ET D2 submission, then recapture figures from the integrated final build.
