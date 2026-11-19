# Optional RAMageddon user evaluation

Run this after integration and before the December 8 demonstration. Use the same integrated Git commit and
November 4 snapshot for every session. We want to see whether people can answer the planner's and analyst's
questions using the dashboard and explain the limits of their answers.

## Participants and setup

Recruit 3–5 volunteers. Include at least one person familiar with ML infrastructure or GPU selection and one
classmate who reads technical reports and understands graphs. Ask for consent to take anonymous notes, explain
that participation is voluntary and can stop at any time, and follow any course-staff instructions on consent
and data handling. Use participant IDs and short experience descriptions. Take written notes without recording
unless the participant separately agrees and course requirements permit it.

Allow about 20 minutes each. Use a desktop browser with the dashboard open. One teammate moderates and a
second takes notes when available. Use this introduction. “This dashboard lets planners and
analysts investigate accelerator specifications and use them to compare hardware, estimate weight storage,
and check matched memory prices.” Start each task on Hardware trends with default filters and an empty
shortlist, or start directly on the required route as specified. Ask participants to think aloud and use their
own words. Prompt neutrally after a pause, then record any assistance separately. Keep the answer key out of
the participant script.

## Tasks and moderator key

| # | Prompt | Expected answer and completion |
| --- | --- | --- |
| 1 | At dense FP16/BF16, how much did compute per byte change per two years? How does your answer change when you use each chip's fastest reported float setting? | 1.16× (n = 50) vs 1.72× (n = 86). Explain that the second option mixes reported formats and uses different chips. Accept “small fitted rise” at FP16 and “larger fitted rise” in mixed precision with that caveat. |
| 2 | For the 2022–2024 datacenter/other releases, find the chip with the most off-chip memory and compare it with typical capacity in the same filtered sample. | AMD MI325X, 256 GB, versus a 80 GB median across 44 variants, or 176 GB higher. |
| 3 | At dense FP16/BF16, find the NVIDIA H100 SXM5 80GB and H200 SXM. How did the ratio and bandwidth change? Add both to a comparison and open it. | 295.4 → 206.1 FLOP/byte and 3.35 → 4.8 TB/s; both have 989.5 TFLOP/s in the snapshot. Both IDs should reach comparison. |
| 4 | At dense FP16/BF16 for 2022–2024, compare the spread for NVIDIA and AMD. How much can you infer about Biren? | NVIDIA has 15 variants and a wider observed range than AMD's three. Biren is represented by one variant, about 624.4 FLOP/byte, so its row describes that chip alone. |
| 5 | Starting in chip comparison with H100 SXM5 80GB selected, estimate the minimum number of those chips to hold DeepSeek-V3 weights at 16 and 8 bits. | 1,342 GB and 671 GB; 17 and 9 H100s. Participant should describe a weights-only lower bound. |
| 6 | Starting on RAM price context, find the October 2026 DDR5 year-over-year change and the number of matched products. | +322.79% (accept approximately +323%), 61 products. |

Tasks 1–4 use checked explorer outputs, including the shortlist state and route for task 3. The numeric keys
for tasks 5 and 6 come from the processed model weights and retail tables. Before recruiting, pilot all six on the integrated build and
confirm the destination for task 3, both estimator settings, and the price interaction. Adjust prompts if
a path has changed, then use the same prompts and starting states for all participants.

## Optional follow-up for the final build

If the Roofline panel is included, allow up to two extra minutes after the six original tasks.
Use the same starting state for each participant. Close the guide, open Roofline with the default
example pair at dense FP16/BF16, and set arithmetic intensity to 100 FLOP/byte.

**Participant prompt.** “Use the example pair to investigate how arithmetic intensity affects how you
would compare their theoretical performance. What do you notice as you move the slider? What would
you need to know about an application before using this chart to make a claim about its performance?”

**Moderator key.** A participant can compare at least two intensities and explain how the lower of
the bandwidth and compute ceilings sets the displayed bound. For example, at 250 FLOP/byte the H100
is limited by bandwidth and the H200 reaches its compute ceiling. At 1,000 FLOP/byte both reach the same
ceiling. A workload claim requires its off-chip arithmetic intensity and actual performance evidence.
Record whether the participant reads a theoretical ceiling as a benchmark or can explain the
difference in their own words. Keep this follow-up separate from completion of the original tasks.

If the guided questions are included, record during task 1 whether the participant finds and uses
the optional guide before any hint. Keep the original prompt and record which evidence they cite.

## Record each session

Give each task up to about two minutes. Record **independent**, **with help**, or **incomplete** and keep
answer correctness separate from completion. After each task ask “What told you that was the answer?”
and “What, if anything, slowed you down?” For a wrong answer, note what the participant thought the
chart or label meant before explaining it. At the end ask for 1–5 ratings (strongly disagree to strongly
agree) on “I could find the controls I needed,” “I understood the numbers I used,” and “I could recover if
I chose the wrong filter.” Ask “Which one change would have helped you most?”

| Participant ID / relevant experience | Build | Task | Completion | Correct / partial / wrong | Seconds | Wrong turn / hint / paraphrase |
| --- | --- | --- | --- | --- | --- | --- |
| P__ / __ | __ | __ | __ | __ | __ | __ |

Summarize independent completions per task, the most common wrong answers, and where people needed help.
Prioritize repeated misinterpretations of a metric or denominator, then repeated navigation problems.
Recheck the affected tasks after a fix. For the optional submission, describe the method, participants,
data and findings in up to two text pages and one figure page. A per-task completion table is enough
for a study this size. The protocol is ready for an integrated-build pilot.
