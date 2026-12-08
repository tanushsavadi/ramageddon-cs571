# RAMageddon: When Moore Met the Memory Wall

Team 15: Tanush Savadi, Gaurang Patil and Aarya Doshi. COMPSCI 571 Data Visualization & Exploration, UMass Amherst,
Fall 2026.

AI chips keep getting faster at arithmetic, but if memory can't deliver data fast enough, that extra compute sits
idle. This is often called the memory wall. One widely cited paper (Gholami et al., "AI and Memory Wall", 2024) reports
that peak compute grew about 3.0× every two years while DRAM bandwidth grew only 1.6×. But "peak compute" depends on the
numerical precision you count: the same chip can do far more FP8 operations per second than FP32 operations. We asked:

> Has AI accelerator compute outgrown memory bandwidth, and does the answer change with precision?

We built an interactive hardware atlas to explore that question with Epoch AI's accelerator data. It runs in the
browser as a static site, with no build step.

![The Network view with the NVIDIA H100 SXM5 selected and its dossier open](presentation/assets/atlas-h100.png)

## What we found

All numbers are theoretical peak specifications from our frozen snapshot (November 4, 2026, revision r2), for
datacenter chips. They come from the [growth-rate audit](docs/audits/growth_rates.md).

- **Using each chip's fastest floating-point format, compute clearly outpaces bandwidth.** Peak FLOP/s per byte of
  off-chip bandwidth grows about 1.72× per two years (n = 86 chips, 95% interval 1.53–1.93×). Compute grows 3.00× and
  bandwidth 1.75× in the same sample.
- **At a fixed precision the gap mostly disappears.** FLOP/byte grows 1.16× per two years at dense FP16/BF16 (n = 50,
  1.03–1.31×) and 1.03× at FP32 (n = 64, 0.91–1.17×). Each row uses a different set of chips, so this doesn't prove or
  disprove the paper's claim, but how big the memory wall looks depends a lot on which FLOPs you count.
- **The FP8 trend is not robust.** It is 1.30× with all records, and 1.00× (n = 11) when we leave out eight
  non-NVIDIA records whose compute values we could not verify.

As separate market context, retail DDR5 prices for the same matched products were up 322.79% year over year in October
2026 (61 products), and DDR4 was up 106.66% (27 products). The hardware data says nothing about why prices rose.

![Release timeline: FLOP/byte by release date at each chip's fastest format, with the fitted trend and interval](presentation/assets/timeline-fastest.png)

## Who it is for

We designed for two personas. They come from our Deliverable 1 report and are not real users we interviewed.

- **An ML infrastructure planner** compares a shortlist of chips at the precision they will actually run. They can
  check exact specs and configurations, see whether a workload would be limited by compute or bandwidth (Roofline),
  and estimate how many chips it takes just to hold a model's weights.
- **A semiconductor analyst** tests whether compute outpaces bandwidth at each precision. They can see the trend and
  its uncertainty, find chips that jumped or fell, compare manufacturers over the same years, and date the turn-up in
  RAM prices.

The atlas has eight views: Network, Floorplan, Timeline and Matrix for the hardware itself, and Growth, Roofline,
Comparison (with model weights) and RAM prices under Analysis. Filters, a release-year brush and a shortlist are shared
across views, and any state can be shared as a link. [DESIGN.md](DESIGN.md) explains the design choices in terms of the
course concepts (marks and channels, coordinated views, brushing and linking, uncertainty, details on demand).

## Live dashboard

Open the atlas in your browser, no sign-in needed: <https://tanushsavadi.github.io/ramageddon-cs571/>

It is the same static site as this repository, published with GitHub Pages from `main` by
[`.github/workflows/pages.yml`](.github/workflows/pages.yml). Source code: <https://github.com/tanushsavadi/ramageddon-cs571>

## Run it locally

You need Python 3 (for a local web server) and a modern browser. Nothing has to be installed, and it works offline.
From the repository root:

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8766/atlas/>. The atlas opens on the Network view. Try one of the questions in the left
rail, or press **/** and search for "H100". Our earlier D2 prototype is still at <http://127.0.0.1:8766/dashboard/>
(live: <https://tanushsavadi.github.io/ramageddon-cs571/dashboard/>).

A server is needed because browsers block loading the CSV files from a `file://` page. D3 and the fonts are included
in the repository.

### Tests

With Node 22 or later:

```sh
node --test dashboard/tests/*.test.mjs atlas/*.test.mjs
```

This runs 51 unit tests, including checks that the JavaScript growth fits match the Python audit. There is also an
end-to-end browser test of the atlas, which needs Playwright and the server running:

```sh
RAMAGEDDON_PLAYWRIGHT=/path/to/node_modules/playwright node atlas/atlas.browser.cjs
```

## Repository layout

```
atlas/          the final dashboard (HTML, CSS, JavaScript with D3)
dashboard/      our D2 prototype; the atlas reuses its data loading, state and calculation modules
data/
  raw/          the original download from November 4, 2026, with MANIFEST.csv (URL, time, size, SHA-256)
  manual/       values we entered by hand: official NVIDIA specs, flagged records, r2 corrections, MemRadar table
  processed/    clean tables the dashboard loads, built by scripts/clean.py
scripts/        data cleaning and audits (Python standard library only)
docs/           sources and licenses, data dictionary, task traceability and the generated audits
figures/        the figures from our D1 report
deliverables/   our submitted D1 and D2 reports and their sources
presentation/   the final presentation: slides, script and recording guide
```

To rebuild the processed data and audits from the raw snapshot (no installs needed):

```sh
python3 scripts/clean.py --snapshot 2026-11-04
python3 scripts/check_nvidia_ratios.py
python3 scripts/audit_growth.py
python3 scripts/audit_hardware_revision.py
python3 scripts/audit_ddr5.py
python3 scripts/audit_join.py
```

`audit_hardware_revision.py` compares against our original D1 data, so it needs the Git history (it reads commit
`357e7cf`). The D1 report and its figures use that original data. To rebuild them, check out `357e7cf` and run
`scripts/build_d1.py`, which needs the packages in `requirements.txt`, Google Chrome and `pdfinfo` (poppler).

## Data and limitations

| Source | What we use it for | License |
| --- | --- | --- |
| [Epoch AI, Machine Learning Hardware](https://epoch.ai/data/machine-learning-hardware) | chip specs, release dates, peak compute by precision, bandwidth, capacity | CC BY 4.0 |
| [Epoch AI, Notable AI Models](https://epoch.ai/data/ai-models) | parameter counts for the model-weights estimate | CC BY 4.0 |
| [MemRadar Memory Price Index](https://memradar.com/data/) | matched-product DDR4/DDR5 retail price changes | free to use with attribution |
| NVIDIA product pages and datasheets | checking Epoch's values for NVIDIA chips | facts cited with source URLs |

Data: Epoch AI, "Data on Machine Learning Hardware" and "Data on Notable AI Models" (snapshot of November 4, 2026,
with our corrections listed in [the r2 audit](docs/audits/hardware-revision-2.md)). MemRadar, "Memory Price Index,
October 2026 record", frozen November 1, 2026. Full attribution, rejected sources and redistribution notes are in
[docs/SOURCES.md](docs/SOURCES.md). Column definitions are in [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md).

Things to keep in mind when reading the results:

- Every value is a vendor's theoretical peak, not measured performance. A high FLOP/byte doesn't prove that a
  particular workload is memory-bound.
- Not every chip reports every precision, so each precision's trend uses a different set of chips. FP8 and FP4 have
  only 18 and 11 chips over a few years.
- The "fastest format" series mixes formats over time, which is part of why it grows faster.
- Model-weight chip counts are lower bounds: they count weights only and assume one storage format.
- RAM prices are medians over matched Amazon listings. They are context only and have no causal link to the hardware
  data.

## Course deliverables

- [Deliverable 1 report](deliverables/d1/RAMageddon_D1_FINAL.pdf): data, users, tasks and abstraction
- [Deliverable 2 report](deliverables/d2/RAMageddon_D2_FINAL.pdf): the dashboard prototype
- [Final presentation](presentation/README.md): [slides (PDF)](presentation/RAMageddon_Slides.pdf) and
  [script](presentation/SCRIPT.md)
- [Task traceability](docs/task-data-traceability.md): how each task maps to data and views

D3 is included under its ISC license (`dashboard/vendor/D3-LICENSE`), and the fonts under the SIL Open Font License
(the `*-OFL.txt` files next to them).
