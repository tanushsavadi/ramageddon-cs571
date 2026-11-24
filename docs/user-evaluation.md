# Optional RAMageddon user evaluation

Run a moderated task-based study with 3–5 volunteers after Atlas approval and before the December 8 demo.
The course project brief asks whether the visualization supports its intended users and analytical tasks.
The optional report covers the method, participants or context, collected data, analysis and findings.
It is worth up to five bonus points and allows up to two text pages and one figure page.

## Recruitment message

> Hi! Our COMPSCI 571 team is looking for volunteers to try RAMageddon, a dashboard for comparing
> accelerator specifications and exploring memory prices. We’re looking for people who have worked
> with GPUs or ML workloads, or who regularly read technical charts and reports. It takes about
> 15–20 minutes and can be done in person or over screen share. Participation is voluntary, and
> we’ll take de-identified notes on how the dashboard works for you. If you’re interested, reply
> with a couple of times you’re free and a sentence about your experience.

Aim for at least one volunteer familiar with GPU selection or ML infrastructure and one comfortable
reading technical or market charts. Recruit outside the project team.

## Facilitator instructions

1. Pilot all six core tasks on one integrated commit with `2026-11-04-r2`. Confirm the Comparison,
   estimator and RAM price paths. Use that same commit, desktop setup, task order and starting states
   for all participants. One teammate facilitates and a second takes notes when available.
2. **2 minutes for consent and framing.** Say “We’re testing the dashboard. You can skip any task or
   stop at any time. May we take de-identified written notes? Please say what you're looking for
   and what you think the chart is telling you as you work.” Take written notes with consent and
   follow course-staff instructions for handling them. Keep names and contact details out of study notes.
3. **1 minute for orientation.** Say “The dashboard contains accelerator specifications, model
   weight estimates and retail memory prices.” Point out the masthead navigation and hand over control.
   Give the participant only the prompts below.
4. **Up to 12 minutes for six core tasks.** Start each task from a fresh Hardware trends state with
   default filters and an empty shortlist, except session tasks 5 and 6. For
   session task 5, open `/dashboard/?ramView=1&chip=nvidia-h100-sxm5-80gb#comparison`.
   For session task 6, open **RAM price context** (**RAM price** on narrow screens). Reset or reload between tasks so a previous task
   does not supply the answer. Time from the end of the prompt. After about 60 seconds or when
   asked, use “What would you try next?” If the participant is still stuck, offer one neutral
   hint and record its wording. At about two minutes, record the result and move on. Ask “What
   told you that?” and record the chart, value or label they used.
5. **Optional 2-minute Roofline follow-up.** Decide at the pilot whether it fits the time. If included,
   use it for every participant after the core tasks. Close the guide and start the default example
   pair at dense FP16/BF16 and 100 FLOP/byte. In core task 1, note whether the participant finds
   **Explore a question** independently. On a phone, **Search** jumps to the chip inspector and a
   plotted selection offers an **Inspect** button. **Hardware sample filters** opens the
   manufacturer, release-year, segment and screening controls.
6. **2–3 minutes for the questionnaire and wrap-up.** Ask what slowed the participant down and what
   they would change. Thank them and explain how their notes will be used.

## Participant prompts

Copy this section for the participant. Give the tasks one at a time.

1. You're writing a short note about the memory wall. How did compute per byte change over two
   years at dense FP16/BF16? How does the result change if you use each chip's fastest reported
   floating-point format? What might affect the comparison?
2. You're choosing hardware for a memory-heavy workload. Among datacenter/other releases from
   2022 through 2024, which chip has the most off-chip memory? How does it compare with typical
   capacity in the same period?
3. Compare NVIDIA H100 SXM5 80GB and H200 SXM at dense FP16/BF16. How did compute per byte and
   memory bandwidth change? Add both chips to a shortlist and open their comparison.
4. For datacenter/other releases from 2022 through 2024 at dense FP16/BF16, compare the spread of
   compute per byte for NVIDIA and AMD. What can you conclude from the Biren group?
5. Estimate the minimum number of H100 SXM5 80GB chips needed to hold DeepSeek-V3's weights at 16
   bits and at 8 bits. What does the estimate cover?
6. You want to quote the October 2026 DDR5 year-over-year change. What number would you use,
   and how many matched products does it represent?

**Optional Roofline prompt.** Use the example pair to explore how arithmetic intensity affects
the comparison. What changes as you move the slider? What would you need to know about an
application before using this chart to make a claim about its performance?

## Facilitator answer key

| Session task | Expected r2 result and evidence |
| --- | --- |
| 1 (D1 T2/T5) | Dense FP16/BF16 is 1.16× per two years (fit n = 50) versus 1.72× (n = 86) for fastest reported float. The latter mixes formats, and the two groups cover different chips and release windows. Accept rounding and a correct description of the two fitted changes. |
| 2 (D1 T3) | AMD MI325X, 256 GB, versus an 80 GB median across 44 eligible variants. That's 176 GB more or 3.2× the median. |
| 3 (D1 T1/T6) | H100 → H200 is 295.4 → 206.1 FLOP/byte and 3.35 → 4.8 TB/s. Both have a 989.5 TFLOP/s peak. Both named chips reach Comparison. |
| 4 (D1 T7) | NVIDIA's 15 variants cover 37.0–403.2 FLOP/byte and span a wider range than AMD's three, at 185.0–246.7. Biren's single 624.4 FLOP/byte value describes one observation. |
| 5 (D1 T4) | 1,342 and 671 GB, yielding at least 17 and 9 H100s. This is a weights-only lower bound. Serving can also require KV cache, activations and runtime overhead. |
| 6 (D1 T9) | +322.79% (accept about +323%), 61 products, using the matched-product index. |
| Roofline | At 250 FLOP/byte H100 is bandwidth-limited at 837.5 TFLOP/s and H200 is compute-limited at 989.5. At 1,000 both reach 989.5. Accept other valid two-intensity comparisons. A workload claim needs its own off-chip intensity and measured performance. |

Tasks 1–4 have existing Explorer checks. The estimator and retail keys come from the processed
tables. Use the [integration checklist](task-data-traceability.md#team-integration-checklist)
to verify all nine D1 tasks, including price timing, before the study. The participant protocol
samples the main workflows to fit the session time.

## Observation sheet

**Session ID** ____  **Experience** ____  **Commit and snapshot** ____  **Browser/viewport** ____
**Notes consent** ____  **Facilitator/note-taker initials** ____

Use **independent / with help / incomplete** for completion and **correct / partial / wrong /
no answer** for accuracy. Count assistance even when the final answer is correct.

| Task | Completion | Accuracy | Seconds | Evidence, wrong turn or misread | Hint given / useful paraphrase |
| --- | --- | --- | ---: | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |
| Roofline (optional) | | | | | |

**Guide found independently** ____  **Most consequential friction** ____
**Questionnaire ratings and comments** ____

## Participant questionnaire

Rate each statement from 1 (strongly disagree) to 5 (strongly agree).

- I could find the controls I needed.
- I understood what the numbers I used represented.
- I could recover if I changed the wrong setting.

What one change would have helped most? Where, if anywhere, did you feel least confident in your answer?

## Optional PDF outline

- **Text page 1.** State the evaluation question, the r2 commit, recruitment and participant
  experience, the duration and task procedure, and what the team recorded. Describe the pilot
  and how the facilitators scored completion and accuracy.
- **Text page 2.** Summarize observed independent completion and correct answers as counts with
  denominators. Describe recurring wrong turns and interpretation problems. Tie the highest-priority
  changes to observations and distinguish completed fixes from planned follow-up. Note the small
  convenience sample and the limits of a short desktop study.
- **Figure page, if useful.** A per-task table or chart with independent/assisted/incomplete counts,
  accuracy and a short annotation for repeated issues. Label optional Roofline results separately.
  Use one de-identified example if it explains a design change.

The internal Chrome pilot verified all six answer-key entries on the final Atlas. The human sessions and report findings are pending.
