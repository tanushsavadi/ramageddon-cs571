# Gaurang's narration

Blocks 3, 6, 8 · about 1:46 in total at a relaxed pace (about 140 words per minute, including the short holds).

Record each block as its own file, named like `0N_gaurang.m4a`. Read the plain lines; the italic notes are the screen recorder's clicks, so you know what viewers see. Small wording changes are fine, but keep every number exactly as written.

---

## Block 3 · Slide 3: the data

Starts about 0:53 into the video · about 33 s

> *Screen: Slide 3.*

Our core data is Epoch AI's 183 accelerators. By default we show the 147 that aren't consumer or workstation GPUs, with peak compute per precision, bandwidth and capacity.

Epoch's model data gives us parameter counts, and MemRadar gives retail RAM prices, which we keep separate.

Two caveats: these are theoretical peaks, and not every chip reports every precision, so each precision has its own sample of chips.

---

## Block 6 · Demo: growth evidence and brushing

Starts about 2:29 into the video · about 53 s

> *Screen: open **Analysis ▸ Growth** from the dock. Move the pointer slowly down the rows.*

Growth puts every precision on one shared scale, with 95% intervals, so the analyst can compare them at a glance.

Each row has its own chips. At FP32, compute and bandwidth move almost together.

> *Screen: point at the **FP8 screening sensitivity** card.*

The FP8 result depends on which records we include, so after feedback on our first report, we show both fits: 1.30 with the screened records, 1.00 without.

> *Screen: click **Timeline** in the dock. Drag the year strip under the chart from 2022 to the right end. Point at the interval in the evidence panel. Hold 1.5 s after the block.*

Back in the timeline, I'll brush 2022 onward. Recent chips at FP16 give 0.95, but the interval runs from 0.73 to 1.25, so it's not a clear reversal.

This year range also filters the network, matrix and Growth, but not RAM prices.

---

## Block 8 · Demo: RAM price context

Starts about 4:19 into the video · about 20 s

> *Screen: click the investigation **What happened to retail RAM?** Leave it on October 2026.*

And where does the name come from? In October 2026, retail DDR5 prices were up 323% from a year earlier, across 61 matched products.

It's a separate consumer sample, so it's context, not an explanation.

---

## How to say the tricky bits

- **FP32**: F-P-thirty-two
- **FP16**: F-P-sixteen
- **FP8**: F-P-eight
- **1.30**: one point three oh
- **1.00**: one point oh oh
- **0.95**: zero point nine five
- **0.73**: zero point seven three
- **1.25**: one point two five
- **DDR5**: D-D-R-five
- **MemRadar**: Mem-Radar
- **323%**: three hundred twenty-three percent

_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._
