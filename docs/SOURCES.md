# Sources, licenses and attribution

Raw snapshot: `data/raw/2026-11-04/` (downloaded 2026-11-04 03:34–04:06 UTC, evening of Nov 3 US Eastern).
`MANIFEST.csv` in that folder lists every file's URL, download time, size and SHA-256. The URL list lives in
`data/sources.json`. Run `python3 scripts/fetch_raw.py` to take a fresh, separately dated snapshot.

| Source | Files | License / terms | Required attribution | Role |
| --- | --- | --- | --- | --- |
| [Epoch AI, Machine Learning Hardware](https://epoch.ai/data/machine-learning-hardware) | `epoch/ml_hardware.csv`, `.zip` | CC BY 4.0 | "Epoch AI, 'Data on Machine Learning Hardware'" + link | core |
| [Epoch AI, Notable AI Models](https://epoch.ai/data/ai-models) | `epoch/notable_ai_models.csv` | CC BY 4.0 | "Epoch AI, 'Data on Notable AI Models'" + link | core |
| [Epoch AI, AI Chip Components](https://epoch.ai/data/ai-chip-components) | `epoch/ai_chip_components_*.csv` | CC BY 4.0 | Epoch AI + authors | optional context (modeled) |
| [MemRadar data](https://memradar.com/data/) | `memradar/…` monthly CSVs and JSON; `data/manual/memradar_price_index_records.csv` | Free to use with attribution. Product-level prices are not licensed for reuse. See below. | MemRadar Memory Price Index, dated monthly record and frozen date | price panel |
| [Stanford DAM Memory Prices](https://dam.stanford.edu/memory-prices.html) | none (removed; was `stanford/memory-prices.csv`) | none stated | cite page; same Keepa origin as MemRadar | removed (unused backup) |
| [Our World in Data](https://ourworldindata.org/grapher/historical-cost-of-computer-memory-and-storage) | `owid/…` | CC BY 4.0 | OWID; McCallum (2023); BLS | rejected (running minimum, ends 2023) |
| [FRED / BLS PPI](https://fred.stlouisfed.org/series/PCU334413334413) | `fred/…` | BLS data, public domain | FRED, Federal Reserve Bank of St. Louis | rejected (not DRAM-specific) |
| [Karl Rupp trend data](https://github.com/karlrupp/microprocessor-trend-data) | `rupp/…zip` | CC BY 4.0 | Karl Rupp | optional prologue |
| NVIDIA product pages and V100 datasheet | `data/manual/nvidia_official_specs.csv` (values + quotes, no page copies) | © NVIDIA; facts quoted with URL | cite each page | verification of FLOP/byte |

The [r2 correction ledger](../data/manual/hardware-revision-2.json) records additional official
source links and snapshot-specific replacements. [Provenance audit](audits/hardware-revision-2.md)

Context paper (opened 2026-11-04, abstract and HTML full text): A. Gholami, Z. Yao, S. Kim, C. Hooper, M. W. Mahoney,
K. Keutzer, "AI and Memory Wall", IEEE Micro (arXiv:2403.14123, submitted 21 Mar 2024). Abstract: "Over the past 20
years, peak server hardware FLOPS has been scaling at 3.0x/2yrs, outpacing the growth of DRAM and interconnect
bandwidth, which have only scaled at 1.6 and 1.4 times every 2 years, respectively." The precision of those FLOPS is
not stated. We cite it as context only, never as a check of our own fits.

## Public redistribution

The Epoch hardware and models pages permit redistribution under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Credit the source and authors, link the license and identify the November 4 snapshot, normalization and r2 edits.
[Hardware](https://epoch.ai/data/machine-learning-hardware) · [Models](https://epoch.ai/data/ai-models)

MemRadar's [data page](https://memradar.com/data/) says its two monthly CSVs are "free to use with attribution to
MemRadar" and that figures on the site "may be cited with credit to MemRadar". It also says product-level prices and
histories, which come from Keepa, "are not offered for reproduction or reuse as data, charts or tables". We therefore
redistribute only segment-level files: the two monthly CSVs, the dated index JSON files, the market summary JSON and
our copy of the index page's monthly records table (`data/manual/memradar_price_index_records.csv`). The archived
index and methodology pages listed in `MANIFEST.csv` were removed from the repository because the index page also shows
individual product prices. They remain in earlier Git history. For the quoted October result, credit the October 2026
record, frozen November 1, 2026. [October 2026 record](https://memradar.com/price-index/2026-10/)

The Stanford DAM backup states no license and was never used by any script or view, so it was removed from the
snapshot, `MANIFEST.csv` and `data/sources.json`. It remains in earlier Git history.
