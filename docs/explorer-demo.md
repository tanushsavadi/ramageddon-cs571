# Five-minute RAMageddon demonstration

Use one question to connect an analyst's claim to a planner's choice. **If accelerator compute is pulling away from bandwidth, what changes when we pick a precision, a chip and a model?**

| Time | Speaker | On screen and spoken |
| --- | --- | --- |
| 0:00–0:45 | Tanush | Open `/atlas/?ramView=1` for the default Network and an empty shortlist. Introduce the ML infrastructure planner and semiconductor analyst. Show one manufacturer cluster and explain that edges come from recorded manufacturer–variant links. |
| 0:45–1:20 | Gaurang | Switch briefly to Floorplan, where each tile represents a variant and blocks show snapshot coverage. Introduce the frozen r2 Epoch data and the difference between peak compute and off-chip bandwidth. |
| 1:20–2:05 | Gaurang | Open Growth from the first investigation. Compare fastest reported float at 1.72× per two years (n = 86) with dense FP16/BF16 at 1.16× (n = 50). Show the approximate intervals and the 1× line. Point to FP8’s 1.30× vs. 1.00× estimates and different sample sizes. |
| 2:05–2:50 | Tanush | Return to Network, search **H100 SXM5**, and select the 80 GB result. Show the camera and dossier. Open Timeline to preserve the selected mark. Apply **H100 vs. H200** and read the 295.4 → 206.1 FLOP/byte change. Both compute peaks are 989.5 TFLOP/s. Bandwidth changes from 3.35 to 4.8 TB/s. |
| 2:50–3:35 | Tanush | Open Roofline from the dossier. At 250 FLOP/byte H100 is bandwidth-limited at 837.5 TFLOP/s and H200 reaches 989.5 TFLOP/s. At 1,000 both reach that modeled peak. Mention why an actual workload needs its own intensity and measured throughput. |
| 3:35–4:30 | Aarya | Open Comparison with both chips shortlisted. Show aligned FLOP/byte positions and named configurations. Switch to Model weights and DeepSeek-V3. At 16-bit storage it needs at least 17 H100s or 10 H200s. At 8-bit it needs at least 9 or 5. Explain the weights-only lower bound. |
| 4:30–5:00 | Aarya | Open RAM price context. Inspect the October 2026 DDR5 point (+322.79% year over year, 61 matched products). Explain why its retail sample answers a separate question. |

For the Roofline handoff, focus the intensity slider at 100. Four Right Arrow presses reach 250, and six more reach 1,000.

For questions, use Matrix to look up withheld TPU v8i FP8 or brush 2022–2024 in Timeline. Switch to Capacity and bandwidth to jointly identify memory-rich candidates. Keep the technical test paths and before-and-after captures available offline. [Verification paths](task-data-traceability.md#production-verification)
