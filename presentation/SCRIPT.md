# RAMageddon: five-minute script (three recordings)

This is the single source for the presentation. Gaurang and Aarya each record one video of their own
screen and voice. Tanush presents on camera over silent footage of the running atlas: the footage is captured
from the real atlas with every click timed to his lines, and his camera is added as a small picture in the top-right
corner, where it covers no chart, title or result.
The three videos are joined in order:

| Order | File | Speaker | Shows | Covers | Target |
| --- | --- | --- | --- | --- | --- |
| 1 | `01_Gaurang_Intro.mp4` | Gaurang | Slides 1–3 | The memory wall, why precision matters, our question, the data | about 1:00 |
| 2 | `02_Aarya_Intro.mp4` | Aarya | Slides 4–5 | Personas and tasks, the atlas design and why it fits | about 1:00 |
| 3 | `03_Tanush_Demo.mp4` | Tanush | Atlas demo, then slide 6 | The analyst's question, where the gap comes from, linked brushing, the planner's purchase, RAM context, the answer | about 2:50 (3:00 max) |

Spoken lines start with `>`. **Screen** says what is visible, **Do** is a click or key press, and
**See** is what should appear (use it to check the take). Keep every number exactly as written;
small wording changes are fine. Timings are in `timing.md`, and each person's page is in
`narration/<Name>.md`. All of them are generated from this file, so edit only this file.

---

### 1 · Gaurang · Slide 1: the memory wall

**Screen:** Slide 1. Start recording on this slide and wait about one second before speaking.

> Hi, I'm Gaurang, and with Aarya and Tanush, this is RAMageddon.
> As chips compute faster, memory bandwidth can become the bottleneck. That's the memory wall.
> One 2024 paper says peak compute grew 3 times every two years, but DRAM bandwidth only 1.6.

### 2 · Gaurang · Slide 2: one chip, three peaks

**Do:** advance to slide 2.

> But peak compute depends on precision: fewer bits per number, more operations.
> On the H100, theoretical peak compute per byte of bandwidth is about 20 FLOP at FP32, 295 at FP16, and almost 600 at FP8.
> So our question: has compute outgrown memory bandwidth, and does the answer change with precision?

### 3 · Gaurang · Slide 3: our data

**Do:** advance to slide 3.

> Our data is Epoch AI's 183 accelerators, with peak compute per precision, bandwidth and capacity; we focus on the 147 that aren't consumer or workstation GPUs.
> We add Epoch's AI models data for model sizes, and MemRadar's retail RAM prices, kept separate.
> These are theoretical peaks, and not every chip reports every precision. Aarya will explain who we built this for.

**End:** stay on slide 3 for about one second after the last word, then stop recording.

### 4 · Aarya · Slide 4: personas and tasks

**Screen:** Slide 4. Start recording on this slide and wait about one second before speaking.

> We designed for two personas.
> A planner wants chips that won't sit idle waiting on memory, so they compare a shortlist and check how many chips it takes to hold a model.
> An analyst wants to test whether compute outpaces bandwidth at each precision, where chips jumped, and when RAM prices turned up.

### 5 · Aarya · Slide 5: our solution

**Do:** advance to slide 5.

> A table of 147 chips across four precisions makes these trends hard to spot, so we built a coordinated atlas.
> Users start from a question on the left, explore one view at a time, and get exact specs and evidence on the right.
> Each view matches a task, the trend views show sample sizes and uncertainty, and the shortlist and year range carry across views. Tanush will show how that works.

**End:** stay on slide 5 for about one second after the last word, then stop recording.

### 6 · Tanush · Demo: the analyst's question

**Start:** the silent demo video opens on the atlas overview (Network view, Dense FP16/BF16, empty shortlist).

> Let's see how an analyst would use this, starting from an overview of every chip.

**Do:** click the investigation **Does precision change the story?**
**See:** Release timeline at Fastest reported float with its fitted line and band; evidence panel 1.72× per two years, n = 86.

> Our main question was whether compute outpaces memory bandwidth, so we plot compute per byte on a log scale, where steady growth reads as a straight line.

> At each chip's fastest format, it climbs about 1.7 times every two years. On paper, that's the memory wall.

**Do:** move the pointer to **Numerical precision** in the left rail and choose **Dense FP16/BF16**.
**See:** the line flattens; evidence panel 1.16× per two years, n = 50.

> But notice what happens when we switch to FP16: the trend almost flattens. That's fewer chips, so every fit shows its sample size.

### 7 · Tanush · Demo: where the gap comes from

**Do:** dock ▸ **Analysis** ▸ **Growth**.
**See:** five precision rows on one log scale; the Dense FP16/BF16 row is highlighted because it follows the precision just chosen.

> We designed it so users never start over: Growth keeps that precision and shows compute and bandwidth side by side.

**Do:** move the pointer to the bottom row (**Fastest reported float per chip**), then up to the FP32 row.
**See:** bottom row: the blue circle sits well right of the orange square; FP32 row: the two overlap.

> If we look here, at the fastest format compute in blue pulls well ahead of bandwidth in orange, but at FP32 they overlap.

**Do:** point at the **FP8 screening sensitivity** card at the top.
**See:** Screened records included 1.30× (n = 18); excluded 1.00× (n = 11).

> For FP8, rather than one estimate, we show both: 1.30 with the records our audit flagged, 1.00 without.

**Do:** dock ▸ **Timeline**, drag the year strip from 2022 to the right end, then dock ▸ **Network**.
**See:** timeline 0.95× per two years, n = 40, interval 0.73–1.25× (it spans 1), rail shows Release years 2022–2026; Network subtitle "66 variants · 16 manufacturers · 2022–2026".

> And with brushing and linking, selecting 2022 onward refits the trend, no clear change given the uncertainty, and the overview filters too.

### 8 · Tanush · Demo: the planner's decision

**Do:** click the investigation **H100 vs. H200** (it clears the years, shortlists both chips and opens the H100 dossier).
**See:** Timeline at Dense FP16/BF16 with the H100 labelled; dossier 295.4 FLOP/byte; shortlist 2.

> Now for our planner: H100 or H200? Both go on the shortlist, with specs on demand.

**Do:** click **Open Roofline** (under the dossier buttons).
**See:** H100 335 TFLOP/s, ridge 295.4 FLOP/byte at 3.35 TB/s; H200 480 TFLOP/s, ridge 206.1 FLOP/byte at 4.8 TB/s; slider at 100 FLOP/byte.

> Roofline picks up that shortlist. Same theoretical peak compute, but with more bandwidth, the H200 stops being memory-bound at 206 FLOP per byte, not 295, so at 100 its ceiling is about 40% higher.

**Do:** drag the intensity slider from 100 to 1,000.
**See:** both at 989.5 TFLOP/s.

> What's interesting is that at 1,000 the ceilings tie, so the H200 is only faster when bandwidth is the bottleneck.

**Do:** click the investigation **Can this hardware hold DeepSeek-V3?**
**See:** 1,342 GB at FP16/BF16; at least 17 H100s and 10 H200s; "Weights-only lower bound" note.

> And the same shortlist sizes a model: DeepSeek-V3's 16-bit weights alone need at least 17 H100s or 10 H200s.

### 9 · Tanush · Demo: RAM price context

**Do:** click the investigation **What happened to retail RAM?** Leave it on October 2026.
**See:** October 2026: DDR5 +322.79% (61 products), DDR4 +106.66% (27).

> Finally, the RAM in our name gets its own view, since it's separate retail data. DDR5 was up 323% year over year by October 2026. That's context, not a cause.

### 10 · Tanush · Slide 6: conclusion

**Do:** the video switches to slide 6.
**See:** slide 6, the dumbbell chart.

> So, our answer: on spec sheets, compute has outpaced bandwidth at each chip's fastest format, but fix the precision and the gap shrinks. Each row uses different chips, and our sample isn't the paper's, so we don't confirm or refute it.

> How big the memory wall looks depends on which FLOPs you count, and our linked views let people check that for themselves. Thanks for watching!

**End:** the video holds on slide 6 for about 2 s after the last word.
