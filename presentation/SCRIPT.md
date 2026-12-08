# RAMageddon: five-minute script (three recordings)

This is the single source for the presentation. Each person records **one** video of their own
screen and voice, and the three videos are joined in order:

| Order | File | Speaker | Shows | Covers | Target |
| --- | --- | --- | --- | --- | --- |
| 1 | `01_Gaurang_Intro.mp4` | Gaurang | Slides 1–3 | The memory wall, why precision matters, our question, the data | about 1:00 |
| 2 | `02_Aarya_Intro.mp4` | Aarya | Slides 4–5 | Personas and tasks, the atlas design and why it fits | about 1:00 |
| 3 | `03_Tanush_Demo.mp4` | Tanush | Live atlas, then slide 6 | Analyst workflow, planner workflow, RAM context, conclusion | about 2:55 |

Slide 7 is an appendix for the submitted PDF and is not shown in the video.

Spoken lines start with `>`. **Screen** says what is visible, **Do** is a click or key press, and
**See** is what should appear (use it to check the take). Keep every number exactly as written;
small wording changes are fine. Timings are in `timing.md`, and each person's page is in
`narration/<Name>.md`. All of them are generated from this file, so edit only this file.

---

### 1 · Gaurang · Slide 1: the memory wall

**Screen:** Slide 1. Start recording on this slide and wait about one second before speaking.

> Hi, I'm Gaurang, and with Aarya and Tanush, this is RAMageddon.
> AI chips can only compute as fast as memory feeds them, and the fear that memory is falling behind is the memory wall.
> One 2024 paper says peak compute grew 3 times every two years, but DRAM bandwidth only 1.6.

### 2 · Gaurang · Slide 2: one chip, three peaks

**Do:** advance to slide 2.

> But peak compute depends on precision: fewer bits per number, more operations per second.
> On the H100, theoretical peak compute per byte of bandwidth is about 20 FLOP at FP32, 295 at FP16, and almost 600 at FP8.
> So our question: has compute outgrown memory bandwidth, and does the answer change with precision?

### 3 · Gaurang · Slide 3: our data

**Do:** advance to slide 3.

> Our data is Epoch AI's 183 accelerators: peak compute per precision, bandwidth and capacity. We focus on the 147 that aren't consumer or workstation GPUs.
> We add model sizes, and retail RAM prices, kept separate.
> These are theoretical peaks, and not every chip reports every precision. Aarya will explain who we built this for.

**End:** stay on slide 3 for about one second after the last word, then stop recording.

### 4 · Aarya · Slide 4: personas and tasks

**Screen:** Slide 4. Start recording on this slide and wait about one second before speaking.

> We designed for two personas.
> A planner wants chips that won't sit idle waiting on memory, so they compare a shortlist and check how many chips it takes to hold a model.
> An analyst wants to test whether compute outpaces bandwidth at each precision, where chips jumped, and when RAM prices turned up. Those are the tasks listed here.

### 5 · Aarya · Slide 5: our solution

**Do:** advance to slide 5.

> A table of 147 chips across four precisions can't show these trends, so we built a coordinated atlas.
> Users start from a question on the left, explore one view at a time, and get exact specs and evidence on the right.
> Each view matches a task, the trend views show sample sizes and uncertainty, and the shortlist and year range carry across views. Tanush will show how that works.

**End:** stay on slide 5 for about one second after the last word, then stop recording.

### 6 · Tanush · Demo: the analyst's question

**Start:** Chrome full screen on `http://127.0.0.1:8766/atlas/?ramView=1` after a hard refresh (Network view, empty shortlist). A second tab holds the closing slide. Start recording, wait one second, then speak.

> Here's our atlas. Each diamond is a manufacturer, and each dot is one of its accelerators.

**Do:** press `/`, type `H100 SXM`, press Enter.
**See:** the map moves to the H100; the dossier on the right shows 295.4 FLOP/byte.

> Searching for the H100 shows its exact specs, including that 295.

**Do:** click the investigation **Does precision change the story?**
**See:** Release timeline, fastest reported float; evidence panel 1.72× per two years, n = 86.

> Now the analyst's question. On a log scale, steady growth is a straight line, and the band shows the fit's uncertainty.
> Using each chip's fastest format, FLOP per byte grows about 1.7 times every two years.

**Do:** in the left rail, change **Numerical precision** to **Dense FP16/BF16**. Hold about 1.5 s on the flat line after the sentence.
**See:** 1.16× per two years, n = 50.

> But if we hold precision at FP16, it drops to 1.16.

### 7 · Tanush · Demo: comparing precisions and recent hardware

**Do:** dock ▸ **Analysis** ▸ **Growth**. Move the pointer slowly down the rows.
**See:** five rows on one log scale; FP32 FLOP/byte 1.03×.

> The Growth view puts every precision on one scale, with 95% intervals. Each row uses the chips that report that precision.

**Do:** point at the **FP8 screening sensitivity** card at the top.
**See:** 1.30× (n = 18) with screened records, 1.00× (n = 11) without.

> FP8 depends on which records we include, so we show both: 1.30 with the records our audit flagged for checking, 1.00 without.

**Do:** dock ▸ **Timeline**. Drag the year strip under the chart from 2022 to the right end. Point at the evidence panel.
**See:** 0.95× per two years, n = 40, interval 0.73–1.25×; rail shows Release years 2022–2026.

> For recent hardware, we brush 2022 onward: 0.95, but with an interval from 0.73 to 1.25, so it isn't a clear reversal.

**Do:** dock ▸ **Network**.
**See:** subtitle "66 variants · 16 manufacturers · 2022–2026".

> The linked network now shows just those recent chips.

### 8 · Tanush · Demo: the planner's decision

**Do:** click the investigation **H100 vs. H200** (it clears the years and shortlists both chips).

> Now the planner, choosing between an H100 and an H200.

**Do:** click **Open Roofline** (under the dossier buttons). Point at the two entries beside the chart.
**See:** H100 335 TFLOP/s, ridge 295.4 FLOP/byte; H200 480 TFLOP/s, ridge 206.1 FLOP/byte at 4.8 TB/s; slider at 100 FLOP/byte.

> Roofline shows each chip's theoretical ceiling for a workload: same peak compute, but the H200 has 4.8 terabytes per second instead of 3.35, so its FLOP per byte falls from 295 to 206.

> For a workload doing 100 FLOP per byte, both are limited by bandwidth: about 480 teraflops for the H200 versus 335.

**Do:** drag the intensity slider from 100 to 1,000 and let the two curves meet (about 1 s).
**See:** both at 989.5 TFLOP/s.

> At 1,000, both hit the same compute ceiling, so the H200's value depends on the workload.

**Do:** click the investigation **Can this hardware hold DeepSeek-V3?**
**See:** 1,342 GB at 16-bit; at least 17 H100s and 10 H200s.

> Our shortlist carries over: at 16-bit, DeepSeek-V3's weights need at least 17 H100s or 10 H200s.

**Do:** under Weight storage format, select **FP8**.
**See:** 671 GB; at least 9 and 5.

> Stored at 8 bits, that's 9 or 5. That's a lower bound for the weights, not a full deployment.

### 9 · Tanush · Demo: RAM price context

**Do:** click the investigation **What happened to retail RAM?** Leave it on October 2026.
**See:** first positive months DDR4 July 2025, DDR5 September 2025 (above the chart); October 2026: DDR5 +322.79% (61 products), DDR4 +106.66%.

> And our name: retail RAM prices turned up in mid-2025, and by October 2026 DDR5 was up 323% on a year earlier. That's consumer context, not a cause.

### 10 · Tanush · Slide 6: conclusion

**Do:** press `Ctrl+Tab` to the closing-slide tab.
**See:** slide 6, the dumbbell chart.

> So: at each chip's fastest format, compute clearly outpaces bandwidth, but at a fixed precision the gap shrinks, almost to nothing at FP32.
> The rows use different chips, so this doesn't settle the paper's claim, but how big the memory wall looks depends on which FLOPs you count. Thanks for watching!

**End:** hold about 3 s on slide 6 after the last word, then stop recording.
