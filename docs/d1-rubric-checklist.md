# Deliverable 1 rubric checklist

Graded against the Deliverable 1 marking scheme in the course's *Semester Project Details* (40 points).
PDF: `deliverables/d1/RAMageddon_D1_FINAL.pdf`, 4 pages (pages 1–2 text, pages 3–4 figures).
Re-graded independently from the final PDF on 2026-11-04, after the audit corrections.

**When uploading, tag pages:** Q1 → pages 1 and 3 (Figures 1–2) · Q2 → page 1 · Q3 → page 2 ·
Q4 → pages 2 and 4 (Figures 3–4).

## Q1 Dataset Description (5 pts): expected 5 (range 4.5–5)

| Requirement | Evidence in the PDF |
| --- | --- |
| Dataset and source | "What we use": Epoch ML Hardware [1], Epoch Notable Models [2], MemRadar [3], NVIDIA specs [4] |
| What the data represents | Peak datasheet specs per chip; models with parameter counts; matched retail price changes |
| Personal / research / public | "All sources are public and none of the data is personal"; Epoch = research datasets (CC BY 4.0) |
| Why interesting | Fixed-precision vs lowest-precision trend contrast (0.98×/1.13× vs 1.67×), DDR5 +323% |
| Enough scope | 143 dated chips, 16 manufacturers, 4 formats; Figures 1–2 show the scope |

Possible deduction: the "Scope and limits" paragraph is dense. Every limitation in it is needed, though.

## Q2 User Identification (10 pts): expected 9 (range 8–10)

Both personas cover background, motivation and goals, context of use, challenges and tasks. They are specific (a
university cluster planner; a newsletter analyst), have different perspectives (deciding vs. reporting), and are
honestly labelled as proposed, not interviewed.
Possible deductions: only two personas, both technical. The "why" of context of use is carried by the Motivation
row rather than the Context row.

## Q3 Task Identification (10 pts): expected 9 (range 8.5–10)

Nine tasks (4 + 5) in domain language, each with a purpose clause tied to the persona's goal, with concrete examples
(DeepSeek-V3 weights, H100 → H200). All are feasible with our data (`docs/task-data-traceability.md`).
Possible deductions: T1 bundles two questions. T8–T9 are context tasks rather than core ones (by design).

## Q4 Data and Task Abstraction (15 pts): expected 13.5 (range 12.5–15)

| Requirement | Evidence |
| --- | --- |
| Types and attributes | Q4 text + Figure 3: items, temporal positions, categorical / ordinal / quantitative, sequential vs diverging |
| Relationships and structures | No stored links (369/1,092 models list hardware); tables aligned on time; chips-needed computed on demand per model–chip–format; configuration in the NVIDIA table |
| Derived attributes | FLOP/byte (formula, units, roofline meaning and caveat), weight size, growth per 2 years |
| Analytical operations | Figure 4: analyze, search and query actions + targets for every task |
| Domain → abstract mapping | Figure 4, one row per Q3 task, with attributes used |

Possible deductions: (1) page limit. Figures 3–4 are tables on figure pages. The course says "2 pages of text + 2
pages for figures" and does not say whether tables count as figures, so a strict grader could count page 4 as text.
(2) Some labels are judgment calls (T2 "identify" vs "summarize"; T1 "discover" vs "present"). (3) It is dense for a
first deliverable.

## Overall: expected about 36.5 / 40 (range 34–39)

Not 40, because of: the page-4 interpretation risk, only two personas, debatable abstract-task labels, and density.
No rubric requirement is missing.

## Checks run on the final PDF

- `scripts/build_d1.py`: 4 pages (the build fails on any other count). All fonts embedded.
- All four pages rendered at 110 dpi and inspected: no clipping, overflow or missing glyphs.
- Extracted text: Q1–Q4 headings, Figures 1–4, team names and references [1]–[9] (each cited in the body) are all
  present, with no leftover Markdown.
- Numbers checked against `data/processed/`, `docs/audits/growth_rates.md` (including the new sensitivity table) and
  `figures/fig_numbers.json`.
- Full pipeline rerun: processed tables unchanged; the growth audit only gained the sensitivity section.

## Open items

- [x] Team names filled in (Tanush Savadi, Gaurang Patil, Aarya Doshi).
- [ ] Optional before D2: check AMD MI455X, Google TPU v8i and MetaX MXC500 against vendor datasheets.
- [ ] Get the *Marks and Channels* and *Visualization Dashboards* decks for Deliverable 2 (not on disk for D1).
