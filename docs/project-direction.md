# Project direction: what RAMageddon is about and what we build next

Written after an independent audit of Deliverable 1 (Nov 4, 2026). The Deliverable 2 section is **planning only**;
nothing here is implemented yet. Task details and feasibility: `docs/task-data-traceability.md`.

## The core story

**One sentence.** RAMageddon lets people check whether AI chips' compute has outgrown their memory bandwidth, and
see that the answer depends mostly on which number format you count.

**For classmates.** Every new AI chip advertises a bigger FLOP/s number, but that compute only helps if memory can
deliver data fast enough. People often quote "compute grows 3× every two years, memory bandwidth only 1.6×". We took
Epoch AI's table of 183 accelerators and computed FLOP per byte of bandwidth for each chip. When you count each chip
at its lowest precision (FP8, FP4 on new chips), compute per byte rises about 1.67× every two years. When you hold
the format fixed (FP32 or FP16), it barely moves. So most of the "memory wall" growth in these specs comes from
vendors adding lower-precision formats, not from faster arithmetic at the same precision. Our dashboard lets you
switch the format and watch the conclusion change.

**Central question.** Has AI accelerator compute outpaced memory bandwidth, and how does the answer depend on
numerical precision?

**Most important tasks.** T5 (does the gap hold at each precision?), T2 (at the precision I use, are newer chips
harder to feed?), T1 (compare my shortlisted chips at my precision).

**Primary view.** A scatter of chips: release date on x, FLOP/byte on a log y-axis, one point per chip, with a
fitted trend line, its 95% interval and the sample size.

**Main interaction.** A precision selector (FP32 / FP16-BF16 / FP8 / FP4 / lowest available) that recomputes every
chip's ratio and the trend. Selected chips stay highlighted when the format changes.

**Why this needs visualization, not a static report.** The conclusion depends on several choices at once: format,
whether to mix formats, which vendors, whether to keep unverified rows. With 5 formats × vendor filters × sample
choices, a static report would need dozens of figures, or would have to pick one combination for the reader, which is
exactly what the headline ratio does. Interaction lets users try those choices and keep track of the same chips while
they do. Static Figure 1 shows four formats side by side, but it cannot follow one chip across formats, and it cannot
show how the fit moves when a vendor or the unverified rows are removed.

**Limitations users must understand.**
1. These are peak datasheet numbers, not measured performance.
2. A high FLOP/byte means a workload *needs* high arithmetic intensity to avoid being bandwidth-limited (roofline
   ridge point). It does not prove any application is memory-bound.
3. FP8/FP4 have few chips, and the FP8 trend is not robust (1.40× → 1.00× without 8 unverified rows).
4. Fits are unweighted: one chip, one vote, regardless of how many were sold.
5. Memory prices are context only; nothing in our data links them causally to accelerators.

## Is the idea sound? (audit of the framing)

- **Meaningful problem.** Yes. The question has a widely repeated answer (3.0× vs 1.6×, Gholami et al.). Our data shows
  that answer depends on a hidden choice (precision). Revealing a hidden parameter is a good reason for an interactive
  view.
- **Data support.** Strong for FP32 and FP16/BF16 (65 and 51 chips over 9–14 years). Weak for FP8/FP4 (18 and 10 chips,
  2022–2026). That is fine as long as the interface shows n and the intervals. We refine the claim rather than drop
  the formats.
- **Is precision a real analytical dimension?** Yes. Moving from FP16 to FP8 or FP4 multiplies a chip's ratio by about 2× to 9×, and it is
  the dimension the headline numbers silently mix.
- **Focus.** One question, one main view, one main interaction. That is right-sized for one semester.
- **Claims we must not make.** Causation for prices, "memory-bound" for specific workloads, market-wide trends (the
  sample is not weighted by sales), or any FP8 trend claim beyond "uncertain".
- **Interesting beyond hype?** The analytical interest is the confound between precision and time. Lower formats
  were added over time, so "compute per byte over time" mixes a technology trend with a change of measuring unit.
  That would be worth visualizing for any domain with that structure.

## Role of the memory-price data

- **What connects it:** memory is the constraint in both. Accelerators are limited by how fast they read memory,
  consumers by what memory costs. They share only the topic and the time axis. **There is no join and no causal
  link in our data.**
- **Persona fit:** only P2 (the analyst) uses it, for T8–T9.
- **Recommendation:** keep it as a **secondary context panel or tab**, visibly separate from the hardware views, with
  a fixed caption saying it shows timing and size, not cause. It must not share axes with the hardware data. It is
  the first thing to cut if time runs short.

## Alignment with course material

Available and used: Lecture 2 (Data and Task Abstraction), Visualizing Tables (with notes), Colour in Data
Visualisation, Tutorial "Basic Charts, Scales, and Axes". **Not available on disk:** Lecture 3 *Marks and Channels* and
the *Visualization Dashboards* lecture. The marks-and-channels points below come from the short marks-and-channels
section of Visualizing Tables. Re-check them when we get those decks.

| Concept | Where it comes from | How we use it / should use it |
| --- | --- | --- |
| Items, attributes, attribute types, temporal position, derived attributes | Lecture 2 | Used in D1 Q4 and Fig. 3; correct |
| Ordered subtypes: ordinal, sequential, diverging (meaningful midpoint) | Lecture 2; Visualizing Tables | Number format = ordinal; growth factor diverging around 1×; price change diverging around 0% |
| {action, target} at analyze / search / query level | Lecture 2 (Brehmer & Munzner) | D1 Fig. 4. Choices are defensible (e.g. T2 "identify trend" could also be "summarize") |
| Right problem before right solution (domain → abstraction → encoding → evaluation) | Visualizing Tables, validation levels | D1 covers the first two levels; D2 adds encoding, the optional user evaluation adds the last |
| Position on a common scale is the most accurate channel | Visualizing Tables, marks and channels | Main view uses x/y position. Values to compare (T1) go on a dot plot, not bars, because bars on a log axis have no meaningful zero baseline |
| Avoid dual axes; use aligned small multiples when units differ | Visualizing Tables, pitfalls | FLOP/s and byte/s are never put on two y-axes; the derived ratio replaces that |
| Log scales for multi-order data | Tutorial (scaleLog) | Ratio and compute axes are log; must be labeled as log |
| Hue for categories (about 6–12 levels), luminance for order, grey + one highlight | Colour lecture | 21 manufacturers → top 5 + "Other"; precision as a luminance ramp if encoded by colour; selected chips highlighted, the rest grey |
| Overview first, details on demand; filtering; coordinated views | Not available (Dashboards lecture missing) | Planned below. Wording to be checked against the lecture once we have it |

No misapplications found in D1. One thing to avoid in D2: a line chart connecting chips across vendors. The
Visualizing Tables lecture warns that lines imply a meaningful order between items, so the main view should use
points plus a fit line.

## Deliverable 2 direction (planning, not implemented)

D2 (Nov 24) is a prototype PDF (sketches or screenshots allowed); the final demo (Dec 8) needs the working dashboard.

| View | Tasks | Attributes | Encoding (course-grounded) | Interaction |
| --- | --- | --- | --- | --- |
| **A. Main scatter (primary)** | T2, T3, T5, T6, T7 | release date, FLOP/byte (current format), manufacturer, flags | Point marks; x = time, y = log FLOP/byte; grey points, vendor hue only on highlight; fit line + CI band + "n =" label | Precision selector; y-attribute switch (FLOP/byte, bandwidth, capacity); vendor/segment filter; "include unverified rows" toggle; hover details |
| **B. Growth panel** | T5 | fitted growth for compute and bandwidth per format | Dot-and-whisker on a log axis with a 1× reference line (like Fig. 1b) | Recomputes with A's filters; clicking a format sets A's precision |
| **C. Detail and comparison panel** | T1, T4 | selected chips' ratios per format, configuration, source; model parameters | Dot plot per chip (position, not bars); Rubin shown as a range across configurations | Chips selected in A appear here and stay highlighted across format changes; model + format picker gives "chips needed (weights only, lower bound)" |
| **D. Price context (secondary tab)** | T8, T9 | matched YoY %, products, low-n flag | Two lines (DDR4, DDR5) on one % axis with a zero line; hollow markers for low-n months | Hover for value + product count |

Coordination that earns its place: A ↔ C (selection) and A ↔ B (shared filters and format). D stays independent on
purpose, which also avoids implying a link between prices and hardware.

**Feasible scope.** A + B + C are the core and fit the remaining time with D3 (one dataset, about 150 rows, no
backend). D is small. The data is already cleaned, and `figures/fig_numbers.json` and the audits give expected values
to test the dashboard against.

**Not doing:** model-to-hardware joins (the Epoch data is too sparse), measured benchmarks, price forecasting,
causal analysis.

## Open questions for the team

- Verify the two high-ratio rows (AMD MI455X, Google TPU v8i) and MetaX MXC500 against vendor datasheets before D2.
- Decide whether the "lowest available format" series stays as a default or becomes an explicit option (it mixes formats).
- Get the Marks and Channels and Dashboards decks and check D2 terminology against them.
