# Screened hardware specification follow-up · Nov 19, 2026

We checked per-accelerator peak values against vendor sources. The FP8-to-FP16 screen is a prompt to
verify a row. Several flagged ratios are genuine architectural differences. This is the pre-correction
follow-up. See the [r2 audit](hardware-revision-2.md) for decisions applied to the prototype.

| Frozen record | What the vendor evidence supports | Review decision |
| --- | --- | --- |
| AMD Instinct MI455X | AMD lists 20.1 PFLOP/s FP8, 40.3 PFLOP/s MXFP4, and 5 PFLOP/s matrix FP16 and BF16 on one EAM package. Structured-sparse FP16 and BF16 are separately listed at 10.1 PFLOP/s. The 432 GB and 23.3 TB/s are per GPU, and AMD reported volume shipments in Q3. [AMD specification](https://www.amd.com/en/products/accelerators/instinct/mi400/mi455x.html) · [AMD Q3 transcript](https://newsroom.amd.com/documents/2026/11/84f4476b-f064-4f0f-957c-fe484853e178.pdf?download=1) | The roughly 4× FP8-to-BF16 ratio is supported. Retain the data and label the FP4 value as MXFP4 in a future provenance update. |
| Google TPU v8i | Google lists 288 GB of HBM, 8,601 GB/s of HBM bandwidth and 10.1 PFLOP/s **at FP4** for TPU 8i. We found no matching peak FP8 or BF16 number or dense/sparse basis for the frozen 10.1 and 1.101 PFLOP/s entries. Google introduced 8i in April and the product page reviewed still lists it as coming soon. The November 8i Max announcement describes a different dual-chip system. [Technical table](https://cloud.google.com/blog/products/compute/tpu-8t-and-tpu-8i-technical-deep-dive) · [Cloud TPU product page](https://cloud.google.com/tpu?hl=sv) · [8i Max announcement](https://cloud.google.com/blog/topics/ai-infrastructure/tpu-8tx-and-tpu-8i-max) | Keep screened. Do not infer FP8 from FP4 or treat the frozen August date as shipment. Consider withholding FP8 in a later snapshot if a primary FP8 specification remains unavailable. |
| MetaX MXC500 PCIe / OAM | The official C500 PCIe page lists 64 GB for a single card. It provides no HBM bandwidth number and does not cover the OAM variant. The frozen 18 TB/s has no corroborated replacement. [MetaX C500](https://www.metax-tech.com/en/goods/prod.html?cid=107&id=21) | Keep both bandwidth exclusions. The proposed 1.8 TB/s is still a hypothesis. |
| AWS Inferentia2 | The one-chip Inf2.xlarge row groups FP8, FP16, BF16 and TF32 at 190 TFLOP/s. The table calls its memory figures 32 GiB and 820 GiB/s, so the published unit needs reconciliation before using it to replace the frozen decimal-bandwidth value. [AWS Inf2 architecture](https://awsdocs-neuron.readthedocs-hosted.com/en/v2.26.0/general/arch/neuron-hardware/inf2-arch.html) | Equal format rates are vendor-reported. Keep the screen and frozen units for D2. |
| AWS Trainium2 | The eight cores of one chip sum to 1,299 FP8 and 667 BF16/FP16/TF32 TFLOP/s. A separate sparse specification is 2,563 TFLOP/s. The same chip has 96 GiB and 2.9 TB/s of device memory bandwidth. [AWS Trainium2 architecture](https://awsdocs-neuron.readthedocs-hosted.com/en/v2.30.0/about-neuron/arch/neuron-hardware/trainium2.html) | The frozen throughput and bandwidth agree with AWS. Record the binary capacity unit if the team normalizes vendor inputs later. |
| AWS Trainium3 | AWS gives 2,517 MXFP8/MXFP4 and 671 BF16/FP16/TF32 TFLOP/s per chip, with a separate sparse 16-bit rate. Both AWS pages give **4.9 TB/s** device memory bandwidth. The EC2 product page gives **144 GB**, while Neuron gives **144 GiB**. EC2 sells this hardware through Trn3 UltraServers. [AWS Trainium3 architecture](https://awsdocs-neuron.readthedocs-hosted.com/en/latest/about-neuron/arch/neuron-hardware/trainium3.html) · [AWS EC2 Trn3](https://aws.amazon.com/ec2/instance-types/trn3/) | Proposed addition after review. Fill the blank bandwidth, record the MX formats, and reconcile GB versus GiB before filling the blank capacity. Derive the ratios again from the new bandwidth. |
| Google TPU v6e Trillium | The Compute Engine table lists 918 TFLOP/s for both BF16 and FP8 per chip, plus 32 GiB and 1,638 GB/s off-chip. Its older v6e page also lists INT8, a separate format. [Google Compute Engine TPU specifications](https://docs.cloud.google.com/compute/docs/tpus/tpu-machines) | Equal floating-point rates and approximately 1.64 TB/s are supported. Review capacity units later. |
| Intel Habana Gaudi2 | Intel's Gaudi3 comparison table gives 432 BF16 and 865 FP8 matrix TFLOP/s for Gaudi2 with 96 GB and 2.46 TB/s. The Gaudi2 architecture paper gives 2.45 TB/s, which agrees with the snapshot to rounding. Intel lists the vector engine separately. [Intel Gaudi3 technical paper](https://cdrdv2-public.intel.com/817486/gaudi-3-ai-accelerator-white-paper.pdf) · [Intel Gaudi2 white paper](https://cdrdv2-public.intel.com/839363/Intel-Gaudi2-AI-Accelerators-whitepaper.pdf) | Propose 432 for a matrix-only tensor comparison after tracing the frozen 450 TFLOP/s to its basis. Keep 2.45 unless the configuration warrants 2.46. |
| Intel Habana Gaudi3 | One Intel technical table gives 1,678 TFLOP/s for both matrix formats, 128 GB HBM and 3.7 TB/s. Intel also publishes a 1,835 FP8 figure for a named PCIe card. The frozen row does not name that configuration. [Intel Gaudi3 technical paper](https://cdrdv2-public.intel.com/817486/gaudi-3-ai-accelerator-white-paper.pdf) · [Intel PCIe product presentation](https://cdrdv2-public.intel.com/834416/Gaudi%203%20at%20ETT_9_15_24%20-%20Master%20version%209_15.pdf) | Equal format rates are supported on the technical paper's basis. Keep the frozen row and record the configuration if a future revision identifies it. |

## Impact of proposed edits

We ran the explorer's D1 fit on in-memory copies of the dated datacenter sample with screened rows included.
Each row below shows the FLOP/byte multiplier per two years and deduplicated n. The proposed Trainium3
scenario fills only its bandwidth and derives all five ratios. The Gaudi2 scenario changes only BF16 matrix
compute. The TPU scenario withholds just its uncorroborated FP8 entry. This is a sensitivity check, with the
original screen membership held fixed.

| Scenario | FP32 | FP16/BF16 | FP8 | FP4 | Lowest float |
| --- | --- | --- | --- | --- | --- |
| Frozen | 0.98× (65) | 1.13× (51) | 1.40× (18) | 1.32× (10) | 1.67× (87) |
| Add Trainium3 4.9 TB/s | 0.99× (66) | 1.12× (52) | 1.39× (19) | 1.22× (11) | 1.67× (88) |
| Gaudi2 432 BF16 matrix TFLOP/s | 0.98× (65) | 1.13× (51) | 1.40× (18) | 1.32× (10) | 1.67× (87) |
| Withhold TPU v8i FP8 | 0.98× (65) | 1.13× (51) | 1.31× (17) | 1.32× (10) | 1.67× (87) |

With both Trainium3 bandwidth and the TPU FP8 holdout, FP8 is 1.30× (n = 18, approximate 95% interval
0.98–1.74×). Adding Trainium3 alone widens FP4's interval to 0.57–2.63×. The FP16 and mixed-format
interpretation survives the checks at the precision shown. The lower formats remain sensitive to individual
records. Review any proposed source and unit changes together before updating the cleaner, screen, fit
expectations, figures or estimator examples.
