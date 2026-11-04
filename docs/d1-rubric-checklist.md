# Deliverable 1 rubric checklist

Graded against the Deliverable 1 marking scheme in the course's *Semester Project Details* (40 points).
PDF: `deliverables/d1/RAMageddon_D1_FINAL.pdf`, 4 pages (pages 1–2 text, pages 3–4 figures). Checked on 2026-11-04.

**When uploading, tag pages:** Q1 → page 1 (and page 3 for Figures 1–2) · Q2 → page 1 · Q3 → page 2 ·
Q4 → pages 2 and 4 (Figures 3–4).

## Q1 Dataset Description (5 pts)

| Requirement | Where | Status |
| --- | --- | --- |
| Identify the dataset and its source | Q1 "What we use"; refs [1]–[4] | Done |
| Explain what the data represents | Q1 "What it represents"; Figure 3 | Done |
| Personal, research, organizational or public | Q1 "What it represents" (all public; Epoch = research; no personal data) | Done |
| Why it is interesting or important | Q1 "Why it is interesting" + Figure 1 | Done |
| Enough scope for meaningful analysis | Q1 "Scope and limits" (143 chips, 21 makers, 2008–2026, four formats) | Done |
| Limitations stated honestly | Q1 "Scope and limits"; Figure 1 caption | Done |

Estimate: **5/5.** Risk: the paragraph is dense. A grader could want a plainer one-line summary of each dataset.

## Q2 User Identification (10 pts)

| Requirement | Where | Status |
| --- | --- | --- |
| Background (knowledge, skills) | Persona table, row 1 | Done, both personas |
| Motivations and goals | Row 2 | Done |
| Tasks | Row 5, expanded in Q3 | Done |
| Context of use (when, where, why) | Row 3 (why is mostly carried by row 2) | Done |
| Challenges and constraints | Row 4 | Done |
| Several personas with different perspectives | Planner (decision-maker) vs. analyst (communicator) | Two personas |
| No invented user research | Stated: proposed personas, nobody interviewed | Done |

Estimate: **9/10.** Possible deduction: only two personas, both fairly technical. The rubric "encourages" more than one, and two is
what we were asked to keep, but a third, less technical persona would add a different perspective.

## Q3 Task Identification (10 pts)

| Requirement | Where | Status |
| --- | --- | --- |
| Meaningful tasks for each user | T1–T4 (P1), T5–T9 (P2) | Done |
| Domain language first | Q3 is written as the users would say it; abstraction only in Q4 | Done |
| Each task tied to the user's goals | Goal line per persona and a purpose clause per task | Done |
| Several tasks per persona | 4 and 5 | Done |
| Answerable with our data | Each task's attributes are listed in Figure 4 and exist in `data/processed/` | Done |
| Not interface actions | No task names a widget | Done |

Estimate: **9/10.** Possible deductions: T1 bundles two questions (ratio comparison and configuration check). The price tasks
(T8–T9) are secondary to the core question by design.

## Q4 Data and Task Abstraction (15 pts)

| Requirement | Where | Status |
| --- | --- | --- |
| Data types (items, attributes, positions) | Q4 data abstraction; Figure 3 | Done |
| Attribute types: categorical, ordinal, quantitative; sequential vs. diverging | Q4; Figure 3 column 3 | Done |
| Dataset type and organization | "three flat tables", aligned on time, not joined | Done |
| Relationships or structures | No links (explained with the 369/1,092 coverage), configuration as attribute | Done |
| Derived attributes | FLOP/byte (formula and units), weight size, chips needed, growth per 2 years | Done |
| Analytical operations | Figure 4: analyze, search and query actions + targets (Brehmer & Munzner, Lecture 2) | Done |
| Domain → abstract mapping | Figure 4, one row per Q3 task | Done |
| Roofline caveat (ratio ≠ proof of memory-bound) | Q4 paragraph after the formula | Done |

Estimate: **13–14/15.** Risks: (1) Figures 3–4 are tables on figure pages. If the grader counts tables as text, the text
limit is arguably exceeded. Moving them into the text would need about one page of cuts. (2) Some action choices are
debatable, e.g. T1 "Discover → Lookup → Compare" could also be read as Present. (3) Lecture 2's "cardinality" is covered by
the ranges in Figure 3 but never named as such.

## Overall

**Estimated 36–38 / 40.** Not 40: there are two personas only, the Figure 3–4 tables could be counted as text, and some
abstract-task labels are judgment calls.

## Checks run on the final PDF

- `pdfinfo`: 4 pages, US Letter. `scripts/build_d1.py` fails on any other page count.
- Every page rendered to an image and inspected: no clipped text, overflowing tables, or missing glyphs. All fonts embedded (`pdffonts`).
- Extracted text: all four Q headings and Figures 1–4 present. References [1]–[9] each cited in the body. No leftover Markdown.
- Numbers in the text checked against `data/processed/`, `docs/audits/growth_rates.md` and `figures/fig_numbers.json`.
- Full pipeline rerun from the raw snapshot reproduces every processed table and audit unchanged.

## Open items before submission

- [ ] Replace `TEAMMATE 2` and `TEAMMATE 3` in `deliverables/d1/report_source.md` with real names, then rebuild.
- [ ] Optional: verify MetaX MXC500 bandwidth and the 8 non-NVIDIA rows the sparsity screen flags against vendor datasheets (before Deliverable 2).
- [ ] Get the *Marks and Channels* and *Visualization Dashboards* decks for Deliverable 2. They were not available for this deliverable.
