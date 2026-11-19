# Hardware correction · 2026-11-04-r2

The November 4 Epoch snapshot and the submitted D1 PDF are historical records. The prototype now uses r2,
built from the same snapshot. [Machine-readable correction ledger](../../data/manual/hardware-revision-2.json)

```sh
python3 scripts/clean.py --snapshot 2026-11-04
python3 scripts/audit_growth.py
python3 scripts/audit_hardware_revision.py
```

The cleaner applies the ledger by stable accelerator ID and only to its named snapshot. It checks
each expected original value before substituting it and computes the format and FLOP/byte columns
after correction. The existing bandwidth exclusions come from [spec_flags.csv](../../data/manual/spec_flags.csv).
Raw values and links are recoverable from the original CSV. The eight-row FP8 screen is computed from the
raw snapshot before corrections so the sensitivity comparison uses the original rule and membership.

## Confirmed MTIA memory-tier error

| Named accelerator | D1 raw → r2 capacity | D1 raw → r2 bandwidth | FP32 FLOP/byte | Dense FP16/BF16 and fastest float FLOP/byte |
| --- | ---: | ---: | ---: | ---: |
| MTIA v1 / MTIA 100 | 128 MB SRAM → 64 GB LPDDR5 | 800 GB/s on-chip → 176 GB/s off-chip | 2.00 → 9.09 | 64.0 → 290.9 |
| MTIA v2 / MTIA 200 (2i) | 256 MB SRAM → 128 GB LPDDR5 | 1 TB/s per PE → 204.8 GB/s off-chip | 2.76 → 13.48 | 177.0 → 864.3 |

The erroneous values are already in Epoch’s raw bytes and byte/s fields. They match the shared SRAM
size for both chips, the shared SRAM bandwidth for v1 and the local per-PE bandwidth for v2.
The old cleaner converted the units correctly and assumed the fields represented off-chip memory.
Meta's comparison describes a 25 W, 800 MHz MTIA 100 with 64 GB and a 90 W, 1.35 GHz MTIA 2i with
128 GB. Meta’s original v1 article states support for **up to 128 GB**, while the productionization
paper lists 32–64 GB for MTIA 1 and 64–128 GB for MTIA 2i. We use the paired configurations in Meta’s
comparison. GB and GB/s are carried as decimal units from that table (176 and 204.8 GB/s become
0.176 and 0.2048 TB/s). [Meta comparison](https://ai.meta.com/blog/next-generation-meta-training-inference-accelerator-AI-MTIA/) · [Meta v1](https://ai.meta.com/blog/meta-training-inference-accelerator-AI-MTIA/) · [Meta engineering paper, Table 1](https://aisystemcodesign.github.io/papers/MTIA-ISCA25.pdf)

Meta supports the existing 51.2 and 177 TFLOP/s dense FP16/BF16 **GEMM** peaks and the 1.6 and
2.76 TFLOP/s **FP32 SIMD** peaks. We use neither INT8 nor the v2 354 TFLOP/s sparse FP16/BF16 path in
these ratios. The fixed FP8 and FP4 fields remain blank. The raw Epoch all-format maximum, which can
include integer throughput, is kept for the legacy S0/S1 diagnostic only. [Meta compute table](https://ai.meta.com/blog/next-generation-meta-training-inference-accelerator-AI-MTIA/)

## Focused semantic audit

We sorted positive capacity, bandwidth and FLOP/byte values at both tails, traced the two-variant Meta
distribution and the AMD and Biren extremes, and reviewed the previous screen and bandwidth exclusions.
We checked whether the cited values described the on-chip or off-chip tier, an individual device or
an aggregate, and the same compute and release basis.

| Record | Decision and downstream effect |
| --- | --- |
| Google TPU v8i | Withhold **10,100 TFLOP/s FP8** and **1,101 TFLOP/s tensor16** and their ratios. Google confirms 10,100 TFLOP/s at FP4, 288 GB HBM and 8.601 TB/s per chip. Keep the FP4 basis as a reported peak with sparsity unspecified. Keep the recorded date for the reported-spec cohort, whose dates can include announcements. The distinct 8i Max is a dual-chip system. [Google technical table](https://cloud.google.com/blog/products/compute/tpu-8t-and-tpu-8i-technical-deep-dive) · [8i Max announcement](https://cloud.google.com/blog/topics/ai-infrastructure/tpu-8tx-and-tpu-8i-max) |
| Trainium3 | Fill **4.9 TB/s** per chip. This yields FP32 37.35, tensor16 136.94 and MXFP8/MXFP4 513.67 FLOP/byte. AWS separates 671 dense BF16/FP16 from 2,517 sparse TFLOP/s and reports 183 FP32 and 2,517 MXFP8/MXFP4. Capacity stays blank because AWS labels it 144 GiB in the hardware guide and 144 GB on EC2. The 706 TB/s UltraServer total belongs to 144 chips. [AWS Neuron](https://awsdocs-neuron.readthedocs-hosted.com/en/latest/about-neuron/arch/neuron-hardware/trainium3.html) · [EC2 Trn3](https://aws.amazon.com/ec2/instance-types/trn3/) |
| GroqChip LPU v1 | Withhold 0.23 GB and 80 TB/s from off-chip fields. Groq confirms 230 MB SRAM and 80 TB/s on the device. The original Explorer already omitted these from memory rankings and fits. Nulls now protect other callers, including weights estimation. [Groq architecture brief](https://groq.com/GroqDocs/TechDoc_Latency.pdf) |
| MetaX MXC500 PCIe and OAM, Tesla D1 Dojo | Enforce the existing bandwidth exclusions at preprocessing. Neither MetaX 18 TB/s entry has a verified replacement. The official PCIe page supports 64 GB for that card. OAM capacity remains snapshot-reported. Tesla's 10 TB/s is a directional fabric figure, so it cannot be used as off-chip DRAM bandwidth. [MetaX PCIe](https://www.metax-tech.com/en/goods/prod.html?cid=107&id=21) · [Tesla Hot Chips presentation](https://hc2024.hotchips.org/assets/program/conference/day2/17_HC2024_Tesla_TTPoE_v5.pdf) |
| NVIDIA Tesla K80 | The 24 GB snapshot value and 8.126 TFLOP/s describe the dual-GPU board, and the 241 GB/s value is close to a single GPU. Use **12 GB, 240 GB/s and 4.37 FP32 TFLOP/s** per GPU from the vendor board specifications and half its 8.74 TFLOP/s launch peak. FP32 and fastest-float ratio move from 33.72 to 18.21 FLOP/byte. Counts in model training metadata remain reported and may refer to boards. [NVIDIA board specification](https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/tesla-product-literature/Tesla-K80-BoardSpec-07317-001-v05.pdf) · [NVIDIA launch](https://nvidianews.nvidia.com/news/nvidia-unveils-world-s-fastest-accelerator-for-data-analytics-and-scientific-computing) |
| AMD Instinct MI308X | Withhold the **10.3 TB/s** bandwidth from rankings, ratios and Roofline. AMD confirms the exact product name but does not publish a rate in the technical guide. Published secondary rates disagree by almost 2×, so the 5.3 TB/s of the MI300X is not used as a replacement. Retain the 192 GB snapshot capacity and label the provenance limit. [AMD acceptance guide](https://instinct.docs.amd.com/projects/system-acceptance/en/latest/common/prerequisites.html) |
| AMD Radeon RX 7900 XTX | Reclassify this one documented gaming GPU to consumer/workstation. Stable ID, values and lookup are preserved. The name heuristic still leaves a residual “other” category. Radeon Instinct entries are separate datacenter devices. [AMD product page](https://www.amd.com/en/products/graphics/desktops/radeon/7000-series/amd-radeon-rx-7900xtx.html) |

We reused the [earlier specification audit](hardware-specs-followup.md). MI455X’s unusually high
ratio has vendor support. Biren lists BR100’s BF16 compute and 64 GB HBM for the same two-die package.
The frozen 1.64 TB/s is Epoch’s bandwidth estimate and is separate from the published interconnect
rate. We retained AMD’s MI325X 256 GB and 6 TB/s. AMD publishes an FP8 rate that is absent from
this snapshot. We kept the missing peak explicit in this targeted revision. Gaudi2’s 450 TFLOP/s
has an unresolved matrix-only versus combined-engine basis. Trainium2, Inferentia2 and Trillium show
source-dependent GB/GiB labeling. We retained the frozen published quantities where the basis is
plausible and no tested conclusion hinges on the unit choice. These values should be checked before
quoting a sizing threshold close to the capacity. Announced devices without dates remain outside
time fits. This pass does not establish a manufacturer-wide verification or shipment status.
[Biren Hot Chips](https://www.hc34.hotchips.org/assets/program/conference/day1/GPU%20HPC/HC2022.BirenTech.MikeHong.LingjieXu.v01.pdf) · [Epoch Biren estimate](https://epoch.ai/gradient-updates/why-china-isnt-about-to-leap-ahead-of-the-west-on-compute) · [AMD MI325X](https://www.amd.com/en/products/accelerators/instinct/mi300/mi325x.html)

## Research impact

FLOP/byte multipliers are per two years with approximate 95% slope intervals and deduplicated fit n.
The comparison uses the dated datacenter/other cohort. “Excluded” removes the entire row for the
original non-NVIDIA screen. Raw bandwidth exclusions and r2 attribute holdouts apply in both settings.

| Format | D1 incl. screen flags | R2 incl. screen flags | D1 excl. screen flags | R2 excl. screen flags |
| --- | --- | --- | --- | --- |
| FP32 | 0.98× [0.85–1.13], n=65 | 1.03× [0.91–1.17], n=64 | 1.00× [0.87–1.15], n=64 | 1.05× [0.92–1.18], n=62 |
| Dense FP16/BF16 | 1.13× [1.00–1.27], n=51 | 1.16× [1.03–1.31], n=50 | 1.13× [0.99–1.28], n=45 | 1.17× [1.03–1.32], n=44 |
| FP8 | 1.40× [1.04–1.89], n=18 | 1.30× [0.98–1.74], n=18 | 1.00× [0.61–1.62], n=11 | 1.00× [0.61–1.62], n=11 |
| FP4 | 1.32× [0.89–1.95], n=10 | 1.22× [0.57–2.63], n=11 | 1.63× [1.05–2.51], n=8 | 1.63× [1.05–2.51], n=8 |
| Fastest reported float per chip | 1.67× [1.48–1.88], n=87 | 1.72× [1.53–1.93], n=86 | 1.62× [1.43–1.83], n=81 | 1.68× [1.48–1.90], n=79 |

Substituting only Meta’s capacity and bandwidth reproduces the evaluation’s 64→80 GB median,
120.5→577.6 FLOP/byte Meta median, 1.13→1.15× tensor16 and 1.67→1.69× fastest-float fits.
FP32 moves to 1.01× and FP8/FP4 are unchanged in that counterfactual. The complete r2 adds the
other decisions above. For each scenario, the generated table gives plotted counts, fit counts, year
spans and compute, bandwidth and ratio intervals. The growth audit also refits shared samples.
[Before/after CSV](../../data/processed/audit_hardware_revision.csv) · [Growth audit and matched samples](growth_rates.md)

The main interpretation survives. The fastest-reported-format series rises much more than the fixed
FP32 and tensor16 series. In r2 the tensor16 model supports a **modest rise** on the observed sample
in both screen settings. FP32 still spans 1×. The r2 FP8 interval includes 1× even with flags included
and FP4 spans less than two years with wide sensitivity. The fastest format and sample composition
both vary, so the difference between fits cannot identify the effect of precision alone.

| 2022–2024 dated datacenter/other view | D1 inputs | R2 |
| --- | --- | --- |
| Off-chip capacity | 45 plotted, 64 GB median. MI325X 256 GB, +192 GB / 4× median | 44 plotted, 80 GB median. MI325X 256 GB, +176 GB / 3.2×. Top five order unchanged. |
| Off-chip bandwidth | 47 plotted, 1.64 TB/s median. MI308X first at 10.3 TB/s | 45 plotted, 1.64 TB/s median. B200 first at 7.7 TB/s. |
| Tensor16 vendor distributions | 32 of 54 dated variants plotted. Meta n=2: 120.5 median (64–177). AMD n=4: 201.5 median (63.5–246.7). | 31 of 53 plotted. Meta n=2: 577.6 median (290.9–864.3). MTIA v2 has the largest eligible ratio. AMD n=3: 217.9 median (185.0–246.7). Other vendor summaries are unchanged. All values are FLOP/byte. |

## Weights and Roofline

DeepSeek-V3’s weights remain 1,342 / 671 / 335.5 decimal GB at 16 / 8 / 4 bits. The following
counts are arithmetic lower bounds using `ceil(weight GB / per-device GB)`. They omit activations,
runtime and parallelism overhead. MTIA may have limited format or workload support.

| Accelerator | Using D1 capacity (16 / 8 / 4 bit) | R2 (16 / 8 / 4 bit) |
| --- | ---: | ---: |
| MTIA 100, configured 64 GB | 10,485 / 5,243 / 2,622 | 21 / 11 / 6 |
| MTIA 200, configured 128 GB | 5,243 / 2,622 / 1,311 | 11 / 6 / 3 |
| K80, per GPU | 56 / 28 / 14 (board capacity) | 112 / 56 / 28 |
| H100 SXM5 80GB | 17 / 9 / 5 | 17 / 9 / 5 |

Groq off-chip sizing is unavailable. Trainium3 weights sizing remains unavailable pending capacity
unit reconciliation. The H100/H200 example still matches its existing ridges and ceilings. At
250 FLOP/byte the corrected MTIA 100/200 ceilings are **44.0 / 51.2 TFLOP/s**, both bandwidth-limited.
