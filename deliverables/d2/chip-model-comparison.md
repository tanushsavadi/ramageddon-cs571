# Chip comparison and model weights · issues #6 and #7

## Copy-ready rationale

**Chip comparison · T1.** We help the ML infrastructure planner look up and compare the chips on their
shortlist at the precision they would actually run. Items are the shortlisted accelerator variants plus any
audited official NVIDIA configuration of the same chip. Attributes are peak compute, off-chip bandwidth,
off-chip capacity and the derived compute per byte (FLOP/byte = TFLOP/s ÷ TB/s). We align one row per chip,
in shortlist order, across four columns. Each column has its own logarithmic scale, fitted to the shortlist
with 1–2–5 bounds, so equal distances mean equal ratios within a measure. Scales cover every precision for
the shortlist, so changing precision moves the marks without rescaling the axes. Precision comes
from the shared Hardware trends control, so the explorer, growth panel and comparison always describe the
same format. Filled circles are frozen Epoch values. Hollow dashed circles flag screened compute, as in
the explorer. Orange diamonds are official NVIDIA configurations, and a grey bar spans the range between
sources. A one-sentence finding names the chip with the highest FLOP/byte, the full order, whether any
configuration changes that order, and which chips have no comparable ratio.

**Model weights · T4.** We help the planner derive how many chips are needed just to hold a model's weights.
They look up a model by name and choose a weight storage format (2, 1 or 0.5 bytes per parameter) that is
independent of the arithmetic precision. Weight memory is parameters × bytes ÷ 10⁹ decimal GB. Each
shortlisted chip shows ⌈weights ÷ capacity⌉ with a short bar for magnitude, labelled as a weights-only
lower bound. Official configurations whose capacity differs from Epoch get their own row. Matching ones are
noted on the Epoch row.

**Exact lookup and data limits.** Position supports comparison, but planners also need exact numbers. A
keyboard-operable shortlist (arrows, Home/End, Delete) selects a chip for an inspector that puts the Epoch
values next to each official configuration with its source link, access date and derivation basis. A
disclosed table lists every value at the current precision. Missing, excluded, withheld and screened states
are written out instead of drawn as zero. We never draw on-chip SRAM (Groq) or a fabric figure (Dojo) as
off-chip bandwidth. Bandwidth withheld in r2 (MI308X), capacity withheld in r2 (Trainium3) and compute
withheld in r2 (TPU v8i FP8/FP16) are labelled with the revision note.

**Tradeoffs.** Separate log scales per column let H100 and H200 read clearly side by side, but readers
cannot compare lengths across columns. FLOP/byte is a ratio, so we report it as its own column instead of
asking readers to divide. Fitting scales to the shortlist makes small differences readable. The cost is
that adding a far-off chip such as the K80 compresses the rest.

## Q3 · Figure choices

All captures come from the running dashboard on the `2026-11-04-r2` data at 1,200 CSS px and 2× density.
Capture commit: `fd8fc6826a085cc33bb317c2aaf0b7d570904313` on `feat/chip-model-comparison`.
The original PR implementation and rationale were reviewed at `27cacbdbe5446cdf6b6868a20669b84c89246dd4`.

| Figure | Inputs | What it shows |
| --- | --- | --- |
| [Comparison overview](figures/comparison-overview.png) | `?demo=1`, dense FP16/BF16, H100 inspected | **T1:** H100 SXM5 80GB 295.4 › B200 292.2 › H200 SXM 206.1 FLOP/byte. B200 shows Epoch 7.7 next to official HGX/DGX 8.0 TB/s (292.2 / 281.3 FLOP/byte). Official configurations do not change the order. |
| [Edge cases and configurations](figures/comparison-edge-cases.png) | Shared URL with H200, VR200, Groq, MI308X, Trainium3 and TPU v8i, dense FP16/BF16, Rubin inspected | **T1:** Rubin NVL72 / HGX NVL8 at 19.2 / 22 TB/s and 208.3 / 181.8 FLOP/byte, which brackets H200's 206.1, so *the order depends on configuration*. Excluded (Groq SRAM), withheld (MI308X bandwidth, Trainium3 capacity, TPU v8i FP16) and screened states are labelled. |
| [DeepSeek-V3 readout](figures/comparison-deepseek-v3.png) | Demo shortlist, DeepSeek-V3, FP16 storage | **T4:** 1,342 GB of weights. H100 needs ≥ 17, H200 ≥ 10, B200 ≥ 8. FP8 gives 671 GB (≥ 9 H100s). Packed 4-bit gives 335.5 GB (≥ 5). |

## Checked examples (r2)

| Check | Result |
| --- | --- |
| H100 / H200 FLOP/byte | 295.4 / 206.1 at dense FP16/BF16 and 590.7 / 412.3 at FP8 |
| B200 bandwidth | Epoch 7.7 TB/s and HGX/DGX 8.0 TB/s, labelled separately |
| Rubin configurations | NVL72 19.2 TB/s, 208.3 FLOP/byte. HGX NVL8 22 TB/s, 181.8 FLOP/byte. The HGX system row (250 GB, 16.25 TB/s per GPU) conflict is shown in the inspector and table |
| FP32 official | "Our official table has no FP32 field" |
| DeepSeek-V3 weights | 1,342 / 671 / 335.5 GB at 16 / 8 / 4 bits |
| Minimum chips | H100 17 / 9 / 5. MTIA 100 (64 GB) 21 / 11 / 6. MTIA 200 (128 GB) 11 / 6 / 3. K80 (12 GB per GPU) 112 / 56 / 28 |
| Exact divisibility | 160 GB on 80 GB = 2. A 40B model at FP16 on one H100 = 1 |
| Unavailable capacity | Groq (on-chip SRAM), Dojo (no off-chip memory), Trainium3 (withheld in r2) |
| Missing model parameters | Explicit "Parameter count unavailable" state |
| Storage vs precision | Changing the arithmetic precision does not change chip counts |

## Verification

```sh
python3 -m http.server 8765 --bind 127.0.0.1      # from the repository root
node --test dashboard/tests/*.test.mjs             # 47 tests, including comparison and model-weights
RAMAGEDDON_PLAYWRIGHT=/path/to/node_modules/playwright \
RAMAGEDDON_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
RAMAGEDDON_FIGURES=deliverables/d2/figures \
node dashboard/tests/comparison.browser.cjs
```

The browser script loads the real CSVs. It checks the demo shortlist and finding, keyboard inspection and
removal, model lookup by typing, storage changes with the keyboard, the precision link from Hardware trends,
a missing-parameter model, the empty state, a fresh-context shared URL with edge-case chips, and 390 / 320 px
touch layouts without horizontal overflow. `explorer.browser.cjs` still passes.

## Remaining limitations

- Official cross-checks exist only for the ten NVIDIA configurations in our table. Other vendors use Epoch's single row.
- Chip counts are a weights-only lower bound. They ignore activations, KV cache, packing metadata, runtime overhead
  and parallelism, and they do not check native format support or interconnect.
- Model lookup needs a unique name match. Epoch lists some models more than once under dated variants,
  such as "DeepSeek-V3 (Mar 2025)".
- The shortlist URL is shared, but the model and storage format are local and reset to DeepSeek-V3 at FP16.

## Live demo · 60-second script

1. Open `/dashboard/?demo=1#comparison`. The finding answers T1: H100 needs the most arithmetic per byte at FP16.
2. Switch to FP8 in Hardware trends and come back. The values double and the order holds.
3. Switch back to dense FP16/BF16 and add Vera Rubin. Its two official configurations bracket H200, so the finding says the order depends on configuration.
4. Arrow to B200 and point out Epoch 7.7 vs official 8.0 TB/s, with the source link.
5. In the calculator, DeepSeek-V3 needs at least 17 H100s at FP16 and 9 at FP8. Stress that this is the weights-only lower bound.
