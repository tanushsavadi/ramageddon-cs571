# RAMageddon production review

Open the [local hardware atlas](http://127.0.0.1:8766/atlas/) from a server running at the repository root. The opening view is Network. Use the dock to switch to Floorplan, Timeline or Matrix. Analysis opens Growth, Roofline, Comparison and RAM price context.

## Rendered evidence

The full-size captures and recording are local. The repository carries the two compressed before-and-after comparisons using RAMageddon screens.

| View | Browser capture |
| --- | --- |
| Network | [Overview](design-references/bl00d-money/captures/production/network.png) · [H100 neighborhood](design-references/bl00d-money/captures/production/network-h100.png) |
| Floorplan | [Manufacturer coverage](design-references/bl00d-money/captures/production/floorplan.png) |
| Timeline | [Release date](design-references/bl00d-money/captures/production/timeline.png) · [Manufacturer distributions](design-references/bl00d-money/captures/production/manufacturer-distribution.png) · [Memory tradeoffs](design-references/bl00d-money/captures/production/memory-tradeoffs.png) · [FP8 screening](design-references/bl00d-money/captures/production/fp8-timeline.png) |
| Precision matrix | [Coverage](design-references/bl00d-money/captures/production/matrix.png) · [Withheld FP8 cell](design-references/bl00d-money/captures/production/matrix-withheld.png) |
| Growth | [Fits and approximate intervals](design-references/bl00d-money/captures/production/growth.png) |
| Roofline | [H100 and H200](design-references/bl00d-money/captures/production/roofline.png) |
| Comparison and model planning | [Aligned measures](design-references/bl00d-money/captures/production/comparison.png) · [DeepSeek-V3 weights](design-references/bl00d-money/captures/production/model-planning.png) |
| RAM price context | [DDR4 and DDR5](design-references/bl00d-money/captures/production/prices.png) |

[All eight views](design-references/bl00d-money/captures/production/all-modes.webp) · [Overview-to-focus recording](design-references/bl00d-money/captures/production/overview-to-focus.webm) · [Mobile dossier](design-references/bl00d-money/captures/production/mobile-h100.png) · [Local reference comparison](design-references/bl00d-money/captures/production/reference-and-production.webp) · [Before and after](atlas-previews/overview-before-after.webp) · [H100 before and after](atlas-previews/h100-before-after.webp)

## Test results

- 51 Node tests passed, including all 49 original tests and two new matrix tests.
- All four submitted Research Atlas Chrome suites passed. Growth and prices reported 13 scenarios and zero browser faults.
- The production browser suite passed in Chrome, Firefox and Playwright WebKit. For each engine it exercised all eight modes at 1440, 1200, 1024, 768, 390 and 320 CSS px, and a 390 px touch selection and dismissal. The analytical flow also ran with reduced motion, keyboard navigation, URL restoration, empty states and both brushes.
- An axe-core WCAG 2/2.1 A and AA rules scan reported no violations across the eight default desktop modes. Keyboard and visual checks were performed separately. The WebKit pass uses the browser engine through Playwright.

## Independent verification

- **Astra High, analytical acceptance** tested T1–T9 in the integrated app and independently recomputed all five default and screened fit estimates and intervals from the frozen CSV. Tested actual pointer and keyboard price selection, year brushing into Floorplan, Matrix and Growth, joint memory candidate selection, share restoration, and same-date unavailable fits.
- **Terra Medium, visual acceptance** reviewed all eight views at 1440, 768, 390 and 320 CSS px and compared Network and H100 focus with the live reference and captured states.
- The analytical reviewer found that an existing shortlist could override the named H100/H200 pair in the Roofline investigation. The guide now seeds that pair and keeps the shortlist in its original order. The visual reviewer found Roofline axis-label clipping at 320 px. The labels were resized to fit the narrow chart, then checked against the SVG viewport.
- One local headless Chrome timing sample measured about 206 ms from navigation to the first rendered marks. Mode activation through two animation frames ranged from 11 to 24 ms across the eight views. These are local loopback observations.

[Course coverage and T1–T9 oracles](task-data-traceability.md#production-verification) · [Verification suite](../atlas/atlas.browser.cjs) · [Evaluation protocol](user-evaluation.md) · [Five-minute demo](explorer-demo.md)

## Remaining scope

The production check uses desktop browsers with responsive and touch emulation. The human protocol is ready for consent-based sessions. The observed fit intervals describe fitted growth rates over the reported samples. Model planning gives weights-only lower bounds, and retail prices describe a separate matched-product sample. The share link carries hardware cohort, mode, metric, grouping, inspected chip and shortlist. Auxiliary controls such as a picked price month or a model input belong to the view’s current session.
