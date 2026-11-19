# Five-minute team demonstration

Use one question to connect the analyst's and planner's decisions. **If accelerator compute is
pulling away from bandwidth, what changes when we pick a precision, a chip and a model?** Close
with a retail finding whose limits the analyst can explain.

The course format gives us one to two minutes of introduction and about three minutes live.
Each teammate has about 100 seconds across the two parts. Comparison and weights, Growth and
RAM Prices are planned segments until the teammate views pass the [team checks](task-data-traceability.md#team-integration-checklist).

| Time | Speaker | Story and action |
| --- | --- | --- |
| 0:00–0:40 | Tanush | An expensive accelerator may spend time waiting for data even when its compute peak looks impressive. Introduce the ML infrastructure planner who has to pick a chip for a workload and the semiconductor analyst who has to qualify a trend before quoting it. |
| 0:40–1:20 | Gaurang | Introduce the November 4 Epoch hardware and model snapshot with the r2 correction. Each accelerator variant has a date, format-specific peak, off-chip bandwidth and capacity where available. FLOP/byte is peak compute divided by bandwidth. The observations mix vendors and release windows. MemRadar supplies an independent sample of matched US retail listings. |
| 1:20–2:00 | Aarya | Frame the decisions from overview to shortlist. Dates and a common log scale show changes across releases. Aligned positions and a table let the planner compare specific configurations. The shortlist carries the candidates into the weights estimate. Mention the heuristic walkthrough that uncovered misclassified MTIA memory and led us to show coverage and provenance beside the result. |
| 2:00–2:35 | Gaurang | **Planned Growth.** Start in Hardware trends with default datacenter/other, all years and vendors, screened rows included. Compare the 1.72× fastest-float ratio fit (n = 86) to 1.16× at dense FP16/BF16 (n = 50). Use the whiskers and 1× reference to qualify the estimates. Choose dense FP16/BF16 and hand the shared view to Tanush. The first result mixes formats and changes the sample. |
| 2:35–3:35 | Tanush | Apply the bandwidth starting question to add H100 SXM5 80GB and H200 SXM. Their equal 989.5 TFLOP/s peaks make the ratio drop from 295.4 to 206.1 FLOP/byte a bandwidth story. Open Roofline at 250 FLOP/byte. H100 is limited by bandwidth at 837.5 TFLOP/s, while H200 reaches its 989.5 TFLOP/s theoretical ceiling. Move to 1,000 to show both reach the same modeled ceiling. Open Comparison with the same ordered pair. |
| 3:35–4:35 | Aarya | **Planned Comparison and weights.** Show the named SXM configurations and how greater capacity changes the planning decision. Select DeepSeek-V3 and switch from 16-bit to 8-bit weights. H100 (80 GB) goes from at least 17 to 9 chips and H200 (141 GB) from 10 to 5. The model still needs room for serving overhead. This is a capacity check the compute trend could not answer. |
| 4:35–5:00 | Gaurang | **Planned RAM Prices.** Close with a reliable number for the analyst. On the separate price tab, inspect October 2026 DDR5 (+322.79% YoY, 61 products). Say this is a matched listing result with catalog survivorship and no inference about accelerator demand. |

## Rehearsal and fallback

- Use the same integrated r2 commit for the local demo and backup captures. Verify the tabs, exact
  values and keyboard/touch interactions before taking screenshots. Keep a local server and a copy
  of the relevant captures available in the room.
- Rehearse both handoffs using a single browser session and stopwatch. Keep the sample settings visible.
  If a planned path is still pending, show a labeled planned state or use the verified Explorer for
  the precision contrast. Use a capture of a verified interaction if the demo machine fails.
- Be ready to explain the FP8 sensitivity (1.30× with screening included, 1.00× with screened rows
  excluded, both intervals spanning 1×) or the capacity ranking (256 GB for MI325X, 80 GB median
  among 44 variants). Use these during questions if time allows.
- Update the evaluation line after the participant study only with a documented observation and
  any change it informed. The current evaluation example comes from the
  [heuristic walkthrough and refinement](post-evaluation-refinement.md).
