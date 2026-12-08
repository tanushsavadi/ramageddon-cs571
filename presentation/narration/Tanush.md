# Tanush: `03_Tanush_Demo.mp4`

You record the **third** of three videos. Show: **Live atlas, then slide 6**. Target length: **about 2:50-3:00** (synthetic estimate 2:53 at 145 words per minute).

- **Open:** the atlas, plus `recording/03_Tanush_closing.png` (slide 6) in a second tab.
- **Start:** Follow the setup in `RECORDING.md`: hard-refresh `http://127.0.0.1:8766/atlas/?ramView=1`, put the closing slide in the next tab, go full screen on the atlas tab. Start recording, wait about one second, then speak.
- **End:** After "Thanks for watching!", hold on slide 6 for about three seconds, then stop recording.
- **Handoff:** Your first line picks up from Aarya's design slide, so don't greet again. You end the whole video.
- Settings, audio and export are in [`RECORDING.md`](../RECORDING.md). Keep every number exactly as written; small wording changes are fine.

## Your script (spoken words only)

**Demo: the analyst's question**

Here's our atlas. Each diamond is a manufacturer, and each dot is one of its accelerators. Searching for the H100 shows its exact specs, including that 295. Now the analyst's question. On a log scale, steady growth is a straight line, and the band shows the fit's uncertainty. Using each chip's fastest format, FLOP per byte grows about 1.7 times every two years. But if we hold precision at FP16, it drops to 1.16.

**Demo: comparing precisions and recent hardware**

The Growth view puts every precision on one scale, with 95% intervals. Each row uses the chips that report that precision. FP8 depends on which records we include, so we show both: 1.30 with the records our audit flagged for checking, 1.00 without. For recent hardware, we brush 2022 onward: 0.95, but with an interval from 0.73 to 1.25, so it isn't a clear reversal. The linked network now shows just those recent chips.

**Demo: the planner's decision**

Now the planner, choosing between an H100 and an H200. Roofline shows each chip's theoretical ceiling for a workload: same peak compute, but the H200 has 4.8 terabytes per second instead of 3.35, so its FLOP per byte falls from 295 to 206. For a workload doing 100 FLOP per byte, both are limited by bandwidth: about 480 teraflops for the H200 versus 335. At 1,000, both hit the same compute ceiling, so the H200's value depends on the workload. Our shortlist carries over: at 16-bit, DeepSeek-V3's weights need at least 17 H100s or 10 H200s. Stored at 8 bits, that's 9 or 5. That's a lower bound for the weights, not a full deployment.

**Demo: RAM price context**

And our name: retail RAM prices turned up in mid-2025, and by October 2026 DDR5 was up 323% on a year earlier. That's consumer context, not a cause.

**Slide 6: conclusion**

So: at each chip's fastest format, compute clearly outpaces bandwidth, but at a fixed precision the gap shrinks, almost to nothing at FP32. The rows use different chips, so this doesn't settle the paper's claim, but how big the memory wall looks depends on which FLOPs you count. Thanks for watching!

## Cue sheet

Elapsed time is into your recording, from the synthetic estimate; a real take will drift a few seconds. Each click goes at the start of the line it sits beside. **See** is what should be on screen; if it isn't, stop and retake.

| Elapsed | Do | See | Say |
| ---: | --- | --- | --- |
| **0:00** | **Demo: the analyst's question** | | |
| | Chrome full screen on `http://127.0.0.1:8766/atlas/?ramView=1` after a hard refresh (Network view, empty shortlist). A second tab holds the closing slide. Start recording, wait one second, then speak. |  | Here's our atlas. Each diamond is a manufacturer, and each dot is one of its accelerators. |
| | press `/`, type `H100 SXM`, press Enter. | the map moves to the H100; the dossier on the right shows 295.4 FLOP/byte. | Searching for the H100 shows its exact specs, including that 295. |
| | click the investigation **Does precision change the story?** | Release timeline, fastest reported float; evidence panel 1.72× per two years, n = 86. | Now the analyst's question. On a log scale, steady growth is a straight line, and the band shows the fit's uncertainty. |
| |  |  | Using each chip's fastest format, FLOP per byte grows about 1.7 times every two years. |
| | in the left rail, change **Numerical precision** to **Dense FP16/BF16**. Hold about 1.5 s on the flat line after the sentence. | 1.16× per two years, n = 50. | But if we hold precision at FP16, it drops to 1.16. |
| **0:36** | **Demo: comparing precisions and recent hardware** | | |
| | dock ▸ **Analysis** ▸ **Growth**. Move the pointer slowly down the rows. | five rows on one log scale; FP32 FLOP/byte 1.03×. | The Growth view puts every precision on one scale, with 95% intervals. Each row uses the chips that report that precision. |
| | point at the **FP8 screening sensitivity** card at the top. | 1.30× (n = 18) with screened records, 1.00× (n = 11) without. | FP8 depends on which records we include, so we show both: 1.30 with the records our audit flagged for checking, 1.00 without. |
| | dock ▸ **Timeline**. Drag the year strip under the chart from 2022 to the right end. Point at the evidence panel. | 0.95× per two years, n = 40, interval 0.73–1.25×; rail shows Release years 2022–2026. | For recent hardware, we brush 2022 onward: 0.95, but with an interval from 0.73 to 1.25, so it isn't a clear reversal. |
| | dock ▸ **Network**. | subtitle "66 variants · 16 manufacturers · 2022–2026". | The linked network now shows just those recent chips. |
| **1:15** | **Demo: the planner's decision** | | |
| | click the investigation **H100 vs. H200** (it clears the years and shortlists both chips). |  | Now the planner, choosing between an H100 and an H200. |
| | click **Open Roofline** (under the dossier buttons). Point at the two entries beside the chart. | H100 335 TFLOP/s, ridge 295.4 FLOP/byte; H200 480 TFLOP/s, ridge 206.1 FLOP/byte at 4.8 TB/s; slider at 100 FLOP/byte. | Roofline shows each chip's theoretical ceiling for a workload: same peak compute, but the H200 has 4.8 terabytes per second instead of 3.35, so its FLOP per byte falls from 295 to 206. |
| |  |  | For a workload doing 100 FLOP per byte, both are limited by bandwidth: about 480 teraflops for the H200 versus 335. |
| | drag the intensity slider from 100 to 1,000 and let the two curves meet (about 1 s). | both at 989.5 TFLOP/s. | At 1,000, both hit the same compute ceiling, so the H200's value depends on the workload. |
| | click the investigation **Can this hardware hold DeepSeek-V3?** | 1,342 GB at 16-bit; at least 17 H100s and 10 H200s. | Our shortlist carries over: at 16-bit, DeepSeek-V3's weights need at least 17 H100s or 10 H200s. |
| | under Weight storage format, select **FP8**. | 671 GB; at least 9 and 5. | Stored at 8 bits, that's 9 or 5. That's a lower bound for the weights, not a full deployment. |
| **2:12** | **Demo: RAM price context** | | |
| | click the investigation **What happened to retail RAM?** Leave it on October 2026. | first positive months DDR4 July 2025, DDR5 September 2025 (above the chart); October 2026: DDR5 +322.79% (61 products), DDR4 +106.66%. | And our name: retail RAM prices turned up in mid-2025, and by October 2026 DDR5 was up 323% on a year earlier. That's consumer context, not a cause. |
| **2:28** | **Slide 6: conclusion** | | |
| | press `Ctrl+Tab` to the closing-slide tab. | slide 6, the dumbbell chart. | So: at each chip's fastest format, compute clearly outpaces bandwidth, but at a fixed precision the gap shrinks, almost to nothing at FP32. |
| |  |  | The rows use different chips, so this doesn't settle the paper's claim, but how big the memory wall looks depends on which FLOPs you count. Thanks for watching! |
| | hold about 3 s on slide 6 after the last word, then stop recording. | | |

**If you're running long:** shorten the RAM line to "Retail RAM prices turned up in mid-2025; by October 2026 DDR5 was up 323%. Context, not a cause," or skip block 9 and go straight from DeepSeek to the closing slide (saves about 15 s). Don't cut the FP8 or brush uncertainty lines.

## How to say the tricky bits

- **FP32**: F-P-thirty-two
- **FP16**: F-P-sixteen
- **FP8**: F-P-eight
- **H100**: H-one-hundred
- **H200**: H-two-hundred
- **3.35**: three point three five
- **4.8**: four point eight
- **1.16**: one point one six
- **1.30**: one point three oh
- **1.00**: one point oh oh
- **0.95**: zero point nine five
- **0.73**: zero point seven three
- **1.25**: one point two five
- **DeepSeek-V3**: DeepSeek V-three
- **DDR5**: D-D-R-five
- **323%**: three hundred twenty-three percent

_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._
