# Aarya's narration

Blocks 4, 7 · about 1:24 in total at a relaxed pace (about 140 words per minute, including the short holds).

Record each block as its own file, named like `0N_aarya.m4a`. Read the plain lines; the italic notes are the screen recorder's clicks, so you know what viewers see. Small wording changes are fine, but keep every number exactly as written.

---

## Block 4 · Slide 4: users and the atlas

Starts about 1:26 into the video · about 28 s

> *Screen: Slide 4.*

We designed for two people: an ML infrastructure planner, who picks hardware and sizes deployments, and a semiconductor analyst, who asks whether the memory wall claim holds, and at which precision.

Their questions became the investigations on the left. Each one opens a view, with evidence or chip specs on the right.

So users start from their own question, not from a chart type. Let's open it.

---

## Block 7 · Demo: the planner's decision

Starts about 3:22 into the video · about 56 s

> *Screen: click the investigation **H100 vs. H200** (it resets the years and shortlists both chips).*

Say you're the planner, choosing between an H100 and an H200.

> *Screen: on the next sentence, click **Open Roofline** (the link under the dossier buttons). Point at the two chips' legend entries on the right.*

Roofline shows both chips' theoretical ceilings. Same peak compute, but the H200 has 4.8 terabytes per second instead of 3.35, so the gain comes from bandwidth.

> *Screen: on "At 1,000", drag the intensity slider from 100 to 1,000 and let the two curves meet (about 1 s).*

At 100 FLOP per byte, both are bandwidth-limited: about 480 teraflops for the H200 versus 335.

At 1,000, both hit the same compute ceiling, so whether the H200 is worth it depends on the workload.

> *Screen: click the investigation **Can this hardware hold DeepSeek-V3?** After the first sentence, select **FP8** storage.*

The shortlist carries into model planning: DeepSeek-V3's weights are 1,342 gigabytes at 16-bit, so at least 17 H100s or 10 H200s.

Stored at 8 bits, that's 9 or 5. Weights only, so it's a lower bound.

---

## How to say the tricky bits

- **H100**: H-one-hundred
- **H200**: H-two-hundred
- **3.35**: three point three five
- **4.8**: four point eight
- **1,342**: thirteen hundred forty-two
- **DeepSeek-V3**: DeepSeek V-three

_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._
