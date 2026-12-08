# Tanush: `03_Tanush_Demo.mp4`

You record the **third** of three videos. Show: **Silent atlas footage with your camera in the top-right corner, then slide 6**. Target length: **2:53 (the footage length)**.

- **Open:** QuickTime recording your camera and microphone, and the prompter page playing the silent footage.
- **Start:** Start the QuickTime recording, then press Space in the prompter: after a 3-2-1 countdown and a beep the footage plays, and every click happens on its own. Say each line as it turns white (see `RECORDING.md`, section 3).
- **End:** After "Thanks for watching!", hold for the two seconds left on slide 6, then stop the QuickTime recording.
- **Handoff:** Your first line picks up from Aarya's design slide, so don't greet again. You end the whole video.
- Settings, audio and export are in [`RECORDING.md`](../RECORDING.md). Keep every number exactly as written; small wording changes are fine.

## Your script (spoken words only)

**Demo: the analyst's question**

Our node-link diagram connects accelerators to manufacturers. Let's start with a question: is compute outpacing memory bandwidth? We use a log scale to make growth trends easier to compare. At each chip's fastest format, staying busy takes about 1.7 times as much math per byte every two years. But watch the trend flatten at FP16. The gap depends on precision. We show sample size because chip coverage varies.

**Demo: where the gap comes from**

We can explore this further in our Growth view, which carries over the selected precision. At the fastest format, compute pulls well ahead of bandwidth. At FP32, they grow almost in step. The FP8 estimate goes from 1.30 to 1.00 when we exclude flagged records. The trend is sensitive to the data. We can narrow our focus to hardware released from 2022 onward. There's no clear sign the gap is growing. The network updates automatically.

**Demo: the planner's decision**

Say you're choosing between an H100 and an H200. Which one makes more sense really depends on your workload. For this memory-bound workload, the H200's extra bandwidth gives it about 40 percent more theoretical throughput. But as we move toward compute-bound workloads, that advantage disappears. Memory capacity matters too. For DeepSeek-V3, more memory per GPU means fewer GPUs just to fit the weights.

**Demo: RAM price context**

We also wanted to consider affordability. DDR4 and DDR5 price growth tracked closely before DDR4 cooled faster. We show this separately because our data doesn't establish the cause.

**Slide 6: conclusion**

Our biggest takeaway is that the memory wall is more nuanced than it initially appears. How we measure compute changes how large the gap looks, and the practical impact depends on the workload. Our coordinated views let you explore these trade-offs and see what they mean for your hardware decisions. Thanks for watching!

## Cue sheet

Elapsed time follows the footage clock. The [printable cue sheet](../local/out/CUE_SHEET.md) lists each speaking window. The clicks happen in the footage, so you only speak. **See** is what's on screen as you say the line.

| Elapsed | Do | See | Say |
| ---: | --- | --- | --- |
| **0:00.0** | **Demo: the analyst's question** | | |
| | the silent demo video opens on the atlas overview (Network view, Dense FP16/BF16, empty shortlist). |  | Our node-link diagram connects accelerators to manufacturers. |
| | click the investigation **Does precision change the story?** | Release timeline at Fastest reported float with its fitted line and band; evidence panel 1.72× per two years, n = 86. | Let's start with a question: is compute outpacing memory bandwidth? We use a log scale to make growth trends easier to compare. |
| |  |  | At each chip's fastest format, staying busy takes about 1.7 times as much math per byte every two years. |
| | move the pointer to **Numerical precision** in the left rail and choose **Dense FP16/BF16**. | the line flattens; evidence panel 1.16× per two years, n = 50. | But watch the trend flatten at FP16. The gap depends on precision. We show sample size because chip coverage varies. |
| **0:40.0** | **Demo: where the gap comes from** | | |
| | dock ▸ **Analysis** ▸ **Growth**. | five precision rows on one log scale; the Dense FP16/BF16 row is highlighted because it follows the precision just chosen. | We can explore this further in our Growth view, which carries over the selected precision. |
| | move the pointer to the bottom row (**Fastest reported float per chip**), then up to the FP32 row. | bottom row: the blue circle sits well right of the orange square; FP32 row: the two overlap. | At the fastest format, compute pulls well ahead of bandwidth. At FP32, they grow almost in step. |
| | point at the **FP8 screening sensitivity** card at the top. | Screened records included 1.30× (n = 18); excluded 1.00× (n = 11). | The FP8 estimate goes from 1.30 to 1.00 when we exclude flagged records. The trend is sensitive to the data. |
| | dock ▸ **Timeline**, drag the year strip from 2022 to the right end, then dock ▸ **Network**. | timeline 0.95× per two years, n = 40, interval 0.73–1.25× (it spans 1), rail shows Release years 2022–2026; Network subtitle "66 variants · 16 manufacturers · 2022–2026". | We can narrow our focus to hardware released from 2022 onward. There's no clear sign the gap is growing. The network updates automatically. |
| **1:20.7** | **Demo: the planner's decision** | | |
| | click the investigation **H100 vs. H200** (it clears the years, shortlists both chips and opens the H100 dossier). | Timeline at Dense FP16/BF16 with the H100 labelled; dossier 295.4 FLOP/byte; shortlist 2. | Say you're choosing between an H100 and an H200. |
| | click **Open Roofline** (under the dossier buttons). | H100 335 TFLOP/s, ridge 295.4 FLOP/byte at 3.35 TB/s; H200 480 TFLOP/s, ridge 206.1 FLOP/byte at 4.8 TB/s; slider at 100 FLOP/byte. | Which one makes more sense really depends on your workload. For this memory-bound workload, the H200's extra bandwidth gives it about 40 percent more theoretical throughput. |
| | drag the intensity slider from 100 to 1,000. | both at 989.5 TFLOP/s. | But as we move toward compute-bound workloads, that advantage disappears. |
| | click the investigation **Can this hardware hold DeepSeek-V3?** | 1,342 GB at FP16/BF16; at least 17 H100s and 10 H200s; "Weights-only lower bound" note. | Memory capacity matters too. For DeepSeek-V3, more memory per GPU means fewer GPUs just to fit the weights. |
| **2:07.9** | **Demo: RAM price context** | | |
| | click the investigation **What happened to retail RAM?** Leave it on October 2026. | Both year-over-year rates climb, then DDR4 cools faster. October 2026: DDR5 +322.79% (61 products), DDR4 +106.66% (27). | We also wanted to consider affordability. DDR4 and DDR5 price growth tracked closely before DDR4 cooled faster. We show this separately because our data doesn't establish the cause. |
| **2:24.5** | **Slide 6: conclusion** | | |
| | the video switches to slide 6. | slide 6, the dumbbell chart. | Our biggest takeaway is that the memory wall is more nuanced than it initially appears. How we measure compute changes how large the gap looks, and the practical impact depends on the workload. |
| |  |  | Our coordinated views let you explore these trade-offs and see what they mean for your hardware decisions. Thanks for watching! |
| | the video holds on slide 6 for about 2 s after the last word. | | |

**If the team video runs past 5:00:** the footage can be rebuilt shorter, or without block 9 (the RAM line), which saves about 15 s. Don't cut the FP8 line, the sample-size line or the closing takeaway about precision and workload.

## How to say the tricky bits

- **FP32**: F-P-thirty-two
- **FP16**: F-P-sixteen
- **FP8**: F-P-eight
- **H100**: H-one-hundred
- **H200**: H-two-hundred
- **1.30**: one point three oh
- **1.00**: one point oh oh
- **DeepSeek-V3**: DeepSeek V-three
- **DDR4**: D-D-R-four
- **DDR5**: D-D-R-five
- **1.7**: one point seven
- **40 percent**: forty percent
- **FLOPs**: flops

_This narration follows the [local prompter cues](../local/out/cues.json) for the finished footage._
