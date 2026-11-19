# Hardware explorer demo notes

Allow about 75–90 seconds within the team's three-minute live walkthrough. Start from Hardware trends with
the default datacenter/other segment, all years and vendors, and screened rows included.

1. **Set up the question.** “An accelerator can only use its peak compute if memory can keep it fed.
   We divide peak compute by off-chip bandwidth. Does that ratio rise equally when we change the
   numerical format?”
2. **Choose Fastest reported float per chip.** “Here we use each accelerator's fastest reported floating-point
   format. The fit is 1.72× per two years across 86 deduplicated chips.”
3. **Switch to Dense FP16/BF16.** “On the same axes, the estimate becomes 1.16× across 50 chips.
   The dots also start later. The result depends on both precision and which devices report the metric.
   These are theoretical peaks. Whether a workload waits on memory depends on how much arithmetic it
   does for each byte moved.”
4. **Find H100 SXM5 80GB and H200 SXM.** “Here are two specific NVIDIA releases. H200 keeps the same
   FP16/BF16 peak and adds bandwidth, so the ratio drops from about 295 to 206 FLOP per byte.” Add each
   chip with the button in the detail panel.
5. **Pick Memory capacity and set 2022–2024.** “Memory-heavy inference can also be a capacity problem.
   The MI325X has 256 GB, compared with a 80 GB median for 44 plotted variants in this period.”
   Click the ranked MI325X to show the comparison in the detail panel, then open the H100/H200 shortlist
   for the teammate's comparison and model-weights demonstration.

If asked about lower precision, reset the filters, choose FP8, and uncheck **Include screened rows**.
The fit falls from 1.30× (n = 18) to 1.00× (n = 11), with a wide 0.61–1.62× interval after screening.
The included interval now also spans 1×. Google documents the TPU v8i outlier at FP4. Its FP8 value is withheld in both screen settings.

For a quick vendor-spread example, use **By manufacturer** at dense FP16/BF16 with 2022–2024 selected.
Point out NVIDIA's 15 variants and Biren's single observation. The endpoints show the observed range
and the dot shows the median. The browser checks reproduce the walkthrough values. After integration,
rehearse the handoff on the combined commit and fit it into the team's time budget.
