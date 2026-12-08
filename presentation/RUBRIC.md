# Rubric traceability (Deliverable 3, 45 points)

Where the video covers each criterion of the official rubric. Times for G and A are synthetic estimates from
`timing.md`. Tanush's demo footage runs a fixed 2:53, and he presents over it on camera. G = `01_Gaurang_Intro.mp4`, A = `02_Aarya_Intro.mp4`,
T = `03_Tanush_Demo.mp4`. Block numbers refer to `SCRIPT.md`.

| Criterion (points) | Where | What the viewer sees and hears |
| --- | --- | --- |
| **Data** (2.25) | G 0:46, block 3, slide 3 | Spoken: Epoch AI's hardware data, Epoch's AI models data and MemRadar's retail prices. Epoch AI hardware data: 183 accelerators, with the 147 datacenter/other variants as the focus. Shows peak compute per precision, bandwidth and capacity; the model data for parameter counts; and MemRadar retail prices kept separate. The derived FLOP/byte appears in the table. Limits are spoken and on the slide: theoretical peaks, uneven coverage per precision, a frozen r2 snapshot, and missing values stay missing. |
| **Problem: users** (part of 9) | A 0:00, block 4, slide 4 | P1 ML infrastructure planner and P2 semiconductor analyst, with each one's goal, context and challenge. The slide says these are proposed personas and that we did not interview real users. |
| **Problem: the problem and why it matters** | G 0:00–0:46, blocks 1–2, slides 1–2 | The memory wall: as compute improves, memory bandwidth can become the bottleneck. The paper's claim is 3.0× vs 1.6× per two years. Precision is explained as fewer bits per number, more operations. The H100 gives 20, 295 or 591 FLOP per byte of bandwidth depending on precision, which leads to our question. |
| **Problem: tasks** | A 0:00, block 4, slide 4 | Spoken: compare a shortlist, check how many chips hold a model, test compute vs bandwidth at each precision, find where chips jumped, and date the RAM turn-up. On the slide: D1 task IDs T1, T2, T4, T5, T6 and T8. The demo walks through all six. |
| **Problem: why visualization is appropriate** | A 0:20, block 5, slide 5 | "A table of 147 chips across four precisions makes these trends hard to spot." Trends, comparisons across precisions, and exact values on demand are what views do better than tables. |
| **Solution explained** (4.5) | A 0:20, slide 5; T blocks 6–8 | Overall design (slide 5): question rail, one view at a time, evidence and dossier, with the task → view mapping. The demo says why the main choices fit: a log scale so steady growth reads as a straight line; every fit shows how many chips it uses because each precision is a different sample; Growth splits each trend into compute (blue) and bandwidth (orange) on one scale; both FP8 estimates are shown because the sample is too small to tell; Roofline turns two chips' specs into a workload-dependent decision. Coordination is shown, not just named: the precision chosen in Timeline carries into Growth, and the shortlist carries into Roofline and model planning. |
| **Solution matches data and problem** (9) | T 0:00–2:09, blocks 6–9 | The demo is one argument that answers the research question. The analyst sees the memory-wall trend at the fastest format (1.7×) and watches it nearly flatten at fixed FP16 (1.16×) with one filter change (T5, T2). Growth shows where the gap comes from: compute pulls ahead of bandwidth only at the fastest format (T5). The FP8 card shows the team's data audit and why both estimates are kept. The planner then uses the same system for a purchase: Roofline shows the H200's extra bandwidth lowers the point where memory stops limiting it from 295 to 206 FLOP/byte (T1, T6), so it is about 40% faster in theory at 100 FLOP/byte and ties at 1,000. The carried-over shortlist sizes DeepSeek-V3's 16-bit weights at 17 vs 10 chips (T4). RAM prices date the turn-up (fall 2025) and give the October 2026 size as context (T8). |
| **Correct implementation** (11.25) | T throughout; source zip | Values on screen match the slides and the frozen data: 1.72× (n = 86), 1.16× (n = 50), Growth rows 1.03 / 1.16 / 1.72×, FP8 1.30× (n = 18) / 1.00× (n = 11), dossier 295.4, Roofline 335 / 480 TFLOP/s and ridges 295.4 / 206.1 at 100 FLOP/byte, 989.5 at 1,000, 1,342 GB with at least 17 / 10 chips, first positive DDR5 month September 2025, +322.79% (61 products). The capture script checks each of these on screen during the run. The submitted source has 51 passing tests and runs offline from the zip. |
| **Interactivity** (4.5) | T, blocks 6–8 | Overview first (Network), then filter and zoom, then details on demand (dossier). Brushing and linking: dragging the Timeline year strip to 2022–2026 refits the trend (0.95×, n = 40) and the linked Network filters to 66 variants. Guided investigations as starting points. Precision filter that re-fits the trend and carries into Growth (coordinated views). Hover on Growth rows. Details on demand in the dossier. Shortlist carried into Roofline and model planning (comparing alternatives). Roofline intensity slider (manipulating a parameter to compare two chips). |
| **Functional** (2.25) | T, one continuous run | One continuous run of the working atlas on localhost, captured without cuts until the closing slide; every value shown is the atlas's own output, and the capture script checks 12 of them on screen. Tanush's camera is a small picture in the top-right corner, above the panel titles, so it never covers a chart, control or result. |
| **Delivery** (2.25) | All three | Conversational "we", one idea per slide, natural handoffs (G → A: "Aarya will explain who we built this for"; A → T: "Tanush will show how that works"). The demo follows the two personas' questions and ends by answering the research question. Tanush's part is a fixed 2:53. With the teammates' estimates (about 2:04) the total is about 4:57; their real clip lengths must still be checked. |
| **Format**: 1–2 min intro, 3 min demo, "what users can actually accomplish" | G + A ≈ 2:04; T = 2:53 (atlas footage, then the conclusion on slide 6) | The demo is told as two users' questions (analyst, then planner) and what each concludes, not a tour of buttons. |

## Analytical integrity: where each correction is said or shown

| Correction | Where |
| --- | --- |
| FLOP/byte values are theoretical peaks | G block 2 ("theoretical peak compute"), G block 3, slide 3 limits, slide 6 note |
| Each precision is a different sample | G block 3 ("not every chip reports every precision"), T block 6 ("a smaller set of chips, so every fit shows how many chips it uses"), T block 10 ("Each row uses different chips"), slide 6 note |
| Precision alone not proven as the cause; no reproduction or refutation of the paper | T blocks 6–7 describe the pattern, not a cause ("tend to", "at FP16 they're much closer"); T block 10 ("our sample isn't the paper's, so we don't confirm or refute it"), slide 6 note |
| Missing ≠ unsupported | Slide 3 ("Missing stays missing") |
| Both FP8 estimates, with uncertainty | T block 7 (1.30 with the flagged records, 1.00 without, "too few chips to tell, so we show both"); the Growth card shows both with their intervals |
| Roofline values are theoretical ceilings | T block 8 ("about 40% more theoretical throughput"); the chart is titled "Theoretical ceiling" |
| Weights are a lower bound | T block 8 ("16-bit weights alone take at least 17 H100s or 10 H200s"); the view shows a "Weights-only lower bound" note |
| RAM prices are not causal | G block 3 ("kept separate"), T block 9 ("context, not a cause") |
| No human evaluation claimed | Slide 4 ("proposed personas: we did not interview real users") |

## Known gaps (accepted for time)

- Floorplan and Matrix views are not shown; slide 5 names the views.
- T3 (memory-rich chips), T7 (vendor spread) and T9 (an exact monthly value) are listed in D1 but not walked
  through. The RAM view shows the exact October 2026 values and counts on screen.
- The personas are proposed, not validated with users. This is said on slide 4, not in the voice.
- The teammates' timings are synthetic estimates. The joined video must be checked to be under 5:00.
