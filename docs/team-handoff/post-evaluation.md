# Dataset r2 handoff for Gaurang and Aarya

Use the shared `2026-11-04-r2` data on `origin/main` once PR #10 lands. Check `data/processed/SNAPSHOT.txt`
before running integration checks. Keep existing
chip IDs, precision and segment keys, state actions, CSV filenames and numeric units. The loader
still returns numbers or null. It preserves the historical `uncertain_compute` flag with or without
a corrected peak. `spec_revision_note` is additive and supplies context for affected cards.
[Correction ledger and impact](../audits/hardware-revision-2.md)

**Gaurang · Growth and Prices** ([#4](https://github.com/tanushsavadi/ramageddon-cs571/issues/4), [#5](https://github.com/tanushsavadi/ramageddon-cs571/issues/5)).
Keep the shared paired-fit helpers. Replace D1-based expectations with FP32 / tensor16 / FP8 / FP4 /
fastest float **1.03 / 1.16 / 1.30 / 1.22 / 1.72×** and **64 / 50 / 18 / 11 / 86** with screened
rows included. Excluding them still gives FP8 1.00× (n=11). Shared FP32/tensor16 now uses 36 chips,
and shared tensor16/FP8 17. Recheck membership, matched samples, intervals, precision linkage and
the absent TPU v8i FP8/BF16 values with screening off and on. Use the computed audit fixture
for all intervals, plotted and fitted counts. DDR prices and their inputs are unchanged.
[Machine-readable fit baselines](../../data/processed/audit_hardware_revision.csv)

**Aarya · Comparison and Weights** ([#6](https://github.com/tanushsavadi/ramageddon-cs571/issues/6), [#7](https://github.com/tanushsavadi/ramageddon-cs571/issues/7)).
MTIA 100 has 64 GB / 0.176 TB/s and MTIA 200 128 GB / 0.2048 TB/s. DeepSeek-V3’s 16/8/4-bit
minimum counts are 21/11/6 and 11/6/3 respectively. For K80 show that 12 GB is per GPU, even
though the board includes two. The H100 minimums remain 17/9/5. Use a positive `memory_gb` for
off-chip sizing, with an unavailable state for Groq and Trainium3. Trainium3 has valid bandwidth,
while MI308X, both MetaX C500s, Groq and Dojo have no comparable bandwidth. TPU v8i's FP8 and
tensor16 inputs are unavailable in both screen settings. Per-model parameter counts, weights and
training hardware joins have stayed the same. Recheck exact configuration links, null states,
exact divisibility, keyboard lookup, a fresh shortlist URL and estimator calculations on r2.
[Storage and comparison examples](../audits/hardware-revision-2.md#weights-and-roofline)

If a view hardcodes an expectation or derives the screen directly from corrected compute columns,
update it on its feature branch. Recheck the assembled D2 figure captions and user-task answer key
on one integration commit using the [team checklist](../task-data-traceability.md#team-integration-checklist).
