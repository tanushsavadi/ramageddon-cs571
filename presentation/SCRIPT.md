# RAMageddon: five-minute script and demo storyboard

Target length about 4:45–4:55. Each block lists who speaks, what is on screen, and the clicks the screen
recorder makes. Spoken lines start with `>`. Read them the way you'd explain it to a friend; small
wording changes are fine as long as the numbers stay exactly as written.

Timings come from `timing.md`, which `tools/time_script.py` regenerates from this file. At a relaxed
pace of about 140 spoken words per minute the video runs about 4:50; if you speak faster, keep the
holds rather than adding words. If a real read-through runs past 5:00, cut in this order: (1) block 8
becomes "And finally, the name: in October 2026, retail DDR5 prices were up 323% year over year." / "That's
separate consumer context."; (2) drop "Distance is just layout." in block 5; (3) drop the last
sentence of block 6. The click timings were checked with `tools/dry_run.cjs` at the fast
end (150 wpm): every action fits inside its own sentence, so a slower read only adds room.
Each person's lines are also in `narration/<Name>.md`, generated from this file.

## Who says what

| Speaker | Blocks | Purpose in the story |
| --- | --- | --- |
| Tanush | 1, 2, 5, 9 | Sets up the claim and why precision matters, opens the atlas, makes the precision switch, closes |
| Gaurang | 3, 6, 8 | Explains the data, reads the growth evidence, brushes the year range, covers RAM prices |
| Aarya | 4, 7 | Introduces the two users and the atlas layout, runs the planner's H100 vs. H200 decision |

---

### 1 · Tanush · Slide 1: the claim

**Screen:** Slide 1. Hold one second on the title before speaking.

> Hi, I'm Tanush, and with Gaurang and Aarya, this is RAMageddon.
> A popular idea is that AI chips are outrunning their memory.
> The 2024 paper "AI and Memory Wall" put numbers on it: over twenty years, peak server compute grew about 3 times every two years, and DRAM bandwidth only about 1.6.

### 2 · Tanush · Slide 2: same chip, three peaks

**Screen:** Slide 2.

> That got us wondering: peak compute at which precision?
> Take the H100, with 3.35 terabytes per second of bandwidth.
> Divide its theoretical peak by that bandwidth, and you get about 20 FLOP per byte at FP32, 295 at FP16, and almost 600 at FP8.
> Newer chips keep adding smaller formats, so "peak FLOP/s" keeps changing meaning.

### 3 · Gaurang · Slide 3: the data

**Screen:** Slide 3.

> Our core data is Epoch AI's 183 accelerators. By default we show the 147 that aren't consumer or workstation GPUs, with peak compute per precision, bandwidth and capacity.
> Epoch's model data gives us parameter counts, and MemRadar gives retail RAM prices, which we keep separate.
> Two caveats: these are theoretical peaks, and not every chip reports every precision, so each precision has its own sample of chips.

### 4 · Aarya · Slide 4: users and the atlas

**Screen:** Slide 4.

> We designed for two people: an ML infrastructure planner, who picks hardware and sizes deployments, and a semiconductor analyst, who asks whether the memory wall claim holds, and at which precision.
> Their questions became the investigations on the left. Each one opens a view, with evidence or chip specs on the right.
> So users start from their own question, not from a chart type. Let's open it.

### 5 · Tanush · Demo: overview, search, the precision switch

**Start:** fresh tab at `http://127.0.0.1:8766/atlas/?ramView=1` (Network, empty shortlist).

**Do:** let the map sit for a second while the first sentence plays.

> Here's the atlas. Diamonds are manufacturers and dots are their accelerators. Distance is just layout.

**Do:** press `/`, type `H100 SXM`, press Enter. Wait for the camera.

> Search for the H100, and the dossier shows that same 295.

**Do:** click the investigation **Does precision change the story?**

> Now the analyst's question. On a log scale, steady growth is a straight line, and the band shows the fit's uncertainty.
> With each chip's fastest format, it climbs about 1.7 times every two years.

**Do:** in the left rail, change **Numerical precision** to **Dense FP16/BF16**. Hold 1.5 s on the flat line after the sentence.

> But lock it to FP16, and it drops to 1.16.

### 6 · Gaurang · Demo: growth evidence and brushing

**Do:** open **Analysis ▸ Growth** from the dock. Move the pointer slowly down the rows.

> Growth puts every precision on one shared scale, with 95% intervals, so the analyst can compare them at a glance.
> Each row has its own chips. At FP32, compute and bandwidth move almost together.

**Do:** point at the **FP8 screening sensitivity** card.

> The FP8 result depends on which records we include, so after feedback on our first report, we show both fits: 1.30 with the screened records, 1.00 without.

**Do:** click **Timeline** in the dock. Drag the year strip under the chart from 2022 to the right end. Point at the interval in the evidence panel. Hold 1.5 s after the block.

> Back in the timeline, I'll brush 2022 onward. Recent chips at FP16 give 0.95, but the interval runs from 0.73 to 1.25, so it's not a clear reversal.
> This year range also filters the network, matrix and Growth, but not RAM prices.

### 7 · Aarya · Demo: the planner's decision

**Do:** click the investigation **H100 vs. H200** (it resets the years and shortlists both chips).

> Say you're the planner, choosing between an H100 and an H200.

**Do:** on the next sentence, click **Open Roofline** (the link under the dossier buttons). Point at the two chips' legend entries on the right.

> Roofline shows both chips' theoretical ceilings. Same peak compute, but the H200 has 4.8 terabytes per second instead of 3.35, so the gain comes from bandwidth.

**Do:** on "At 1,000", drag the intensity slider from 100 to 1,000 and let the two curves meet (about 1 s).

> At 100 FLOP per byte, both are bandwidth-limited: about 480 teraflops for the H200 versus 335.
> At 1,000, both hit the same compute ceiling, so whether the H200 is worth it depends on the workload.

**Do:** click the investigation **Can this hardware hold DeepSeek-V3?** After the first sentence, select **FP8** storage.

> The shortlist carries into model planning: DeepSeek-V3's weights are 1,342 gigabytes at 16-bit, so at least 17 H100s or 10 H200s.
> Stored at 8 bits, that's 9 or 5. Weights only, so it's a lower bound.

### 8 · Gaurang · Demo: RAM price context

**Do:** click the investigation **What happened to retail RAM?** Leave it on October 2026.

> And where does the name come from? In October 2026, retail DDR5 prices were up 323% from a year earlier, across 61 matched products.
> It's a separate consumer sample, so it's context, not an explanation.

### 9 · Tanush · Slide 5: takeaway

**Screen:** Slide 5 (closing chart). Let it sit for 1 s before speaking, and hold about 3 s after "Thanks for watching" so viewers can read the chart. Slide 6 (appendix) is for the submitted PDF only and is not shown in the video.

> So how big the memory wall looks depends on which FLOPs you count.
> We didn't redo the paper's analysis; our data shows why precision belongs in the question. Thanks for watching!
