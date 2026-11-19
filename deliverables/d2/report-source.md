# RAMageddon · When Moore Met the Memory Wall

COMPSCI 571, Deliverable 2 · Tanush Savadi, Gaurang Patil, Aarya Doshi

Working outline. Replace instructions with the team's own account after integration. The
[design notes](../../docs/project-direction.md) and [submitted D1 tasks](../d1/RAMageddon_D1_FINAL.pdf)
are the content sources. Use the labels below for the submission page tags and update the numbers after export.

## Page 1 · Q1 Views and visual representations (4) and Q2 Interaction and navigation (4)

Open with one sentence on the question, the November 4 snapshot with the r2 hardware correction and the two personas.

**Q1.** Give each view one or two sentences on its items, marks, channels, scales and reference values.
Cover accelerator release date and log metric position, manufacturer and specification status, growth
points and intervals relative to 1×, aligned chip comparisons with exact specifications, and DDR4/DDR5
monthly matched-product lines relative to 0%. Make the market context separate from hardware analysis.

**Q2.** Walk through a hardware scenario. Change FP16/BF16 to another format, apply manufacturer
and release-year filters, inspect one chip, and compare selected chips. Explain the precision and filter link
to growth, persistent selection, and the independent model storage and RAM price controls. Cite the
figures that show these interactions.

## Page 2 · Q4 Design rationale and fit to D1 tasks (4)

Use the what, why and how framework. Link trends and outliers to temporal points (T2, T3, T6), vendor spread
to a common period and grouped marks (T7), and growth to same-chip paired fits with uncertainty (T5).
Link the shortlist and named configurations to T1 and the weights-only derivation to T4. Link the price line
and exact month/denominator lookup to T8–T9. Explain why fixed domains, positional channels and separate
market navigation help. Make two concrete tradeoffs from the design notes. State sample/verification limits
and the difference between datasheet peaks and application performance.

## Pages 3–5 · Q3 Prototype figures (3)

| Page | Figure plan |
| --- | --- |
| 3 | Hardware overview with the explorer, growth panel and navigation. Caption explains the marks and distinguishes the scatter and fit samples. |
| 4 | Linked states on shared scales. Use two format settings and a selected chip. Show coverage or the screened row toggle and describe the resulting change. |
| 5 | Comparison and weights, plus a separate RAM price detail. Show a named configuration and storage example, and a month with the change and matched count. |

## Assembly notes · remove from the PDF

The one-page Gradescope assignment requires one team PDF, up to two pages of text and three pages of figures,
tagged by question. A URL is optional. If something is unfinished, use an explicitly labeled sketch or mockup
and describe the planned interaction in its caption.

Run the [team integration checklist](../../docs/task-data-traceability.md#team-integration-checklist).
Use the same integrated Git commit and `2026-11-04-r2` data revision for all captures. Start the local server from the README
and use a desktop viewport around 1440 × 960 at 100% zoom. Reload without the demo query for the overview.
For the linked state, record the precision, manufacturer, year range and selected stable IDs in the caption or
source note. For comparison, use the demo shortlist and choose DeepSeek-V3 with 16-bit and 8-bit storage.
For prices, inspect October 2026 for DDR5, then capture a flagged month if space permits. Use the browser
screenshot tool to capture each panel or viewport. Crop empty margins and keep labels readable at PDF size.

Store selected captures in `deliverables/d2/figures/`. Keep the editable Markdown and any export styling with this
directory. One export route is Markdown → HTML with the existing `markdown` dependency → Chrome Print to PDF.
Use explicit page breaks, preview every page and check the final count with `pdfinfo`. Proposed tags are
Q1 → 1, Q2 → 1, Q3 → 3–5, and Q4 → 2. Adjust them to the actual PDF.
