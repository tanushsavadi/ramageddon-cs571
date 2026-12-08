# Rubric traceability (Deliverable 3, 45 points)

Where the video covers each criterion of the official rubric. Times are into each person's own
recording, from the synthetic estimate in `timing.md` at 145 words per minute, so a real take will
drift by a few seconds. G = `01_Gaurang_Intro.mp4`, A = `02_Aarya_Intro.mp4`,
T = `03_Tanush_Demo.mp4`. Block numbers refer to `SCRIPT.md`.

| Criterion (points) | Where | What the viewer sees and hears |
| --- | --- | --- |
| **Data** (2.25) | G 0:46, block 3, slide 3 | Spoken: Epoch AI's hardware data, Epoch's AI models data and MemRadar's retail prices. Epoch AI hardware data: 183 accelerators, with the 147 datacenter/other variants as the focus. Shows peak compute per precision, bandwidth and capacity; the model data for parameter counts; and MemRadar retail prices kept separate. The derived FLOP/byte appears in the table. Limits are spoken and on the slide: theoretical peaks, uneven coverage per precision, a frozen r2 snapshot, and missing values stay missing. |
| **Problem: users** (part of 9) | A 0:00, block 4, slide 4 | P1 ML infrastructure planner and P2 semiconductor analyst, with each one's goal, context and challenge. The slide says these are proposed personas and that we did not interview real users. |
| **Problem: the problem and why it matters** | G 0:00–0:46, blocks 1–2, slides 1–2 | The memory wall: as compute improves, memory bandwidth can become the bottleneck. The paper's claim is 3.0× vs 1.6× per two years. Precision is explained as fewer bits per number, more operations. The H100 gives 20, 295 or 591 FLOP per byte of bandwidth depending on precision, which leads to our question. |
| **Problem: tasks** | A 0:00, block 4, slide 4 | Spoken: compare a shortlist, check how many chips hold a model, test compute vs bandwidth at each precision, find where chips jumped, and date the RAM turn-up. On the slide: D1 task IDs T1, T2, T4, T5, T6 and T8. The demo walks through all six. |
| **Problem: why visualization is appropriate** | A 0:20, block 5, slide 5 | "A table of 147 chips across four precisions makes these trends hard to spot." Trends, comparisons across precisions, and exact values on demand are what views do better than tables. |
| **Solution explained** (4.5) | A 0:20, slide 5; T blocks 6–8 | Overall design: question rail, then one view at a time, then evidence and dossier. The task → view mapping gives why each view fits. Encodings (said in the demo): diamonds for manufacturers and dots for chips, a log scale so steady growth is straight, fit bands, 95% intervals and n in the trend views. Coordination: search, selection, shortlist and year range carry across views. |
| **Solution matches data and problem** (9) | T 0:00–2:23, blocks 6–9 | The demo first says what a rising FLOP/byte means for the memory wall (chips need more math per byte to stay busy). Each step then answers a persona task: precision switch (T5), Growth across precisions (T5), brushing recent years (T2), Roofline for two shortlisted chips (T1) with the H200's drop from 295 to 206 FLOP/byte (T6), model weights (T4), RAM turn-up in mid-2025 and its size (T8). Every number is the atlas's own value, and the browser dry run checked all of them. |
| **Correct implementation** (11.25) | T throughout; source zip | Values on screen match the slides and the frozen data: 295.4, 1.72×, 1.16×, 1.30× / 1.00×, 0.95× (0.73–1.25), 66 variants, 335 / 480 / 989.5, ridges 295.4 / 206.1, 1,342 GB, 17 / 10 → 9 / 5, first positive months July / September 2025, +322.79%. The submitted source has 51 passing tests and runs offline from the zip. |
| **Interactivity** (4.5) | T, blocks 6–8 | Search and details on demand (dossier). Guided investigations. Precision filter. Brushing the year strip, which links to Network (66 variants). Shortlist carried into Roofline and model planning. Roofline intensity slider. Storage-format toggle. |
| **Functional** (2.25) | T, one continuous take | A single unedited take of the running atlas on localhost, with no cuts mid-demo. |
| **Delivery** (2.25) | All three | Conversational "we", one idea per slide, natural handoffs (G → A: "Aarya will explain who we built this for"; A → T: "Tanush will show how that works"). Each person appears once, and the total runs about 4:52 (synthetic estimate), leaving headroom under 5:00. |
| **Format**: 1–2 min intro, 3 min demo, "what users can actually accomplish" | G + A ≈ 2:04; T ≈ 2:48 (live atlas about 2:23, then the conclusion) | The demo is told as two users' workflows (analyst, then planner), not a tour of buttons. |

## Analytical integrity: where each correction is said or shown

| Correction | Where |
| --- | --- |
| FLOP/byte values are theoretical peaks | G block 2 ("theoretical peak compute"), G block 3, slide 3 limits, slide 6 note |
| Each precision is a different sample | G block 3 ("not every chip reports every precision"), T block 10 ("With different chips per row"), slide 6 note |
| Precision alone not proven as the cause; no reproduction or refutation of the paper | T block 10 ("this doesn't settle the paper's claim"), slide 6 note |
| Missing ≠ unsupported | Slide 3 ("Missing stays missing") |
| Both FP8 estimates, with uncertainty | T block 7 (1.30 "with records our audit flagged" and 1.00 without); the Growth view shows both with their intervals |
| 0.95× is not a reversal | T block 7 (interval 0.73–1.25, "no clear reversal") |
| Roofline values are theoretical ceilings | T block 8 ("each chip's theoretical ceiling") |
| Weights are a lower bound | T block 8 ("weights only, so a lower bound") |
| 8-bit storage ≠ FP8 compute | T block 8 ("Stored at 8 bits"); the atlas states storage format is independent of arithmetic precision; slide 7 says "8-bit weight storage" |
| RAM prices are not causal | G block 3 ("kept separate"), T block 9 ("context, not a cause") |
| No human evaluation claimed | Slide 4 ("proposed personas: we did not interview real users") |

## Known gaps (accepted for time)

- Floorplan and Matrix views are not shown. Network after the brush stands in for the linked
  views, and slide 5 names the others.
- T3 (memory-rich chips), T7 (vendor spread) and T9 (an exact monthly value) are listed in D1 but
  not walked through. The dossier and the RAM view show exact values in passing.
- The intro runs about 2:04 combined, slightly over the 1:55–2:00 aim, because it explains
  precision and names all three data sources. The total is about 4:52, under five minutes.
- The personas are proposed, not validated with users. This is said on slide 4, not in the voice.
- Every timing here is synthetic or machine-measured. Each person still needs one timed run.
