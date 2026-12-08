# Gaurang: `01_Gaurang_Intro.mp4`

You record the **first** of three videos. Show: **Slides 1-3**. Target length: **about 1:10-1:20** (synthetic estimate 1:16 at 145 words per minute).

- **Open:** `recording/01_Gaurang_slides.pdf` (slides 1-3 only).
- **Start:** Open the PDF full screen on slide 1. Start recording, wait about one second, then speak.
- **End:** After "Aarya will explain who we built this for," stay on slide 3 for about one second, then stop recording.
- **Handoff:** Your last line hands over to Aarya. Don't say goodbye; her video starts right after yours.
- Settings, audio and export are in [`RECORDING.md`](../RECORDING.md). Keep every number exactly as written; small wording changes are fine.

## Your script (spoken words only)

**Slide 1: the memory wall**

Hi, I'm Gaurang, and with Aarya and Tanush, this is RAMageddon. As chips compute faster, memory bandwidth can become the bottleneck. That's the memory wall. One 2024 paper says peak compute grew 3 times every two years, but DRAM bandwidth only 1.6.

**Slide 2: one chip, three peaks**

But peak compute depends on precision: fewer bits per number, more operations. On the H100, theoretical peak compute per byte of bandwidth is about 20 FLOP at FP32, 295 at FP16, and almost 600 at FP8. So our question: has compute outgrown memory bandwidth, and does the answer change with precision?

**Slide 3: our data**

Our data is Epoch AI's 183 accelerators, with peak compute per precision, bandwidth and capacity; we focus on the 147 that aren't consumer or workstation GPUs. We add Epoch's AI models data for model sizes, and MemRadar's retail RAM prices, kept separate. These are theoretical peaks, and not every chip reports every precision. Aarya will explain who we built this for.

## Slide cues

- **0:00** Slide 1: the memory wall: Slide 1. Start recording on this slide and wait about one second before speaking.
- **0:20** Slide 2: one chip, three peaks: advance to slide 2.
- **0:46** Slide 3: our data: advance to slide 3.

## How to say the tricky bits

- **FP32**: F-P-thirty-two
- **FP16**: F-P-sixteen
- **FP8**: F-P-eight
- **H100**: H-one-hundred
- **Epoch AI**: Epoch A-I
- **1.6**: one point six

_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._
