# Tanush's narration

Blocks 1, 2, 5, 9 · about 1:46 in total at a relaxed pace (about 140 words per minute, including the short holds).

Record each block as its own file, named like `0N_tanush.m4a`. Read the plain lines; the italic notes are the screen recorder's clicks, so you know what viewers see. Small wording changes are fine, but keep every number exactly as written.

---

## Block 1 · Slide 1: the claim

Starts about 0:00 into the video · about 24 s

> *Screen: Slide 1. Hold one second on the title before speaking.*

Hi, I'm Tanush, and with Gaurang and Aarya, this is RAMageddon.

A popular idea is that AI chips are outrunning their memory.

The 2024 paper "AI and Memory Wall" put numbers on it: over twenty years, peak server compute grew about 3 times every two years, and DRAM bandwidth only about 1.6.

---

## Block 2 · Slide 2: same chip, three peaks

Starts about 0:24 into the video · about 29 s

> *Screen: Slide 2.*

That got us wondering: peak compute at which precision?

Take the H100, with 3.35 terabytes per second of bandwidth.

Divide its theoretical peak by that bandwidth, and you get about 20 FLOP per byte at FP32, 295 at FP16, and almost 600 at FP8.

Newer chips keep adding smaller formats, so "peak FLOP/s" keeps changing meaning.

---

## Block 5 · Demo: overview, search, the precision switch

Starts about 1:54 into the video · about 36 s

> *Screen: fresh tab at `http://127.0.0.1:8766/atlas/?ramView=1` (Network, empty shortlist).*

> *Screen: let the map sit for a second while the first sentence plays.*

Here's the atlas. Diamonds are manufacturers and dots are their accelerators. Distance is just layout.

> *Screen: press `/`, type `H100 SXM`, press Enter. Wait for the camera.*

Search for the H100, and the dossier shows that same 295.

> *Screen: click the investigation **Does precision change the story?***

Now the analyst's question. On a log scale, steady growth is a straight line, and the band shows the fit's uncertainty.

With each chip's fastest format, it climbs about 1.7 times every two years.

> *Screen: in the left rail, change **Numerical precision** to **Dense FP16/BF16**. Hold 1.5 s on the flat line after the sentence.*

But lock it to FP16, and it drops to 1.16.

---

## Block 9 · Slide 5: takeaway

Starts about 4:38 into the video · about 17 s

> *Screen: Slide 5 (closing chart). Let it sit for 1 s before speaking, and hold about 3 s after "Thanks for watching" so viewers can read the chart. Slide 6 (appendix) is for the submitted PDF only and is not shown in the video.*

So how big the memory wall looks depends on which FLOPs you count.

We didn't redo the paper's analysis; our data shows why precision belongs in the question. Thanks for watching!

---

## How to say the tricky bits

- **FP32**: F-P-thirty-two
- **FP16**: F-P-sixteen
- **FP8**: F-P-eight
- **H100**: H-one-hundred
- **3.35**: three point three five
- **1.16**: one point one six
- **FLOP/s**: flops

_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._
